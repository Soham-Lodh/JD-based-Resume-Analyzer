"""SkillSync — résumé ↔ job description alignment pipeline.

Three model passes, in order:

1. ``parse_job_description`` — structure the role (skills, seniority, experience,
   education, responsibilities).
2. ``parse_resume``         — structure the candidate (skills, roles, outcomes,
   education, projects).
3. ``compare``              — map every requirement to evidence and produce the
   scored report plus its written reasoning.

``analyze(resume_text, jd_text)`` returns the payload the frontend reads. It keeps
the original flat fields (``score``, ``skills_matched``, ``skills_missing``,
``improvements``, ``reason``) and adds the detailed analytics blocks.

This module must stay import-safe: no model calls, file reads or prints at import
time.
"""

import json
import os
import re
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from typing import Literal

from dotenv import load_dotenv
from groq import Groq
from pydantic import BaseModel, Field

load_dotenv()

MODEL = os.getenv("GROQ_MODEL", "openai/gpt-oss-120b")
MAX_PROMPT_CHARS = 14_000
MAX_DOCUMENT_CHARS = 24_000
REQUEST_TIMEOUT_SECONDS = 90.0

# One key per model call. Every Groq key has its own tokens-per-minute budget, so a
# separate key for each pass keeps the pipeline under the free-tier limit. Each slot
# falls back to GROQ_API_KEY when its own variable is empty.
KEY_SLOTS: dict[str, tuple[str, ...]] = {
    "job": ("GROQ_API_KEY_JOB", "GROQ_API_KEY_1"),
    "resume": ("GROQ_API_KEY_RESUME", "GROQ_API_KEY_2"),
    "compare": ("GROQ_API_KEY_COMPARE", "GROQ_API_KEY_3"),
}

_clients: dict[str, Groq] = {}


# --------------------------------------------------------------------------- #
# Model clients
# --------------------------------------------------------------------------- #


def _api_key_for(slot: str) -> str:
    """Resolve the key for one pass, then fall back to the shared key."""

    for name in KEY_SLOTS[slot]:
        value = os.getenv(name)
        if value:
            return value

    fallback = os.getenv("GROQ_API_KEY")
    if fallback:
        return fallback

    names = " or ".join(KEY_SLOTS[slot])
    raise RuntimeError(
        f"No Groq API key for the '{slot}' pass. Set {names} or GROQ_API_KEY in "
        "backend/.env and restart the API."
    )


def _get_client(slot: str) -> Groq:
    """Lazily create one client per pass; importing never requires a key."""

    client = _clients.get(slot)
    if client is None:
        client = Groq(
            api_key=_api_key_for(slot),
            timeout=REQUEST_TIMEOUT_SECONDS,
            max_retries=1,
        )
        _clients[slot] = client
    return client


def _truncate(text: str, limit: int) -> str:
    text = text.strip()
    if len(text) <= limit:
        return text
    return text[:limit].rsplit("\n", 1)[0] + "\n\n[document truncated for length]"


def _extract_json(raw: str) -> str:
    """Accept a bare object or one wrapped in a fenced code block."""

    raw = raw.strip()
    if raw.startswith("```"):
        raw = re.sub(r"^```(?:json)?\s*", "", raw)
        raw = re.sub(r"\s*```$", "", raw)
    start = raw.find("{")
    end = raw.rfind("}")
    if start != -1 and end > start:
        return raw[start : end + 1]
    return raw


RETRY_AFTER_RE = re.compile(r"try again in ([\d.]+)\s*(ms|s)", re.I)
MAX_ATTEMPTS = 5


def _is_rate_limit(exc: Exception) -> bool:
    message = str(exc).lower()
    return "429" in message or "rate_limit" in message or "rate limit" in message


def _retry_delay(exc: Exception, attempt: int) -> float:
    """Honour Groq's suggested wait, otherwise back off exponentially."""

    match = RETRY_AFTER_RE.search(str(exc))
    if match:
        value = float(match.group(1))
        seconds = value / 1000 if match.group(2).lower() == "ms" else value
        return min(20.0, seconds + 0.5)
    return min(15.0, 1.5 * (2**attempt))


