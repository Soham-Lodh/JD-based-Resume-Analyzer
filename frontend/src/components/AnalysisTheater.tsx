import { useEffect, useMemo, useRef, useState } from "react";
import { Check, FileText, Loader2, RotateCcw, TriangleAlert, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ScoreDial } from "@/components/ScoreDial";
import { cn } from "@/lib/utils";

type Status = "running" | "ready" | "error";

type AnalysisTheaterProps = {
  resumeName: string;
  jdName: string;
  uploadProgress: number | null;
  status: Status;
  error: string | null;
  onComplete: () => void;
  onRetry: () => void;
  onCancel: () => void;
};

const STAGES = [
  {
    key: "ingest",
    title: "Reading résumé and role",
    detail: "Checking the résumé and job description for readable text.",
    dwell: 1500,
    logs: ["Resume accepted · text layer detected", "Role description accepted"],
  },
  {
    key: "extract",
    title: "Extracting role requirements",
    detail: "Isolating responsibilities, tools and must-have skills from the description.",
    dwell: 1800,
    logs: ["Parsing responsibilities", "Weighting must-have requirements"],
  },
  {
    key: "match",
    title: "Matching evidence",
    detail: "Tracing each requirement back to projects, scope and outcomes.",
    dwell: 2200,
    logs: ["Cross-referencing project history", "Rejecting unsupported keywords"],
  },
  {
    key: "score",
    title: "Scoring alignment",
    detail: "Weighting evidenced coverage against the role's priorities.",
    dwell: 1800,
    logs: ["Aggregating coverage by weight", "Computing alignment score"],
  },
  {
    key: "compose",
    title: "Composing the report",
    detail: "Structuring matched skills, gaps, reasoning and next steps.",
    dwell: 1300,
    logs: ["Writing the reasoning", "Ordering recommendations by impact"],
  },
] as const;

const TOTAL_DWELL = STAGES.reduce((sum, stage) => sum + stage.dwell, 0);
const STAGE_START = STAGES.map((_, index) =>
  STAGES.slice(0, index).reduce((sum, stage) => sum + stage.dwell, 0),
);

