import { useState } from "react";
import { Check, Copy, Gauge, Minus } from "lucide-react";

import { Reveal } from "@/components/Reveal";
import type { Analysis, RequirementStatus } from "@/lib/analysis";
import { cn } from "@/lib/utils";

type ResultsDeepDiveProps = {
  analysis: Analysis;
  resumeName: string;
  jdName: string;
};

const STATUS_STYLES: Record<RequirementStatus, { label: string; dot: string; chip: string }> = {
  matched: {
    label: "Matched",
    dot: "bg-mint",
    chip: "border-mint/25 bg-mint/[0.07] text-mint",
  },
  partial: {
    label: "Partial",
    dot: "bg-primary",
    chip: "border-primary/25 bg-primary/[0.07] text-primary",
  },
  missing: {
    label: "Missing",
    dot: "bg-rose",
    chip: "border-rose/25 bg-rose/[0.07] text-rose",
  },
};

function barTone(score: number) {
  if (score >= 75) return "bg-gradient-to-r from-mint/70 to-mint";
  if (score >= 50) return "bg-gradient-to-r from-[#ffe0a3] to-primary";
  return "bg-gradient-to-r from-rose/60 to-rose";
}

export function ResultsDeepDive({ analysis, resumeName, jdName }: ResultsDeepDiveProps) {
  const [tab, setTab] = useState<"resume" | "jd">("resume");
  const [copied, setCopied] = useState<"resume" | "jd" | null>(null);

  const { breakdown, requirements, gaps, ats, documents, keywords, experience, education } =
    analysis;

  const hasDetail =
    breakdown.length > 0 || requirements.length > 0 || Boolean(documents.resume.text);

  const required = requirements.filter((item) => item.importance !== "preferred");
  const preferred = requirements.filter((item) => item.importance === "preferred");
  const countBy = (rows: typeof requirements, status: RequirementStatus) =>
    rows.filter((item) => item.status === status).length;

  const activeDocument = documents[tab];
  const activeName = tab === "resume" ? resumeName : jdName;

  if (!hasDetail) return null;

  const copyDocument = async () => {
    try {
      await navigator.clipboard.writeText(activeDocument.text);
      setCopied(tab);
      window.setTimeout(() => setCopied(null), 1800);
    } catch {
      setCopied(null);
    }
  };

  const total = requirements.length || 1;
  const matchedShare = (countBy(requirements, "matched") / total) * 100;
  const partialShare = (countBy(requirements, "partial") / total) * 100;
  const missingShare = (countBy(requirements, "missing") / total) * 100;

  return (
    <section id="deep-analysis" className="mt-10 scroll-mt-28">
      <Reveal>
        <div className="flex flex-col gap-3 border-b border-white/[0.07] pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow flex items-center gap-3">
              <span className="eyebrow-line" />
              Deep analysis
            </p>
            <h2 className="display mt-3 text-[clamp(1.5rem,2.6vw,2.05rem)] text-foreground">
              The evidence behind the score.
            </h2>
          </div>
          <p className="max-w-[46ch] text-[12.5px] leading-6 text-muted-foreground">
            Every requirement is weighted, matched against your document, and shown with the line
            that supports the judgement.
          </p>
        </div>
      </Reveal>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.3fr_0.7fr]">
        <Reveal className="h-full">
          <div className="surface flex h-full flex-col rounded-[22px] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <span className="grid size-6 place-items-center rounded-md border border-white/10 bg-white/[0.03] text-primary">
                  <Gauge className="size-3.5" />
                </span>
                <p className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-muted-foreground">
                  Fit breakdown
                </p>
              </div>
              <span className="font-mono text-[8.5px] uppercase tracking-[0.14em] text-muted-foreground/50">
                {breakdown.length} dimensions
              </span>
            </div>

            {breakdown.length === 0 ? (
              <p className="mt-4 text-[12.5px] leading-6 text-muted-foreground">
                This report did not include a dimension breakdown.
              </p>
            ) : (
              <div className="mt-5 space-y-4">
                {breakdown.map((item) => (
                  <div key={item.name}>
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="text-[13px] font-medium text-foreground">{item.name}</p>
                      <div className="flex shrink-0 items-center gap-2 font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground/60">
                        <span>{item.weight}% weight</span>
                        <span className="text-[11px] tracking-normal text-foreground tabular">
                          {item.score}
                        </span>
                      </div>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
                      <div
                        className={cn("h-full rounded-full transition-[width] duration-700 ease-out", barTone(item.score))}
                        style={{ width: `${Math.max(2, item.score)}%` }}
                      />
                    </div>
                    {item.note && (
                      <p className="mt-1.5 text-[11px] leading-5 text-muted-foreground/70">
                        {item.note}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </Reveal>

        <div className="grid gap-4">
          <Reveal delay={0.05}>
            <div className="surface rounded-[22px] p-5 sm:p-6">
              <div className="flex items-center justify-between gap-4">
                <p className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-muted-foreground">
                  Requirement coverage
                </p>
                <span className="font-mono text-[8.5px] uppercase tracking-[0.14em] text-muted-foreground/50">
                  {requirements.length} rows
                </span>
              </div>

              <p className="mt-4 text-[30px] font-medium leading-none tracking-[-0.05em] text-foreground tabular">
                {countBy(requirements, "matched")}
                <span className="text-[14px] text-muted-foreground/60">/{requirements.length}</span>
              </p>
              <p className="mt-1.5 text-[10.5px] leading-4 text-muted-foreground/60">
                requirements with clear evidence
              </p>

              <div className="mt-4 flex h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
                <div className="h-full bg-mint" style={{ width: `${matchedShare}%` }} />
                <div className="h-full bg-primary/70" style={{ width: `${partialShare}%` }} />
                <div className="h-full bg-rose/70" style={{ width: `${missingShare}%` }} />
              </div>

              <div className="mt-4 space-y-2 text-[11.5px] text-muted-foreground">
                <CoverageRow
                  label="Required"
                  matched={countBy(required, "matched")}
                  total={required.length}
                />
                <CoverageRow
                  label="Preferred"
                  matched={countBy(preferred, "matched")}
                  total={preferred.length}
                />
              </div>

              <div className="mt-4 space-y-1.5 border-t border-white/[0.07] pt-3 text-[10.5px] leading-5 text-muted-foreground/70">
                <p>
                  <span className="text-muted-foreground/50">Experience · </span>
                  {experience.required_years !== null
                    ? `${experience.required_years}+ yrs required · ${experience.candidate_years ?? "not stated"} yrs shown`
                    : "No years requirement stated"}
                </p>
                {education.required.length > 0 && (
                  <p>
                    <span className="text-muted-foreground/50">Education · </span>
                    {education.meets_requirement === null
                      ? "Not clearly comparable"
                      : education.meets_requirement
                        ? "Requirement appears met"
                        : "Requirement not clearly met"}
                  </p>
                )}
                <p>
                  <span className="text-muted-foreground/50">Keywords · </span>
                  {keywords.shared.length} of {keywords.jd_total} role terms evidenced
                </p>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="surface rounded-[22px] p-5 sm:p-6">
              <div className="flex items-center justify-between gap-4">
                <p className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-muted-foreground">
                  Document hygiene
                </p>
                <span className="font-mono text-[8.5px] uppercase tracking-[0.14em] text-muted-foreground/50">
                  {ats.checks.filter((check) => check.passed).length}/{ats.checks.length} checks
                </span>
              </div>

              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-[30px] font-medium leading-none tracking-[-0.05em] text-foreground tabular">
                  {ats.score}
                </span>
                <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground/60">
                  / 100
                </span>
              </div>

              <ul className="mt-4 space-y-2.5">
                {ats.checks.slice(0, 6).map((check) => (
                  <li key={check.id} className="flex items-start gap-2.5">
                    <span
                      className={cn(
                        "mt-[3px] grid size-4 shrink-0 place-items-center rounded-full border",
                        check.passed
                          ? "border-mint/40 bg-mint/10 text-mint"
                          : "border-rose/35 bg-rose/10 text-rose",
                      )}
                    >
                      {check.passed ? <Check className="size-2.5" /> : <Minus className="size-2.5" />}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[11.5px] leading-5 text-foreground/90">{check.label}</p>
                      <p className="text-[10px] leading-4 text-muted-foreground/60">{check.detail}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>
      </div>

      {requirements.length > 0 && (
        <Reveal className="mt-4">
          <div className="surface rounded-[22px] p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-muted-foreground">
                  Requirement map
                </p>
                <h3 className="mt-2 text-[16px] font-medium tracking-[-0.02em] text-foreground">
                  What the role asks for, and what the document shows
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-3 font-mono text-[8.5px] uppercase tracking-[0.12em] text-muted-foreground/60">
                {(["matched", "partial", "missing"] as const).map((status) => (
                  <span key={status} className="inline-flex items-center gap-1.5">
                    <span className={cn("size-1.5 rounded-full", STATUS_STYLES[status].dot)} />
                    {STATUS_STYLES[status].label} {countBy(requirements, status)}
                  </span>
                ))}
              </div>
            </div>

            <div className="no-scrollbar mt-4 max-h-[560px] overflow-y-auto pr-1">
              <ul>
                {requirements.map((item, index) => (
                  <li
                    key={`${item.requirement}-${index}`}
                    className="border-t border-white/[0.06] py-3.5 first:border-0 first:pt-0"
                  >
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[8.5px] uppercase tracking-[0.12em]",
                          STATUS_STYLES[item.status].chip,
                        )}
                      >
                        <span className={cn("size-1 rounded-full", STATUS_STYLES[item.status].dot)} />
                        {STATUS_STYLES[item.status].label}
                      </span>
                      <span className="font-mono text-[8.5px] uppercase tracking-[0.14em] text-muted-foreground/45">
                        {item.importance === "preferred" ? "Preferred" : "Required"}
                      </span>
                    </div>

                    <p className="mt-2 text-[13px] font-medium leading-6 text-foreground">
                      {item.requirement}
                    </p>

                    {item.evidence && (
                      <p className="mt-1.5 border-l-2 border-primary/30 pl-3 text-[11.5px] italic leading-5 text-muted-foreground/80">
                        “{item.evidence}”
                      </p>
                    )}

                    {item.note && (
                      <p className="mt-1.5 text-[11px] leading-5 text-muted-foreground/60">
                        {item.note}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Reveal>
      )}

      {gaps.length > 0 && (
        <Reveal className="mt-4">
          <div className="surface rounded-[22px] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-4">
              <p className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-muted-foreground">
                Gap analysis
              </p>
              <span className="font-mono text-[8.5px] uppercase tracking-[0.14em] text-muted-foreground/50">
                {gaps.length} gaps
              </span>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {gaps.map((gap, index) => (
                <div
                  key={`${gap.skill}-${index}`}
                  className="rounded-[14px] border border-white/[0.07] bg-white/[0.015] p-4"
                >
                  <p className="text-[13px] font-medium text-foreground">{gap.skill}</p>
                  {gap.why_it_matters && (
                    <p className="mt-1.5 text-[11.5px] leading-5 text-muted-foreground">
                      <span className="text-primary/80">Why it matters · </span>
                      {gap.why_it_matters}
                    </p>
                  )}
                  {gap.how_to_close && (
                    <p className="mt-1.5 text-[11.5px] leading-5 text-muted-foreground">
                      <span className="text-mint/80">How to close it · </span>
                      {gap.how_to_close}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      )}

      <Reveal className="mt-4">
        <div className="surface rounded-[22px] p-5 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-muted-foreground">
                Source documents
              </p>
              <h3 className="mt-2 text-[16px] font-medium tracking-[-0.02em] text-foreground">
                Exactly what the model read
              </h3>
            </div>

            <div
              role="tablist"
              aria-label="Source document"
              className="flex w-fit gap-1 rounded-full border border-white/10 bg-white/[0.03] p-1"
            >
              {(["resume", "jd"] as const).map((key) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  id={`doc-tab-${key}`}
                  aria-selected={tab === key}
                  aria-controls={`doc-panel-${key}`}
                  onClick={() => setTab(key)}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-[11.5px] transition-colors",
                    tab === key
                      ? "bg-white/10 text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {key === "resume" ? "Résumé" : "Job description"}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground/55">
            <span className="max-w-[260px] truncate normal-case tracking-normal text-foreground/80">
              {activeName}
            </span>
            <span>{activeDocument.words.toLocaleString()} words</span>
            <span>{activeDocument.characters.toLocaleString()} chars</span>
            {activeDocument.sections.length > 0 && (
              <span className="truncate">{activeDocument.sections.join(" · ")}</span>
            )}
            <button
              type="button"
              onClick={() => void copyDocument()}
              className="ml-auto inline-flex items-center gap-1.5 uppercase tracking-[0.14em] transition-colors hover:text-foreground"
            >
              {copied === tab ? (
                <Check className="size-3 text-primary" />
              ) : (
                <Copy className="size-3" />
              )}
              {copied === tab ? "Copied" : "Copy text"}
            </button>
          </div>

          <div
            role="tabpanel"
            id={`doc-panel-${tab}`}
            aria-labelledby={`doc-tab-${tab}`}
            className="mt-4 max-h-[440px] overflow-auto rounded-xl border border-white/[0.07] bg-[#04060a] p-4"
          >
            <pre className="whitespace-pre-wrap break-words font-mono text-[11.5px] leading-6 text-muted-foreground">
              {activeDocument.text || "No readable text was returned for this document."}
            </pre>
          </div>

          {activeDocument.truncated && (
            <p className="mt-2 text-[10.5px] text-muted-foreground/50">
              Only the first {activeDocument.text.length.toLocaleString()} characters are shown.
            </p>
          )}
        </div>
      </Reveal>
    </section>
  );
}

function CoverageRow({
  label,
  matched,
  total,
}: {
  label: string;
  matched: number;
  total: number;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span>{label}</span>
      <span className="font-mono text-[10px] tracking-[0.08em] text-muted-foreground/70 tabular">
        {total === 0 ? "—" : `${matched}/${total}`}
      </span>
    </div>
  );
}