def _complete_json(
    system: str,
    user: str,
    *,
    slot: str,
    label: str,
    max_tokens: int = 4096,
    temperature: float = 0.2,
) -> dict:
    """Run one pass on its own key, retrying rate limits and malformed JSON."""

    messages: list[dict] = [
        {"role": "system", "content": system},
        {"role": "user", "content": user},
    ]

    repair_sent = False

    for attempt in range(MAX_ATTEMPTS):
        try:
            response = _get_client(slot).chat.completions.create(
                model=MODEL,
                messages=messages,
                response_format={"type": "json_object"},
                max_tokens=max_tokens,
                temperature=temperature,
            )
        except Exception as exc:
            if _is_rate_limit(exc) and attempt < MAX_ATTEMPTS - 1:
                time.sleep(_retry_delay(exc, attempt))
                continue
            raise

        raw = response.choices[0].message.content or ""
        try:
            payload = json.loads(_extract_json(raw))
            if isinstance(payload, dict):
                return payload
            raise ValueError("response was not a JSON object")
        except (json.JSONDecodeError, ValueError) as exc:
            if repair_sent:
                raise RuntimeError(f"{label} stage returned invalid JSON: {exc}") from exc
            repair_sent = True
            messages = messages + [
                {
                    "role": "user",
                    "content": (
                        "Your previous reply was not parseable JSON. Reply with one valid "
                        "JSON object only — no markdown fences, no commentary."
                    ),
                }
            ]

    raise RuntimeError(f"{label} stage did not return a usable JSON object.")


# --------------------------------------------------------------------------- #
# Pass 1 — role profile
# --------------------------------------------------------------------------- #


class JobProfile(BaseModel):
    role: str = "Target role"
    company: str | None = None
    seniority: str | None = None
    required_skills: list[str] = Field(default_factory=list)
    preferred_skills: list[str] = Field(default_factory=list)
    minimum_experience: float | None = None
    education_requirements: list[str] = Field(default_factory=list)
    responsibilities: list[str] = Field(default_factory=list)
    keywords: list[str] = Field(default_factory=list)


JOB_SYSTEM_PROMPT = f"""
You extract structured hiring requirements from a job description.

Return ONE JSON object matching this schema (fill it with real values, never echo the
schema itself):

{json.dumps(JobProfile.model_json_schema(), indent=2)}

Rules:
- Separate must-have requirements (required_skills) from nice-to-have ones
  (preferred_skills). A bullet under "Basic/Minimum qualifications" is required; a
  bullet under "Preferred/Plus/Nice to have" is preferred. If there are no section
  headings, judge by how the requirement is phrased.
- Keep each skill short and canonical ("TypeScript", "distributed systems",
  "CI/CD"), one item per list entry, no sentences.
- minimum_experience is the number of years stated as required, or null.
- education_requirements are degree or certification requirements, or [].
- responsibilities are the concrete duties, one per entry, at most 10.
- keywords are the remaining domain terms a keyword screen would look for
  (tools, platforms, methodologies), at most 20.
- Never invent a requirement that the description does not state.
"""


def parse_job_description(job_description: str) -> JobProfile:
    data = _complete_json(
        JOB_SYSTEM_PROMPT,
        "JOB DESCRIPTION:\n\n" + _truncate(job_description, MAX_PROMPT_CHARS),
        slot="job",
        label="job-description",
        max_tokens=3000,
        temperature=0.1,
    )

    try:
        return JobProfile(**data)
    except Exception:
        # A partially malformed object should not fail the whole report.
        role = str(data.get("role") or "Target role")
        return JobProfile(
            role=role,
            company=data.get("company"),
            seniority=data.get("seniority"),
            required_skills=_clean_list(data.get("required_skills")),
            preferred_skills=_clean_list(data.get("preferred_skills")),
            minimum_experience=_as_float(data.get("minimum_experience")),
            education_requirements=_clean_list(data.get("education_requirements")),
            responsibilities=_clean_list(data.get("responsibilities")),
            keywords=_clean_list(data.get("keywords")),
        )


