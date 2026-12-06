import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  Briefcase,
  Check,
  Copy,
  FileText,
  Lightbulb,
  TriangleAlert,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { ScoreDial } from "@/components/ScoreDial";
import { ResultsDeepDive } from "@/components/ResultsDeepDive";
import { Reveal } from "@/components/Reveal";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import type { Analysis } from "@/lib/analysis";
import { parseList, scoreVerdict } from "@/lib/analysis";
import { trackEvent } from "@/lib/analytics";
import { cn } from "@/lib/utils";

type ResultsViewProps = {
  analysis: Analysis;
  resumeName: string;
  jdName: string;
  elapsedMs: number;
  onNewAssessment: () => void;
};

const TONE_STYLES = {
  strong: "text-mint",
  partial: "text-primary",
  limited: "text-[#ffc978]",
  low: "text-rose",
} as const;

function asList(value: string, limit = 12): string[] {
  const items = parseList(value, limit);
  const isList = items.length >= 2 && items.every((item) => item.length <= 64);
  return isList ? items : [];
}

export function ResultsView({
  analysis,
  resumeName,
  jdName,
  elapsedMs,
  onNewAssessment,
}: ResultsViewProps) {
  const reduce = usePrefersReducedMotion();
  const [displayScore, setDisplayScore] = useState(() => (reduce ? analysis.score : 0));
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (reduce) return;

    let frame = 0;
    const start = performance.now();
    const duration = 1200;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayScore(Math.round(eased * analysis.score));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    // Guarantees the real number even if the tab is backgrounded and rAF is paused.
    const settle = window.setTimeout(() => setDisplayScore(analysis.score), duration + 250);

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(settle);
    };
  }, [analysis.score, reduce]);

  const verdict = scoreVerdict(analysis.score);
  const matched = analysis.matched_skills.length
    ? analysis.matched_skills
    : asList(analysis.skills_matched);
  const missing = analysis.missing_skills.length
    ? analysis.missing_skills
    : asList(analysis.skills_missing);
  const coverage =
    analysis.coverage > 0
      ? analysis.coverage
      : matched.length + missing.length > 0
        ? Math.round((matched.length / (matched.length + missing.length)) * 100)
        : null;

  const generated = useMemo(() => new Date(), []);
  const durationSeconds = Math.max(1, Math.round(elapsedMs / 1000));

  const copyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(analysis, null, 2));
      setCopied(true);
      trackEvent("report_copy_json");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <main id="main" className="relative pb-16 pt-24 sm:pt-28">
      <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8">
        <div className="fade-in flex flex-col gap-6 border-b border-white/[0.07] pb-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="eyebrow flex items-center gap-3">
              <span className="eyebrow-line" />
              Assessment / complete
            </p>
            <h1 className="display mt-4 max-w-[20ch] text-[clamp(2rem,4.4vw,3.3rem)] text-foreground">
              Your alignment report.
            </h1>
            <p className="mt-3 max-w-[56ch] text-[13.5px] leading-6 text-muted-foreground">
              A structured comparison of the two documents you submitted. Read the reasoning and the
              gaps together with the score — not instead of it.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground/70">
              <span className="inline-flex items-center gap-1.5">
                <FileText className="size-3 text-primary/70" />
                <span className="max-w-[180px] truncate normal-case tracking-normal">{resumeName}</span>
              </span>
              <span className="text-muted-foreground/30">×</span>
              <span className="inline-flex items-center gap-1.5">
                <Briefcase className="size-3 text-primary/70" />
                <span className="max-w-[180px] truncate normal-case tracking-normal">{jdName}</span>
              </span>
              <span className="text-muted-foreground/30">·</span>
              <span>
                {generated.toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </span>
              <span className="text-muted-foreground/30">·</span>
              <span>{durationSeconds}s analysis</span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button variant="outline" onClick={() => void copyJson()}>
              {copied ? <Check className="size-4 text-primary" /> : <Copy className="size-4" />}
              {copied ? "Copied" : "Copy JSON"}
            </Button>
            <Button onClick={onNewAssessment}>
              New assessment
              <ArrowUpRight className="size-4" />
            </Button>
          </div>
        </div>

        <div className="mt-6">
          <Reveal>
            <section
              className="surface relative overflow-hidden rounded-[24px] p-6 sm:p-8"
              aria-label="Alignment score"
            >
              <div
                className="pointer-events-none absolute -right-20 -top-28 size-72 rounded-full bg-primary/[0.12] blur-[90px]"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-primary/25 to-transparent"
                aria-hidden="true"
              />

              <div className="relative flex items-center gap-4">
                <p className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-muted-foreground">
                  Role alignment
                </p>
                <span className="h-px flex-1 bg-white/[0.07]" aria-hidden="true" />
                <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground/50">
                  Model estimate
                </span>
              </div>

              <div className="relative mt-7 grid gap-8 lg:grid-cols-[auto_minmax(0,1fr)_236px] lg:items-center lg:gap-10">
                <div className="relative flex items-center gap-6">
                  <div className="relative">
                    <ScoreDial value={displayScore} size={168} stroke={7}>
                      <div className="text-center">
                        <span className="block text-[46px] font-medium leading-none tracking-[-0.06em] text-foreground tabular">
                          {displayScore}
                        </span>
                        <span className="mt-1.5 block font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground">
                          / 100
                        </span>
                      </div>
                    </ScoreDial>
                    <span
                      className="pointer-events-none absolute inset-4 -z-10 rounded-full bg-primary/10 blur-2xl"
                      aria-hidden="true"
                    />
                  </div>
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <p
                      className={cn(
                        "text-[22px] font-medium leading-none tracking-[-0.025em]",
                        TONE_STYLES[verdict.tone],
                      )}
                    >
                      {verdict.label}
                    </p>
                    <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground/50">
                      {analysis.score} of 100
                    </span>
                  </div>
                  <p className="mt-2.5 max-w-[48ch] text-[13px] leading-6 text-muted-foreground">
                    {verdict.note}
                  </p>

                  <div className="relative mt-6">
                    <div className="relative h-1.5 rounded-full bg-white/[0.07]">
                      <div
                        className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-white/20 via-primary/60 to-primary transition-[width] duration-1000 ease-out"
                        style={{ width: `${analysis.score}%` }}
                      />
                      <span
                        className="absolute inset-y-0 w-px bg-white/20"
                        style={{ left: "75%" }}
                        aria-hidden="true"
                      />
                      <span
                        className="absolute -top-[5px] size-3.5 rounded-full border-2 border-[#0a0f18] bg-primary shadow-[0_0_14px_rgba(252,163,17,0.5)] transition-[left] duration-1000 ease-out"
                        style={{ left: `calc(${analysis.score}% - 7px)` }}
                        aria-hidden="true"
                      />
                    </div>
                    <div className="relative mt-2 h-4 font-mono text-[8.5px] uppercase tracking-[0.14em] text-muted-foreground/50">
                      <span className="absolute left-0">0</span>
                      <span className="absolute left-3/4 -translate-x-1/2 whitespace-nowrap text-primary/70">
                        75 · threshold
                      </span>
                      <span className="absolute right-0">100</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4 border-t border-white/[0.07] pt-5 sm:gap-6 lg:grid-cols-1 lg:gap-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
                  <ScoreSignal
                    label="Skills matched"
                    value={matched.length || "—"}
                    note={matched.length ? "Supported by evidence" : "See written summary"}
                    tone="mint"
                  />
                  <ScoreSignal
                    label="Missing"
                    value={missing.length || "—"}
                    note={missing.length ? "Not clearly evidenced" : "See written summary"}
                    tone="rose"
                  />
                  <ScoreSignal
                    label="Coverage"
                    value={coverage === null ? "—" : `${coverage}%`}
                    note="Of listed items"
                    tone="amber"
                    bar={coverage ?? undefined}
                  />
                </div>
              </div>

              <p className="relative mt-7 border-t border-white/[0.07] pt-4 text-[11px] leading-5 text-muted-foreground/70">
                This is a model-generated alignment estimate between two documents — not a hiring
                probability or a guarantee of an interview.
              </p>
            </section>
          </Reveal>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Reveal className="h-full">
            <ResultCard
              index="01 / Skills matched"
              title="Where your profile aligns"
              icon={<Check className="size-4" />}
              tone="mint"
              meta={matched.length ? `${matched.length} listed` : undefined}
            >
              {matched.length ? (
                <div className="flex flex-wrap gap-2">
                  {matched.map((item) => (
                    <span
                      key={item}
                      className="inline-flex max-w-full items-start gap-1.5 rounded-full border border-mint/25 bg-mint/[0.06] px-2.5 py-1 text-left text-[11.5px] leading-5 text-mint/90"
                    >
                      <Check className="mt-[3px] size-3 shrink-0" />
                      {item}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="whitespace-pre-wrap text-[13px] leading-7 text-muted-foreground">
                  {analysis.skills_matched.trim() || "No matched skills were returned."}
                </p>
              )}
            </ResultCard>
          </Reveal>

          <Reveal delay={0.05} className="h-full">
            <ResultCard
              index="02 / Skills missing"
              title="What may need attention"
              icon={<TriangleAlert className="size-4" />}
              tone="rose"
              meta={missing.length ? `${missing.length} listed` : undefined}
            >
              {missing.length ? (
                <div className="flex flex-wrap gap-2">
                  {missing.map((item) => (
                    <span
                      key={item}
                      className="inline-flex max-w-full items-start gap-1.5 rounded-full border border-rose/25 bg-rose/[0.06] px-2.5 py-1 text-left text-[11.5px] leading-5 text-rose/90"
                    >
                      <TriangleAlert className="mt-[3px] size-3 shrink-0" />
                      {item}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="whitespace-pre-wrap text-[13px] leading-7 text-muted-foreground">
                  {analysis.skills_missing.trim() || "No missing skills were returned."}
                </p>
              )}
            </ResultCard>
          </Reveal>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Reveal className="h-full">
            <ResultCard
              index="03 / Assessment reasoning"
              title="Why this assessment was given"
              icon={<FileText className="size-4" />}
              tone="amber"
            >
              <Paragraphs text={analysis.reason} />
            </ResultCard>
          </Reveal>

          <Reveal delay={0.05} className="h-full">
            <ResultCard
              index="04 / Improvement plan"
              title="What to work on next"
              icon={<Lightbulb className="size-4" />}
              tone="amber"
            >
              {analysis.improvement_actions.length > 0 ? (
                <ol className="space-y-3">
                  {analysis.improvement_actions.map((action, index) => (
                    <li key={`${action}-${index}`} className="flex gap-3">
                      <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border border-primary/30 bg-primary/[0.08] font-mono text-[9px] text-primary">
                        {index + 1}
                      </span>
                      <p className="text-[12.5px] leading-6 text-muted-foreground">{action}</p>
                    </li>
                  ))}
                </ol>
              ) : (
                <Paragraphs text={analysis.improvements} />
              )}
            </ResultCard>
          </Reveal>
        </div>

        <ResultsDeepDive analysis={analysis} resumeName={resumeName} jdName={jdName} />

        <Reveal className="mt-4">
          <section className="surface rounded-[22px] p-5 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-muted-foreground">
                  Machine-readable output
                </p>
                <h2 className="mt-2 text-[16px] font-medium tracking-[-0.02em] text-foreground">
                  Structured JSON response
                </h2>
                <p className="mt-1 text-[12px] text-muted-foreground">
                  The exact fields returned by the analysis endpoint.
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={() => void copyJson()}>
                {copied ? <Check className="size-3.5 text-primary" /> : <Copy className="size-3.5" />}
                {copied ? "Copied" : "Copy JSON"}
              </Button>
            </div>

            <details className="group mt-5 border-t border-white/[0.07] pt-4">
              <summary className="flex cursor-pointer list-none items-center gap-2 text-[12.5px] font-medium text-muted-foreground transition-colors hover:text-foreground [&::-webkit-details-marker]:hidden">
                <span className="grid size-5 place-items-center rounded border border-white/10 font-mono text-[10px] text-primary transition-transform group-open:rotate-90">
                  ›
                </span>
                View raw JSON
              </summary>
              <pre className="mt-4 max-h-[380px] overflow-auto rounded-xl border border-white/[0.07] bg-[#04060a] p-4 font-mono text-[11.5px] leading-6 text-[#f0c77d]">
                {JSON.stringify(analysis, null, 2)}
              </pre>
            </details>
          </section>
        </Reveal>

        <div className="mt-8 flex flex-col gap-4 border-t border-white/[0.07] pt-7 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-[62ch] text-[11px] leading-5 text-muted-foreground/70">
            Review the underlying résumé and job description before acting on these recommendations.
            Model output can be incomplete or incorrect.
          </p>
          <Button onClick={onNewAssessment} className="shrink-0">
            Start a new assessment
            <ArrowUpRight className="size-4" />
          </Button>
        </div>
      </div>
    </main>
  );
}

function ScoreSignal({
  label,
  value,
  note,
  tone,
  bar,
}: {
  label: string;
  value: string | number;
  note: string;
  tone: "mint" | "rose" | "amber";
  bar?: number;
}) {
  const dot = tone === "mint" ? "bg-mint" : tone === "rose" ? "bg-rose" : "bg-primary";

  return (
    <div className="min-w-0">
      <div className="flex items-center gap-2">
        <span className={cn("size-1.5 shrink-0 rounded-full", dot)} />
        <p className="truncate font-mono text-[8.5px] uppercase tracking-[0.14em] text-muted-foreground/60">
          {label}
        </p>
      </div>
      <p className="mt-2 text-[26px] font-medium leading-none tracking-[-0.05em] text-foreground tabular">
        {value}
      </p>
      {typeof bar === "number" ? (
        <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-white/[0.07]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#ffe0a3] to-primary"
            style={{ width: `${bar}%` }}
          />
        </div>
      ) : null}
      <p className="mt-1.5 text-[10px] leading-4 text-muted-foreground/60">{note}</p>
    </div>
  );
}

function ResultCard({
  index,
  title,
  icon,
  tone,
  meta,
  children,
}: {
  index: string;
  title: string;
  icon: React.ReactNode;
  tone: "mint" | "rose" | "amber";
  meta?: string;
  children: React.ReactNode;
}) {
  const toneClass = tone === "mint" ? "text-mint" : tone === "rose" ? "text-rose" : "text-primary";

  return (
    <article className="surface flex h-full flex-col rounded-[22px] p-5 sm:p-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <span
            className={cn(
              "grid size-6 place-items-center rounded-md border border-white/10 bg-white/[0.03]",
              toneClass,
            )}
          >
            {icon}
          </span>
          <p className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-muted-foreground">
            {index}
          </p>
        </div>
        {meta && (
          <span className="shrink-0 font-mono text-[8.5px] uppercase tracking-[0.14em] text-muted-foreground/50">
            {meta}
          </span>
        )}
      </div>
      <h2 className="mt-4 text-[17px] font-medium tracking-[-0.02em] text-foreground">{title}</h2>
      <div className="mt-4 flex-1">{children}</div>
    </article>
  );
}

function Paragraphs({ text }: { text: string }) {
  const paragraphs = text
    .split(/\n+/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  return (
    <div className="space-y-3">
      {paragraphs.map((paragraph, index) => (
        <p
          key={index}
          className="whitespace-pre-wrap text-[13px] leading-7 text-muted-foreground [&:first-child]:text-foreground/85"
        >
          {paragraph}
        </p>
      ))}
    </div>
  );
}
