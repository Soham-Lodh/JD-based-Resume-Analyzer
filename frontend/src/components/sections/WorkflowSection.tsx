import { motion, useReducedMotion } from "framer-motion";
import { FileText, Gauge, ScanSearch, Upload } from "lucide-react";

import { Reveal } from "@/components/Reveal";
import { WORKFLOW_STEPS } from "@/lib/brand";

const ICONS = {
  upload: Upload,
  "file-text": FileText,
  scan: ScanSearch,
  report: Gauge,
} as const;

export function WorkflowSection() {
  const reduce = useReducedMotion();

  return (
    <section id="workflow" className="relative border-t border-white/[0.06] py-24 sm:py-28">
      <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <Reveal>
            <p className="eyebrow flex items-center gap-3">
              <span className="eyebrow-line" />
              The workflow
            </p>
            <h2 className="display mt-5 max-w-[18ch] text-[clamp(2rem,4vw,3.15rem)] text-foreground">
              From two documents to one clear signal.
            </h2>
          </Reveal>
          <Reveal delay={0.08}>
            <p className="max-w-[42ch] text-[14.5px] leading-7 text-muted-foreground">
              Every report follows the same four stages. Nothing is inferred before the documents
              are readable, and nothing is shown before the response is validated.
            </p>
          </Reveal>
        </div>

        <div className="relative mt-14">
          <div className="pointer-events-none absolute inset-x-0 top-[22px] hidden lg:block" aria-hidden="true">
            <svg className="h-3 w-full" viewBox="0 0 1000 12" preserveAspectRatio="none">
              <line
                x1="0"
                y1="6"
                x2="1000"
                y2="6"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="1"
                strokeDasharray="2 7"
              />
              <motion.line
                x1="0"
                y1="6"
                x2="1000"
                y2="6"
                stroke="#fca311"
                strokeWidth="1"
                strokeLinecap="round"
                initial={reduce ? { pathLength: 1 } : { pathLength: 0 }}
                whileInView={{ pathLength: 1 }}
                viewport={{ once: true, margin: "-20%" }}
                transition={{ duration: 2, ease: "easeInOut" }}
                style={{ opacity: 0.7 }}
              />
            </svg>
          </div>

          <ol className="relative grid gap-4 lg:grid-cols-4 lg:gap-5">
            <div
              className="pointer-events-none absolute bottom-6 left-[21px] top-6 w-px bg-gradient-to-b from-primary/40 via-white/10 to-transparent lg:hidden"
              aria-hidden="true"
            />

            {WORKFLOW_STEPS.map((step, index) => {
              const Icon = ICONS[step.icon];
              return (
                <li key={step.number} className="relative pl-14 lg:pl-0">
                  <div className="absolute left-0 top-0 z-10 lg:relative lg:mb-5 lg:flex lg:items-center lg:justify-between">
                    <span className="relative grid size-11 place-items-center rounded-full border border-white/12 bg-[#0a0f18] shadow-[0_0_0_5px_rgba(5,7,12,1)]">
                      <Icon className="size-[17px] text-primary" />
                      <span className="absolute inset-0 rounded-full ring-1 ring-primary/15" />
                    </span>
                    <span className="hidden font-mono text-[9.5px] uppercase tracking-[0.2em] text-muted-foreground/60 lg:block">
                      {step.number} / 04
                    </span>
                  </div>

                  <Reveal delay={index * 0.07} distance={18}>
                    <article className="surface surface-hover group relative flex h-full flex-col overflow-hidden rounded-[18px] p-5">
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-muted-foreground/70 lg:hidden">
                          {step.number} / 04
                        </span>
                        <span className="rounded-full border border-white/10 bg-white/[0.035] px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                          {step.output}
                        </span>
                      </div>

                      <StepVisual index={index} />

                      <h3 className="mt-4 text-[15.5px] font-medium tracking-[-0.02em] text-foreground">
                        {step.title}
                      </h3>
                      <p className="mt-2 text-[12.5px] leading-6 text-muted-foreground">
                        {step.description}
                      </p>

                      <span className="pointer-events-none absolute inset-x-5 bottom-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                    </article>
                  </Reveal>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}

function StepVisual({ index }: { index: number }) {
  return (
    <div className="relative mt-4 h-[92px] overflow-hidden rounded-xl border border-white/[0.06] bg-[#060910]">
      {index === 0 && <UploadVisual />}
      {index === 1 && <ExtractVisual />}
      {index === 2 && <CompareVisual />}
      {index === 3 && <ReportVisual />}
    </div>
  );
}

function UploadVisual() {
  return (
    <div className="flex h-full flex-col justify-center gap-2 px-3.5">
      {["Resume.pdf", "Role.txt"].map((name, i) => (
        <div
          key={name}
          className="flex items-center gap-2 rounded-lg border border-dashed border-white/12 bg-white/[0.02] px-2.5 py-1.5"
          style={{ marginLeft: i === 1 ? 14 : 0 }}
        >
          <FileText className="size-3 text-primary/80" />
          <span className="font-mono text-[9.5px] text-muted-foreground">{name}</span>
          <span className="ml-auto size-1.5 rounded-full bg-mint/80" />
        </div>
      ))}
    </div>
  );
}

function ExtractVisual() {
  return (
    <div className="relative flex h-full flex-col justify-center gap-1.5 px-3.5">
      {[86, 64, 78, 52, 70].map((width, i) => (
        <div
          key={i}
          className="h-1.5 rounded-full bg-white/[0.07]"
          style={{ width: `${width}%` }}
        />
      ))}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary to-transparent sheen" />
      <div
        className="pointer-events-none absolute inset-x-0 h-8 bg-gradient-to-b from-primary/15 to-transparent"
        style={{ animation: "scan-sweep 4.5s cubic-bezier(0.4,0,0.2,1) infinite" }}
      />
      <span className="absolute bottom-2 right-2.5 font-mono text-[8px] uppercase tracking-[0.14em] text-primary/70">
        OCR
      </span>
    </div>
  );
}

function CompareVisual() {
  const rows = [
    { left: 74, right: 68, match: true },
    { left: 58, right: 62, match: true },
    { left: 82, right: 30, match: false },
  ];

  return (
    <div className="flex h-full flex-col justify-center gap-2 px-3.5">
      {rows.map((row, i) => (
        <div key={i} className="flex items-center gap-2">
          <span className="h-1 w-[26%] rounded-full bg-primary/60" style={{ marginLeft: `${100 - row.left}%` }} />
          <span
            className={`h-px flex-1 ${row.match ? "bg-mint/40" : "bg-rose/30"}`}
            aria-hidden="true"
          />
          <span className={`size-1.5 rounded-full ${row.match ? "bg-mint/80" : "bg-rose/70"}`} />
          <span className="h-1 w-[26%] rounded-full bg-white/15" style={{ marginRight: `${100 - row.right}%` }} />
        </div>
      ))}
      <p className="mt-0.5 text-center font-mono text-[8px] uppercase tracking-[0.16em] text-muted-foreground/60">
        Résumé ↔ role
      </p>
    </div>
  );
}

function ReportVisual() {
  return (
    <div className="flex h-full items-center gap-3 px-3.5">
      <div className="relative grid size-14 shrink-0 place-items-center">
        <svg viewBox="0 0 56 56" className="absolute inset-0 -rotate-90" aria-hidden="true">
          <circle cx="28" cy="28" r="23" fill="none" stroke="rgba(255,255,255,0.09)" strokeWidth="4" />
          <circle
            cx="28"
            cy="28"
            r="23"
            fill="none"
            stroke="#fca311"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray="144.5"
            strokeDashoffset="34"
          />
        </svg>
        <span className="font-mono text-[14px] text-foreground tabular">76</span>
      </div>
      <div className="flex-1 space-y-1.5">
        {[
          { w: "88%", tone: "bg-primary/80" },
          { w: "62%", tone: "bg-primary/45" },
          { w: "40%", tone: "bg-mint/50" },
        ].map((bar, i) => (
          <div key={i} className="h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
            <div className={`h-full rounded-full ${bar.tone}`} style={{ width: bar.w }} />
          </div>
        ))}
        <p className="pt-0.5 font-mono text-[8px] uppercase tracking-[0.16em] text-muted-foreground/60">
          Structured output
        </p>
      </div>
    </div>
  );
}