# --------------------------------------------------------------------------- #
# Pass 2 — candidate profile
# --------------------------------------------------------------------------- #


class Experience(BaseModel):
    company: str | None = None
    role: str | None = None
    duration: str | None = None
    description: str | None = None
    skills_used: list[str] = Field(default_factory=list)


class ResumeProfile(BaseModel):
    name: str | None = None
    headline: str | None = None
    email: str | None = None
    phone: str | None = None
    links: list[str] = Field(default_factory=list)
    total_experience_years: float | None = None
    skills: list[str] = Field(default_factory=list)
    experiences: list[Experience] = Field(default_factory=list)
    education: list[str] = Field(default_factory=list)
    projects: list[str] = Field(default_factory=list)
    certifications: list[str] = Field(default_factory=list)


RESUME_SYSTEM_PROMPT = f"""
You parse a résumé into structured data.

Return ONE JSON object matching this schema:

{json.dumps(ResumeProfile.model_json_schema(), indent=2)}

Rules:
- Extract by meaning, not by heading wording. "Work history", "Employment",
  "Professional experience" and "Internships" are all experience.
- Include internships and freelance work in experiences.
- Collect skills mentioned anywhere: skills section, bullets, projects, coursework.
- total_experience_years: sum the professional experience. Round to one decimal.
  Return null when the résumé gives no dates.
- Keep each list entry short; do not paste whole paragraphs into skills.
- Do not invent anything. Use null or [] when the document does not say.
"""


def parse_resume(resume_text: str) -> ResumeProfile:
    data = _complete_json(
        RESUME_SYSTEM_PROMPT,
        "RÉSUMÉ:\n\n" + _truncate(resume_text, MAX_PROMPT_CHARS),
        slot="resume",
        label="resume",
        max_tokens=3500,
        temperature=0.1,
    )

    experiences: list[Experience] = []
    for item in data.get("experiences") or []:
        if not isinstance(item, dict):
            continue
        experiences.append(
            Experience(
                company=item.get("company"),
                role=item.get("role"),
                duration=item.get("duration"),
                description=item.get("description"),
                skills_used=_clean_list(item.get("skills_used")),
            )
        )

    return ResumeProfile(
        name=data.get("name"),
        headline=data.get("headline"),
        email=data.get("email"),
        phone=data.get("phone"),
        links=_clean_list(data.get("links"), 6),
        total_experience_years=_as_float(data.get("total_experience_years")),
        skills=_clean_list(data.get("skills"), 40),
        experiences=experiences[:12],
        education=_clean_list(data.get("education")),
        projects=_clean_list(data.get("projects")),
        certifications=_clean_list(data.get("certifications")),
    )


# --------------------------------------------------------------------------- #
# Pass 3 — evidence-mapped comparison
# --------------------------------------------------------------------------- #


class BreakdownItem(BaseModel):
    name: str
    weight: float = 0
    score: float = 0
    note: str = ""


class RequirementItem(BaseModel):
    requirement: str
    importance: Literal["required", "preferred"] = "required"
    status: Literal["matched", "partial", "missing"] = "missing"
    evidence: str = ""
    note: str = ""


class EvidenceItem(BaseModel):
    claim: str
    support: Literal["strong", "partial", "none"] = "partial"
    quote: str = ""
    note: str = ""


class GapItem(BaseModel):
    skill: str
    why_it_matters: str = ""
    how_to_close: str = ""


class ComparisonReport(BaseModel):
    score: float = 0
    summary: str = ""
    matched_skills: list[str] = Field(default_factory=list)
    missing_skills: list[str] = Field(default_factory=list)
    breakdown: list[BreakdownItem] = Field(default_factory=list)
    requirements: list[RequirementItem] = Field(default_factory=list)
    evidence: list[EvidenceItem] = Field(default_factory=list)
    gaps: list[GapItem] = Field(default_factory=list)
    strengths: list[str] = Field(default_factory=list)
    risks: list[str] = Field(default_factory=list)
    improvements: list[str] = Field(default_factory=list)
    reason: str = ""
    experience_note: str = ""
    education_note: str = ""


