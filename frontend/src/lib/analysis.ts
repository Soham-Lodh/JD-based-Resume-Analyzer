export type RequirementStatus = "matched" | "partial" | "missing";
export type RequirementImportance = "required" | "preferred";
export type EvidenceSupport = "strong" | "partial" | "none";

export type BreakdownRow = {
  name: string;
  weight: number;
  score: number;
  note: string;
};

export type RequirementRow = {
  requirement: string;
  importance: RequirementImportance;
  status: RequirementStatus;
  evidence: string;
  note: string;
};

export type EvidenceRow = {
  claim: string;
  support: EvidenceSupport;
  quote: string;
  note: string;
};

export type GapRow = {
  skill: string;
  why_it_matters: string;
  how_to_close: string;
};

export type AtsCheck = {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
  weight: number;
};

export type DocumentInfo = {
  characters: number;
  words: number;
  sections: string[];
  text: string;
  truncated: boolean;
};

export type Analysis = {
  score: number;
  skills_matched: string;
  skills_missing: string;
  improvements: string;
  reason: string;

  verdict: string;
  summary: string;
  matched_skills: string[];
  missing_skills: string[];
  coverage: number;
  breakdown: BreakdownRow[];
  requirements: RequirementRow[];
  evidence: EvidenceRow[];
  gaps: GapRow[];
  strengths: string[];
  risks: string[];
  improvement_actions: string[];
  keywords: {
    shared: string[];
    missing: string[];
    resume_only: string[];
    jd_total: number;
    resume_total: number;
  };
  ats: { score: number; checks: AtsCheck[] };
  experience: {
    required_years: number | null;
    candidate_years: number | null;
    meets_requirement: boolean | null;
    note: string;
  };
  education: {
    required: string[];
    candidate: string[];
    meets_requirement: boolean | null;
    note: string;
  };
  documents: { resume: DocumentInfo; jd: DocumentInfo };
  meta: { model: string; generated_at: string; passes: string[] };
};

export type ApiError = {
  detail?: string | { msg?: string }[];
  message?: string;
};

export const ACCEPTED_EXTENSIONS = [".pdf", ".docx", ".md", ".txt"];
export const ACCEPTED_LABEL = "PDF, DOCX, MD, or TXT";
export const MAX_FILE_SIZE = 10 * 1024 * 1024;
export const REQUEST_TIMEOUT_MS = 180_000;
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");