function formatElapsed(ms: number) {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function AnalysisTheater({
  resumeName,
  jdName,
  uploadProgress,
  status,
  error,
  onComplete,
  onRetry,
  onCancel,
}: AnalysisTheaterProps) {
  const [elapsed, setElapsed] = useState(0);
  const [finished, setFinished] = useState(false);
  const startRef = useRef<number | null>(null);
  const finishedRef = useRef(false);

  useEffect(() => {
    if (startRef.current === null) startRef.current = performance.now();
    if (status === "error") return;
    const timer = window.setInterval(() => {
      if (startRef.current !== null) setElapsed(performance.now() - startRef.current);
    }, 120);
    return () => window.clearInterval(timer);
  }, [status]);

  useEffect(() => {
    if (status !== "ready" || elapsed < TOTAL_DWELL || finishedRef.current) return;
    finishedRef.current = true;
    setFinished(true);
  }, [status, elapsed]);

  useEffect(() => {
    if (!finished) return;
    const timer = window.setTimeout(onComplete, 950);
    return () => window.clearTimeout(timer);
  }, [finished, onComplete]);

  const { stageIndex, stageProgress } = useMemo(() => {
    const clamped = Math.min(elapsed, TOTAL_DWELL);
    let index = 0;
    for (let i = 0; i < STAGES.length; i += 1) {
      if (clamped >= STAGE_START[i]) index = i;
    }
    const local = Math.min(1, (clamped - STAGE_START[index]) / STAGES[index].dwell);
    return { stageIndex: index, stageProgress: local };
  }, [elapsed]);

  const percent = finished
    ? 100
    : Math.min(96, Math.round((Math.min(elapsed, TOTAL_DWELL) / TOTAL_DWELL) * 96));

  const activeStage = STAGES[stageIndex];
  const isOverrunning = status === "running" && elapsed > TOTAL_DWELL;

  const logs = useMemo(() => {
    const entries: { key: string; text: string }[] = [];
    STAGES.slice(0, stageIndex + 1).forEach((stage) =>
      stage.logs.forEach((text, i) => entries.push({ key: `${stage.key}-${i}`, text })),
    );
    return entries.slice(-6);
  }, [stageIndex]);

  const logRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const node = logRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [logs.length]);

  return (
    <main id="main" className="relative pt-28 pb-20 sm:pt-32">
      <div className="pointer-events-none absolute inset-0 grid-field opacity-70" aria-hidden="true" />
      <div
        className="pointer-events-none absolute left-1/2 top-10 size-[560px] -translate-x-1/2 rounded-full bg-primary/[0.07] blur-[140px]"
        aria-hidden="true"
      />

      <div className="relative mx-auto w-full max-w-[1080px] px-5 sm:px-8">
        <div className="text-center">
          <p className="eyebrow inline-flex items-center gap-3">
            <span className="eyebrow-line" />
            {status === "error" ? "Assessment interrupted" : "Live assessment"}
            <span className="eyebrow-line rotate-180" />
          </p>
          <h1 className="display mx-auto mt-5 max-w-[22ch] text-[clamp(1.9rem,4.4vw,3.1rem)] text-foreground">
            {status === "error" ? "This one didn't finish." : "Building your alignment report."}
          </h1>
          <p
            className="mx-auto mt-4 max-w-[52ch] text-[13.5px] leading-6 text-muted-foreground"
            aria-live="polite"
          >
            {status === "error"
              ? "Nothing was saved. You can retry the same documents or start with a new pair."
              : isOverrunning
                ? "Still composing — larger documents take a little longer. Keep this tab open."
                : activeStage.detail}
          </p>
        </div>

        {status === "error" ? (
          <div className="mx-auto mt-10 max-w-xl rounded-[22px] border border-rose/25 bg-rose/[0.05] p-6 sm:p-8">
            <div className="flex items-start gap-3">
              <TriangleAlert className="mt-0.5 size-5 shrink-0 text-rose" />
              <div>
                <h2 className="text-[17px] font-medium text-foreground">
                  The report could not be generated.
                </h2>
                <p className="mt-2 break-words text-[13px] leading-6 text-muted-foreground">
                  {error ?? "An unexpected error occurred."}
                </p>
              </div>
            </div>
            <div className="mt-6 flex flex-col gap-2 sm:flex-row">
              <Button onClick={onRetry}>
                <RotateCcw className="size-4" />
                Try again
              </Button>
              <Button variant="outline" onClick={onCancel}>
                Change documents
              </Button>
            </div>
          </div>
        ) : (
          <div className="mt-12 grid gap-8 lg:grid-cols-[0.92fr_1.08fr] lg:items-start lg:gap-12">
            <div className="relative">
              <div className="relative mx-auto h-[220px] max-w-[420px] sm:h-[250px]">
                <DocumentCard
                  name={resumeName}
                  label="Résumé"
                  className="left-0 top-2 -rotate-[5deg]"
                  delay="0s"
                />
                <DocumentCard
                  name={jdName}
                  label="Job description"
                  className="right-0 bottom-0 rotate-[4deg]"
                  delay="1.2s"
                />
              </div>

              <div className="relative mt-2 flex flex-col items-center">
                <div className="relative">
                  <div
                    className="absolute -inset-5 rounded-full border border-dashed border-white/10"
                    style={{ animation: "orbit 30s linear infinite" }}
                    aria-hidden="true"
                  >
                    <span className="absolute -top-[3px] left-1/2 size-1.5 -translate-x-1/2 rounded-full bg-primary shadow-[0_0_16px_5px_rgba(252,163,17,0.35)]" />
                  </div>
                  <ScoreDial value={percent} size={168} stroke={5}>
                    <div className="text-center">
                      <span className="block font-mono text-[36px] font-medium leading-none tracking-[-0.04em] text-foreground tabular">
                        {percent}
                        <span className="text-[16px] text-muted-foreground">%</span>
                      </span>
                      <span className="mt-2 block font-mono text-[8.5px] uppercase tracking-[0.2em] text-primary/80">
                        {finished ? "Complete" : "Analysing"}
                      </span>
                    </div>
                  </ScoreDial>
                </div>

                <div className="mt-6 flex items-center gap-4 font-mono text-[9.5px] uppercase tracking-[0.16em] text-muted-foreground/70">
                  <span>Elapsed {formatElapsed(elapsed)}</span>
                  <span className="size-1 rounded-full bg-white/20" />
                  <span>Stage {Math.min(stageIndex + 1, STAGES.length)} of {STAGES.length}</span>
                </div>

                {uploadProgress !== null && uploadProgress < 100 && (
                  <p className="mt-2 font-mono text-[9.5px] uppercase tracking-[0.16em] text-primary/70">
                    Sending inputs · {uploadProgress}%
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-4">
              <div className="surface rounded-[20px] p-5 sm:p-6">
                <div className="flex items-center justify-between gap-4">
                  <p className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-muted-foreground">
                    Pipeline
                  </p>
                  <span className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-primary/80">
                    <span className="size-1.5 animate-pulse rounded-full bg-primary" />
                    Working
                  </span>
                </div>

                <ol className="mt-5 space-y-4">
                  {STAGES.map((stage, index) => {
                    const complete = index < stageIndex || finished;
                    const active = index === stageIndex && !finished;
                    const fill = complete ? 1 : active ? stageProgress : 0;

                    return (
                      <li key={stage.key} className="flex gap-3.5">
                        <span
                          className={cn(
                            "relative mt-0.5 grid size-7 shrink-0 place-items-center rounded-full border text-[9px] transition-colors duration-500",
                            complete
                              ? "border-primary/60 bg-primary text-primary-foreground"
                              : active
                                ? "border-primary/60 bg-primary/10 text-primary"
                                : "border-white/12 bg-white/[0.02] text-muted-foreground/60",
                          )}
                        >
                          {complete ? (
                            <Check className="size-3.5" />
                          ) : active ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            String(index + 1).padStart(2, "0")
                          )}
                          {active && (
                            <span className="absolute inset-0 rounded-full ring-4 ring-primary/[0.08]" />
                          )}
                        </span>

                        <div className="min-w-0 flex-1 pb-0.5">
                          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                            <p
                              className={cn(
                                "text-[13px] font-medium transition-colors duration-300",
                                complete || active ? "text-foreground" : "text-muted-foreground/70",
                              )}
                            >
                              {stage.title}
                            </p>
                            <span className="font-mono text-[8.5px] uppercase tracking-[0.14em] text-muted-foreground/60">
                              {complete ? "Done" : active ? "Active" : "Queued"}
                            </span>
                          </div>
                          <p className="mt-1 text-[11.5px] leading-5 text-muted-foreground/75">
                            {stage.detail}
                          </p>
                          <div className="mt-2 h-[2px] overflow-hidden rounded-full bg-white/[0.06]">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#ffe0a3] to-primary transition-[width] duration-500 ease-out"
                              style={{ width: `${fill * 100}%` }}
                            />
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>

              <div className="rounded-[18px] border border-white/[0.07] bg-[#060910]/80 p-4">
                <div className="flex items-center justify-between">
                  <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground/70">
                    Activity
                  </p>
                  <span className="font-mono text-[9px] text-muted-foreground/50">
                    {formatElapsed(elapsed)}
                  </span>
                </div>
                <div
                  ref={logRef}
                  className="no-scrollbar mt-3 max-h-[104px] space-y-1.5 overflow-y-auto"
                  aria-live="polite"
                >
                  {logs.map((log, index) => (
                    <p
                      key={log.key}
                      className="flex items-start gap-2 font-mono text-[10.5px] leading-5 text-muted-foreground/80"
                      style={{ animation: `ticker .4s ease both ${index * 20}ms` }}
                    >
                      <span className="mt-[7px] size-1 shrink-0 rounded-full bg-primary/60" />
                      {log.text}
                    </p>
                  ))}
                  {isOverrunning && (
                    <p className="flex items-center gap-2 font-mono text-[10.5px] text-primary/80">
                      <Loader2 className="size-3 animate-spin" />
                      Waiting for the model to finish…
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="mt-10 flex flex-col items-center gap-3">
          {status !== "error" && (
            <p className="max-w-[52ch] text-center text-[11px] leading-5 text-muted-foreground/60">
              A thorough pass usually takes under a minute. The report never appears before the
              response has been validated.
            </p>
          )}
          <Button variant="ghost" size="sm" onClick={onCancel} className="text-muted-foreground">
            <X className="size-3.5" />
            Cancel and start over
          </Button>
        </div>
      </div>
    </main>
  );
}

function DocumentCard({
  name,
  label,
  className,
  delay,
}: {
  name: string;
  label: string;
  className: string;
  delay: string;
}) {
  return (
    <div
      className={cn(
        "absolute w-[62%] max-w-[230px] overflow-hidden rounded-[16px] border border-white/10 bg-[linear-gradient(160deg,rgba(24,33,51,0.92),rgba(8,12,20,0.96))] p-4 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.9)]",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[8px] uppercase tracking-[0.18em] text-primary/80">
          {label}
        </span>
        <FileText className="size-3.5 text-muted-foreground/60" />
      </div>
      <p className="mt-2.5 truncate text-[11px] font-medium text-foreground/90">{name}</p>
      <div className="mt-3 space-y-1.5">
        {[92, 74, 84, 60, 78].map((width, index) => (
          <div
            key={index}
            className="h-1 rounded-full bg-white/[0.08]"
            style={{ width: `${width}%` }}
          />
        ))}
      </div>
      <div className="mt-3 flex items-center gap-1.5">
        <span className="size-1 rounded-full bg-mint" />
        <span className="font-mono text-[8px] uppercase tracking-[0.14em] text-mint/70">
          Text layer ok
        </span>
      </div>

      <div
        className="doc-scan pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-transparent via-primary/20 to-transparent"
        style={{ animationDelay: delay }}
        aria-hidden="true"
      />
    </div>
  );
}