COMPARE_SYSTEM_PROMPT = f"""
You are a strict, fair technical recruiter and ATS evaluator. You compare one
candidate against one target role.

Return ONE JSON object matching this schema:

{json.dumps(ComparisonReport.model_json_schema(), indent=2)}

Scoring rules:
1. Credit a requirement only when the résumé shows concrete evidence: a project, a
   role, a measurable outcome, or a stated tool with context. A bare keyword match is
   not enough.
2. Weight must-have requirements far above nice-to-have ones. The score is an
   alignment estimate between these two documents, not a hiring probability.
3. breakdown: 4-5 dimensions (for example core skills, depth of experience, evidence
   quality, education/credentials, role context). weights must sum to 100 and each
   score is 0-100. Every dimension needs a one-line note explaining its score.
4. requirements: 6-12 rows covering the role's real requirements. importance is
   "required" or "preferred". status is "matched" (clear evidence), "partial"
   (adjacent or unquantified evidence) or "missing" (no evidence). evidence must quote
   or closely paraphrase the résumé line that supports the status; leave it empty when
   missing. note explains the judgement in one sentence.
5. evidence: 3-8 rows checking the strongest claims in the résumé. support is
   "strong", "partial" or "none"; quote the résumé line being judged.
6. gaps: 2-6 rows. why_it_matters must reference this role. how_to_close is a
   concrete edit or project — not "learn more".
7. matched_skills / missing_skills: canonical skill names, no sentences, max 12 each.
8. strengths / risks: 2-5 short lines each.
9. improvements: 3-6 specific, actionable edits, ordered by impact.
10. reason: the full reasoning, 3 short paragraphs separated by a blank line. It must
    explain how the score was reached, what carried it, and what held it back.
11. experience_note / education_note: one sentence each comparing the requirement
    with what the résumé shows. Empty string when the role states no requirement.
12. Never invent experience, employers, numbers or credentials.
"""


def compare(
    job: JobProfile,
    resume: ResumeProfile,
    resume_text: str,
    jd_text: str,
) -> ComparisonReport:
    user_prompt = f"""
TARGET ROLE
===========
{job.model_dump_json(indent=2)}

ROLE DESCRIPTION (verbatim)
===========================
{_truncate(jd_text, 6000)}

CANDIDATE PROFILE
=================
{resume.model_dump_json(indent=2)}

RÉSUMÉ (verbatim)
=================
{_truncate(resume_text, 9000)}

Evaluate the candidate against this role and return the JSON object.
"""

    data = _complete_json(
        COMPARE_SYSTEM_PROMPT,
        user_prompt,
        slot="compare",
        label="comparison",
        max_tokens=5000,
        temperature=0.25,
    )

    report = ComparisonReport(
        score=_clamp(_as_float(data.get("score")) or 0, 0, 100),
        summary=_as_text(data.get("summary")),
        matched_skills=_clean_list(data.get("matched_skills"), 12),
        missing_skills=_clean_list(data.get("missing_skills"), 12),
        breakdown=_parse_breakdown(data.get("breakdown")),
        requirements=_parse_requirements(data.get("requirements")),
        evidence=_parse_evidence(data.get("evidence")),
        gaps=_parse_gaps(data.get("gaps")),
        strengths=_clean_list(data.get("strengths"), 5),
        risks=_clean_list(data.get("risks"), 5),
        improvements=_clean_list(data.get("improvements"), 6),
        reason=_as_text(data.get("reason")),
        experience_note=_as_text(data.get("experience_note")),
        education_note=_as_text(data.get("education_note")),
    )

    if not report.reason:
        report.reason = report.summary or "No reasoning was returned for this comparison."

    return report


# --------------------------------------------------------------------------- #
# Response models
# --------------------------------------------------------------------------- #


class DocumentInfo(BaseModel):
    characters: int
    words: int
    sections: list[str] = Field(default_factory=list)
    text: str
    truncated: bool = False