export function getFileError(file: File): string | null {
  const extension = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();

  if (!ACCEPTED_EXTENSIONS.includes(extension)) {
    return `Use a ${ACCEPTED_LABEL} file.`;
  }
  if (file.size === 0) {
    return "This file is empty. Choose another file.";
  }
  if (file.size > MAX_FILE_SIZE) {
    return "File size must be 10 MB or less.";
  }
  return null;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function text(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function list(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
}

function number(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function oneOf<T extends string>(value: unknown, options: readonly T[], fallback: T): T {
  return options.includes(value as T) ? (value as T) : fallback;
}

function records(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value)
    ? value.filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object")
    : [];
}

const EMPTY_DOCUMENT: DocumentInfo = {
  characters: 0,
  words: 0,
  sections: [],
  text: "",
  truncated: false,
};

function documentInfo(value: unknown): DocumentInfo {
  if (!value || typeof value !== "object") return EMPTY_DOCUMENT;
  const candidate = value as Record<string, unknown>;

  return {
    characters: number(candidate.characters),
    words: number(candidate.words),
    sections: list(candidate.sections),
    text: text(candidate.text),
    truncated: Boolean(candidate.truncated),
  };
}

export function validateAnalysis(value: unknown): Analysis {
  if (!value || typeof value !== "object") {
    throw new Error("The analysis service returned an empty or invalid response.");
  }

  const candidate = value as Record<string, unknown>;
  const score = Number(candidate.score);
  const textFields = ["skills_matched", "skills_missing", "improvements", "reason"] as const;

  if (!Number.isFinite(score) || score < 0 || score > 100) {
    throw new Error("The analysis service returned a score outside the 0–100 range.");
  }

  for (const field of textFields) {
    if (typeof candidate[field] !== "string") {
      throw new Error(`The analysis service omitted the "${field}" field.`);
    }
  }

  const ats = (candidate.ats ?? {}) as Record<string, unknown>;
  const experience = (candidate.experience ?? {}) as Record<string, unknown>;
  const education = (candidate.education ?? {}) as Record<string, unknown>;
  const keywords = (candidate.keywords ?? {}) as Record<string, unknown>;
  const documents = (candidate.documents ?? {}) as Record<string, unknown>;
  const meta = (candidate.meta ?? {}) as Record<string, unknown>;

  return {
    score: Math.round(score),
    skills_matched: candidate.skills_matched as string,
    skills_missing: candidate.skills_missing as string,
    improvements: candidate.improvements as string,
    reason: candidate.reason as string,

    verdict: text(candidate.verdict),
    summary: text(candidate.summary),
    matched_skills: list(candidate.matched_skills),
    missing_skills: list(candidate.missing_skills),
    coverage: Math.round(number(candidate.coverage)),
    breakdown: records(candidate.breakdown).map((row) => ({
      name: text(row.name),
      weight: Math.round(number(row.weight)),
      score: Math.round(number(row.score)),
      note: text(row.note),
    })),
    requirements: records(candidate.requirements).map((row) => ({
      requirement: text(row.requirement),
      importance: oneOf(row.importance, ["required", "preferred"] as const, "required"),
      status: oneOf(row.status, ["matched", "partial", "missing"] as const, "missing"),
      evidence: text(row.evidence),
      note: text(row.note),
    })),
    evidence: records(candidate.evidence).map((row) => ({
      claim: text(row.claim),
      support: oneOf(row.support, ["strong", "partial", "none"] as const, "partial"),
      quote: text(row.quote),
      note: text(row.note),
    })),
    gaps: records(candidate.gaps).map((row) => ({
      skill: text(row.skill),
      why_it_matters: text(row.why_it_matters),
      how_to_close: text(row.how_to_close),
    })),
    strengths: list(candidate.strengths),
    risks: list(candidate.risks),
    improvement_actions: list(candidate.improvement_actions),
    keywords: {
      shared: list(keywords.shared),
      missing: list(keywords.missing),
      resume_only: list(keywords.resume_only),
      jd_total: Math.round(number(keywords.jd_total)),
      resume_total: Math.round(number(keywords.resume_total)),
    },
    ats: {
      score: Math.round(number(ats.score)),
      checks: records(ats.checks).map((row) => ({
        id: text(row.id),
        label: text(row.label),
        passed: Boolean(row.passed),
        detail: text(row.detail),
        weight: Math.round(number(row.weight)),
      })),
    },
    experience: {
      required_years:
        typeof experience.required_years === "number" ? experience.required_years : null,
      candidate_years:
        typeof experience.candidate_years === "number" ? experience.candidate_years : null,
      meets_requirement:
        typeof experience.meets_requirement === "boolean" ? experience.meets_requirement : null,
      note: text(experience.note),
    },
    education: {
      required: list(education.required),
      candidate: list(education.candidate),
      meets_requirement:
        typeof education.meets_requirement === "boolean" ? education.meets_requirement : null,
      note: text(education.note),
    },
    documents: {
      resume: documentInfo(documents.resume),
      jd: documentInfo(documents.jd),
    },
    meta: {
      model: text(meta.model),
      generated_at: text(meta.generated_at),
      passes: list(meta.passes),
    },
  };
}

export function getApiError(status: number, responseText: string): string {
  let payload: ApiError | null = null;

  try {
    payload = JSON.parse(responseText) as ApiError;
  } catch {
    // The backend may answer with plain text or an HTML error page.
  }

  if (typeof payload?.detail === "string") return payload.detail;
  if (Array.isArray(payload?.detail) && payload.detail.length > 0) {
    return payload.detail.map((item) => item.msg || "Invalid request").join("; ");
  }
  if (payload?.message) return payload.message;

  if (status === 404) return "The upload endpoint was not found. Confirm that the backend exposes POST /upload.";
  if (status === 413) return "The server rejected the upload because the request is too large.";
  if (status >= 500) return "The analysis service could not complete this report. Try again in a moment.";
  return `The analysis service returned HTTP ${status}. Check the documents and try again.`;
}

export type JobDescription = File | string;
// Matches MAX_PROMPT_CHARS in backend/helper.py.
export const MAX_JD_CHARS = 14_000;

export function sendFiles(
  resume: File,
  jd: JobDescription,
  onProgress: (percentage: number | null) => void,
  onUploadComplete: () => void,
): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const formData = new FormData();

    formData.append("resume", resume);
    if (typeof jd === "string") {
      formData.append("jd_text", jd);
    } else {
      formData.append("jd", jd);
    }

    xhr.open("POST", `${API_BASE_URL}/upload`);
    xhr.timeout = REQUEST_TIMEOUT_MS;

    xhr.upload.onprogress = (event) => {
      onProgress(event.lengthComputable ? Math.round((event.loaded / event.total) * 100) : null);
    };

    xhr.upload.onload = () => {
      onProgress(100);
      onUploadComplete();
    };

    xhr.onload = () => {
      if (xhr.status < 200 || xhr.status >= 300) {
        reject(new Error(getApiError(xhr.status, xhr.responseText)));
        return;
      }

      try {
        resolve(JSON.parse(xhr.responseText) as unknown);
      } catch {
        reject(new Error("The analysis service returned a response that was not valid JSON."));
      }
    };

    xhr.onerror = () => {
      reject(
        new Error(
          "Could not reach the analysis service. Confirm that the API is running and allows this origin.",
        ),
      );
    };

    xhr.ontimeout = () => {
      reject(new Error("The analysis timed out after three minutes. Try again or check the API logs."));
    };

    xhr.onabort = () => reject(new Error("The upload was cancelled."));
    xhr.send(formData);
  });
}

/** Splits a model-written list into individual, presentable items. */
export function parseList(value: string, limit = 14): string[] {
  const items = value
    .split(/[,;\n•·|]+/)
    .map((item) =>
      item
        .replace(/^[\s\-–—*\d.)]+/, "")
        .replace(/[.:]\s*$/, "")
        .trim(),
    )
    .filter((item) => item.length > 1 && item.length < 120);

  const unique = Array.from(new Set(items.map((item) => item)));
  return unique.slice(0, limit);
}

export function scoreVerdict(score: number): { label: string; note: string; tone: "strong" | "partial" | "limited" | "low" } {
  if (score >= 80) {
    return {
      label: "Strong alignment",
      note: "The document already evidences most of what this role asks for.",
      tone: "strong",
    };
  }
  if (score >= 60) {
    return {
      label: "Partial alignment",
      note: "A credible fit with a few requirements that need clearer evidence.",
      tone: "partial",
    };
  }
  if (score >= 40) {
    return {
      label: "Limited alignment",
      note: "Parts of the role are supported; several core requirements are not.",
      tone: "limited",
    };
  }
  return {
    label: "Low alignment",
    note: "The résumé reads as a weak match for this specific description.",
    tone: "low",
  };
}