class Documents(BaseModel):
    resume: DocumentInfo
    jd: DocumentInfo


class AtsCheck(BaseModel):
    id: str
    label: str
    passed: bool
    detail: str
    weight: int


class AtsOut(BaseModel):
    score: int
    checks: list[AtsCheck]


class RequirementOut(BaseModel):
    requirement: str
    importance: str
    status: str
    evidence: str
    note: str


class BreakdownOut(BaseModel):
    name: str
    weight: int
    score: int
    note: str


class EvidenceOut(BaseModel):
    claim: str
    support: str
    quote: str
    note: str


class GapOut(BaseModel):
    skill: str
    why_it_matters: str
    how_to_close: str


class ExperienceOut(BaseModel):
    required_years: float | None
    candidate_years: float | None
    meets_requirement: bool | None
    note: str


class EducationOut(BaseModel):
    required: list[str]
    candidate: list[str]
    meets_requirement: bool | None
    note: str


class KeywordOut(BaseModel):
    shared: list[str]
    missing: list[str]
    resume_only: list[str]
    jd_total: int
    resume_total: int


class MetaOut(BaseModel):
    model: str
    generated_at: str
    passes: list[str]


class Analysis(BaseModel):
    # Original contract — kept so existing readers keep working.
    score: int
    skills_matched: str
    skills_missing: str
    improvements: str
    reason: str

    # Detailed analytics.
    verdict: str
    summary: str
    matched_skills: list[str]
    missing_skills: list[str]
    coverage: int
    breakdown: list[BreakdownOut]
    requirements: list[RequirementOut]
    evidence: list[EvidenceOut]
    gaps: list[GapOut]
    strengths: list[str]
    risks: list[str]
    improvement_actions: list[str]
    keywords: KeywordOut
    ats: AtsOut
    experience: ExperienceOut
    education: EducationOut
    documents: Documents
    meta: MetaOut


# --------------------------------------------------------------------------- #
# Helpers
# --------------------------------------------------------------------------- #


SECTION_PATTERNS = (
    "summary",
    "profile",
    "objective",
    "experience",
    "employment",
    "work history",
    "education",
    "skills",
    "projects",
    "certifications",
    "achievements",
    "awards",
    "publications",
    "languages",
)

EMAIL_RE = re.compile(r"[\w.+-]+@[\w-]+\.[\w.]{2,}")
PHONE_RE = re.compile(r"(?:\+\d{1,3}[\s.-]?)?(?:\(?\d{2,5}\)?[\s.-]?){2,4}\d{2,4}")
LINK_RE = re.compile(r"(linkedin\.com|github\.com|gitlab\.com|https?://|\.dev/|\.me/)", re.I)
METRIC_RE = re.compile(
    r"(\d+(?:\.\d+)?\s?%|\$\s?\d|\b\d+(?:\.\d+)?\s?(?:x|k|m|bn|million|thousand)\b"
    r"|\b(?:reduced|increased|improved|cut|saved|grew|shipped|scaled|accelerated)\b[^.\n]{0,50}\d)",
    re.I,
)
BULLET_RE = re.compile(
    r"^[ \t]*(?:"
    r"[•●○◦▪▫■□‣‧·∙➤►◆◇][ \t]*"
    r"|[-–—*+][ \t]+"
    r"|\d{1,3}[.)][ \t]+"
    r"|\(\d{1,3}\)[ \t]+"
    r")(?=\S)",
    re.MULTILINE
)


def _as_text(value: object) -> str:
    if isinstance(value, str):
        return value.strip()
    return ""


def _as_float(value: object) -> float | None:
    if isinstance(value, bool) or value is None:
        return None
    try:
        number = float(value)
    except (TypeError, ValueError):
        return None
    return number if number == number and abs(number) != float("inf") else None


def _clamp(value: float, low: float, high: float) -> float:
    return max(low, min(high, value))


def _clean_list(value: object, limit: int = 20) -> list[str]:
    if isinstance(value, str):
        value = re.split(r"[\n;,•·|]+", value)

    if not isinstance(value, list):
        return []

    cleaned: list[str] = []
    seen: set[str] = set()

    for item in value:
        if not isinstance(item, (str, int, float)):
            continue
        text = str(item).strip(" \t-–—•*")
        if not text or len(text) > 180:
            continue
        key = text.lower()
        if key in seen:
            continue
        seen.add(key)
        cleaned.append(text)
        if len(cleaned) >= limit:
            break

    return cleaned


def _parse_breakdown(value: object) -> list[BreakdownItem]:
    if not isinstance(value, list):
        return []

    items: list[BreakdownItem] = []
    for entry in value:
        if not isinstance(entry, dict):
            continue
        name = _as_text(entry.get("name"))
        if not name:
            continue
        items.append(
            BreakdownItem(
                name=name[:80],
                weight=_clamp(_as_float(entry.get("weight")) or 0, 0, 100),
                score=_clamp(_as_float(entry.get("score")) or 0, 0, 100),
                note=_as_text(entry.get("note"))[:280],
            )
        )
        if len(items) >= 6:
            break

    return items


def _parse_requirements(value: object) -> list[RequirementItem]:
    if not isinstance(value, list):
        return []

    items: list[RequirementItem] = []
    for entry in value:
        if not isinstance(entry, dict):
            continue
        requirement = _as_text(entry.get("requirement"))
        if not requirement:
            continue

        importance = entry.get("importance")
        status = entry.get("status")

        items.append(
            RequirementItem(
                requirement=requirement[:140],
                importance="preferred" if importance == "preferred" else "required",
                status=status if status in ("matched", "partial", "missing") else "missing",
                evidence=_as_text(entry.get("evidence"))[:400],
                note=_as_text(entry.get("note"))[:280],
            )
        )
        if len(items) >= 14:
            break

    return items


def _parse_evidence(value: object) -> list[EvidenceItem]:
    if not isinstance(value, list):
        return []

    items: list[EvidenceItem] = []
    for entry in value:
        if not isinstance(entry, dict):
            continue
        claim = _as_text(entry.get("claim"))
        if not claim:
            continue
        support = entry.get("support")
        items.append(
            EvidenceItem(
                claim=claim[:200],
                support=support if support in ("strong", "partial", "none") else "partial",
                quote=_as_text(entry.get("quote"))[:400],
                note=_as_text(entry.get("note"))[:280],
            )
        )
        if len(items) >= 10:
            break

    return items


def _parse_gaps(value: object) -> list[GapItem]:
    if not isinstance(value, list):
        return []

    items: list[GapItem] = []
    for entry in value:
        if not isinstance(entry, dict):
            continue
        skill = _as_text(entry.get("skill"))
        if not skill:
            continue
        items.append(
            GapItem(
                skill=skill[:100],
                why_it_matters=_as_text(entry.get("why_it_matters"))[:400],
                how_to_close=_as_text(entry.get("how_to_close"))[:400],
            )
        )
        if len(items) >= 6:
            break

    return items


def _normalise_weights(items: list[BreakdownItem]) -> list[BreakdownOut]:
    if not items:
        return []

    total = sum(item.weight for item in items)
    if total <= 0:
        equal = 100 / len(items)
        weights = [equal] * len(items)
    else:
        weights = [(item.weight / total) * 100 for item in items]

    # Round to integers that still add up to 100.
    rounded = [int(round(weight)) for weight in weights]
    drift = 100 - sum(rounded)
    if rounded:
        rounded[0] += drift

    return [
        BreakdownOut(
            name=item.name,
            weight=max(0, weight),
            score=int(round(_clamp(item.score, 0, 100))),
            note=item.note,
        )
        for item, weight in zip(items, rounded)
    ]


def _detect_sections(text: str) -> list[str]:
    lowered = text.lower()
    found: list[str] = []
    for section in SECTION_PATTERNS:
        if re.search(rf"(?m)^\s*{re.escape(section)}\b", lowered) or re.search(
            rf"\b{re.escape(section)}\b\s*[:\n]", lowered
        ):
            found.append(section.title())
    return found[:8]


def _document_info(text: str) -> DocumentInfo:
    cleaned = text.strip()
    words = len(cleaned.split())
    return DocumentInfo(
        characters=len(cleaned),
        words=words,
        sections=_detect_sections(cleaned),
        text=cleaned[:MAX_DOCUMENT_CHARS],
        truncated=len(cleaned) > MAX_DOCUMENT_CHARS,
    )


def _ats_report(resume_text: str) -> AtsOut:
    """Deterministic document-hygiene checks — no model judgement involved."""

    text = resume_text.strip()
    words = len(text.split())
    bullets = len(BULLET_RE.findall(text))
    metrics = len(METRIC_RE.findall(text))
    sections = _detect_sections(text)

    checks = [
        AtsCheck(
            id="contact-email",
            label="Machine-readable email",
            passed=bool(EMAIL_RE.search(text)),
            detail="An email address the parser can read."
            if EMAIL_RE.search(text)
            else "No email address was found in the extracted text.",
            weight=12,
        ),
        AtsCheck(
            id="contact-phone",
            label="Phone number present",
            passed=bool(PHONE_RE.search(text)),
            detail="A phone number is present."
            if PHONE_RE.search(text)
            else "No phone number was found in the extracted text.",
            weight=8,
        ),
        AtsCheck(
            id="profile-link",
            label="Profile or portfolio link",
            passed=bool(LINK_RE.search(text)),
            detail="A link to a profile or portfolio is present."
            if LINK_RE.search(text)
            else "No LinkedIn, GitHub or portfolio link was found.",
            weight=8,
        ),
        AtsCheck(
            id="structure",
            label="Recognisable sections",
            passed=len(sections) >= 3,
            detail=f"Detected: {', '.join(sections)}." if sections else "No standard sections detected.",
            weight=18,
        ),
        AtsCheck(
            id="bullets",
            label="Scannable bullet points",
            passed=bullets >= 6,
            detail=f"{bullets} bullet or numbered lines found."
            if bullets >= 6
            else f"Only {bullets} bullet lines found — dense paragraphs are harder to scan.",
            weight=12,
        ),
        AtsCheck(
            id="metrics",
            label="Quantified outcomes",
            passed=metrics >= 3,
            detail=f"{metrics} quantified result{'s' if metrics != 1 else ''} found."
            if metrics
            else "No measurable outcomes found; add numbers to your strongest bullets.",
            weight=20,
        ),
        AtsCheck(
            id="length",
            label="Recruiter-friendly length",
            passed=300 <= words <= 1100,
            detail=f"{words} words extracted."
            if 300 <= words <= 1100
            else f"{words} words extracted; aim for 300–1100 for a one- or two-page résumé.",
            weight=12,
        ),
        AtsCheck(
            id="keyword-density",
            label="Not keyword-stuffed",
            passed=words == 0 or metrics / max(words, 1) < 0.12,
            detail="Wording reads as sentences, not keyword lists."
            if words == 0 or metrics / max(words, 1) < 0.12
            else "The extract reads like a keyword list; add context to each claim.",
            weight=10,
        ),
    ]

    total_weight = sum(check.weight for check in checks) or 1
    earned = sum(check.weight for check in checks if check.passed)
    return AtsOut(score=round(100 * earned / total_weight), checks=checks)


def _keyword_report(job: JobProfile, resume: ResumeProfile) -> KeywordOut:
    resume_skills = _clean_list(resume.skills, 40)
    resume_keys = {skill.lower() for skill in resume_skills}

    jd_skills = _clean_list(
        list(job.required_skills) + list(job.preferred_skills) + list(job.keywords), 60
    )
    jd_keys = {skill.lower() for skill in jd_skills}

    shared = [skill for skill in jd_skills if skill.lower() in resume_keys]
    missing = [skill for skill in jd_skills if skill.lower() not in resume_keys]
    resume_only = [skill for skill in resume_skills if skill.lower() not in jd_keys]

    return KeywordOut(
        shared=shared[:20],
        missing=missing[:20],
        resume_only=resume_only[:20],
        jd_total=len(jd_skills),
        resume_total=len(resume_skills),
    )


def _verdict_for(score: int) -> str:
    if score >= 80:
        return "Strong alignment"
    if score >= 60:
        return "Partial alignment"
    if score >= 40:
        return "Limited alignment"
    return "Low alignment"


# --------------------------------------------------------------------------- #
# Public entry point
# --------------------------------------------------------------------------- #


def analyze(resume_text: str, jd_text: str) -> Analysis:
    """Run the three passes and return the full report payload."""

    resume_text = (resume_text or "").strip()
    jd_text = (jd_text or "").strip()

    if not resume_text:
        raise ValueError("The résumé did not contain any readable text.")
    if not jd_text:
        raise ValueError("The job description did not contain any readable text.")

    with ThreadPoolExecutor(max_workers=2) as pool:
        job_future = pool.submit(parse_job_description, jd_text)
        resume_future = pool.submit(parse_resume, resume_text)
        job = job_future.result()
        resume = resume_future.result()

    report = compare(job, resume, resume_text, jd_text)

    score = int(round(_clamp(report.score, 0, 100)))
    matched = _clean_list(list(report.matched_skills) + list(resume.skills), 12)
    matched = [skill for skill in matched if skill.lower() in {s.lower() for s in report.matched_skills}] or matched

    missing = _clean_list(report.missing_skills, 12)
    if not missing:
        missing = [
            skill
            for skill in _keyword_report(job, resume).missing
            if skill.lower() not in {item.lower() for item in matched}
        ][:8]

    coverage = (
        round(100 * len(matched) / (len(matched) + len(missing)))
        if (len(matched) + len(missing)) > 0
        else 0
    )

    required_years = job.minimum_experience
    candidate_years = resume.total_experience_years
    meets_experience: bool | None = None
    if required_years is not None and candidate_years is not None:
        meets_experience = candidate_years + 0.25 >= required_years

    education_met: bool | None = None
    if job.education_requirements:
        education_met = bool(resume.education) and any(
            "degree" in requirement.lower()
            or "bachelor" in requirement.lower()
            or "master" in requirement.lower()
            for requirement in job.education_requirements
        )

    improvements = report.improvements
    keywords = _keyword_report(job, resume)

    return Analysis(
        score=score,
        skills_matched=", ".join(matched),
        skills_missing=", ".join(missing),
        improvements="\n".join(improvements),
        reason=report.reason,
        verdict=_verdict_for(score),
        summary=report.summary,
        matched_skills=matched,
        missing_skills=missing,
        coverage=coverage,
        breakdown=_normalise_weights(report.breakdown),
        requirements=[
            RequirementOut(
                requirement=item.requirement,
                importance=item.importance,
                status=item.status,
                evidence=item.evidence,
                note=item.note,
            )
            for item in report.requirements
        ],
        evidence=[
            EvidenceOut(
                claim=item.claim,
                support=item.support,
                quote=item.quote,
                note=item.note,
            )
            for item in report.evidence
        ],
        gaps=[
            GapOut(
                skill=item.skill,
                why_it_matters=item.why_it_matters,
                how_to_close=item.how_to_close,
            )
            for item in report.gaps
        ],
        strengths=report.strengths,
        risks=report.risks,
        improvement_actions=improvements,
        keywords=keywords,
        ats=_ats_report(resume_text),
        experience=ExperienceOut(
            required_years=required_years,
            candidate_years=candidate_years,
            meets_requirement=meets_experience,
            note=report.experience_note,
        ),
        education=EducationOut(
            required=job.education_requirements,
            candidate=resume.education,
            meets_requirement=education_met,
            note=report.education_note,
        ),
        documents=Documents(
            resume=_document_info(resume_text),
            jd=_document_info(jd_text),
        ),
        meta=MetaOut(
            model=MODEL,
            generated_at=datetime.now(timezone.utc).isoformat(timespec="seconds"),
            passes=["role extraction", "résumé extraction", "evidence comparison"],
        ),
    )
