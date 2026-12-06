import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, X } from "lucide-react";

import { BentoCard, BentoGrid } from "@/components/ui/bento";
import { Reveal } from "@/components/Reveal";
import { ScoreDial } from "@/components/ScoreDial";

export function ReportSection() {
  return (
    <section id="report" className="relative border-t border-white/[0.06] py-24 sm:py-28">
      <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <Reveal>
            <p className="eyebrow flex items-center gap-3">
              <span className="eyebrow-line" />
              Inside the report
            </p>
            <h2 className="display mt-5 max-w-[20ch] text-[clamp(2rem,4vw,3.15rem)] text-foreground">
              A dashboard for one decision: apply, or refine first.
            </h2>
          </Reveal>
          <Reveal delay={0.08}>
            <p className="max-w-[40ch] text-[13px] leading-6 text-muted-foreground">
              Every visual below maps to a field in your report. The values shown are a sample, so
              you can see the shape of the output before uploading anything.
            </p>
          </Reveal>
        </div>

        <BentoGrid className="mt-12">
          <BentoCard
            className="lg:col-span-3"
            index={0}
            eyebrow="01 / Alignment"
            title="A score you can interrogate"
            description="The number is only the headline. The report explains which evidence produced it, so you can disagree with the reasoning — not just the score."
            graphic={<AlignmentGraphic />}
          />
          <BentoCard
            className="lg:col-span-3"
            index={1}
            eyebrow="02 / Coverage"
            title="Requirement coverage, by weight"
            description="Requirements are weighted by how central they are to the role. A missing nice-to-have reads differently from a missing core stack."
            graphic={<CoverageGraphic />}
          />
          <BentoCard
            className="lg:col-span-2"
            index={2}
            eyebrow="03 / Gaps"
            title="Missing requirements, named"
            description="Specific gaps you can act on — not a vague warning that the résumé could be stronger."
            graphic={<GapsGraphic />}
          />
          <BentoCard
            className="lg:col-span-2"
            index={3}
            eyebrow="04 / Evidence"
            title="The trace behind each claim"
            description="Claims are cross-checked against projects, scope and outcomes in the document. Unsupported keywords are not credited."
            graphic={<EvidenceGraphic />}
          />
          <BentoCard
            className="lg:col-span-2"
            index={4}
            eyebrow="05 / Next steps"
            title="A short, ordered plan"
            description="Edits to make before you apply, ordered by the impact they have on this specific application."
            graphic={<NextStepsGraphic />}
            tone="amber"
          />
        </BentoGrid>

        <p className="mt-5 text-center font-mono text-[9.5px] uppercase tracking-[0.18em] text-muted-foreground/60">
          Illustrative sample · real reports reflect your documents
        </p>
      </div>
    </section>
  );
}

function AlignmentGraphic() {
  return (
    <div className="relative flex h-full items-end justify-center overflow-hidden pb-2">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_62%,rgba(252,163,17,0.16),transparent_62%)]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-x-6 top-8 h-[220px] rounded-full border border-white/[0.05]"
        aria-hidden="true"
      />
      <div className="relative flex flex-col items-center gap-3 pt-6">
        <ScoreDial value={78} size={168} stroke={7}>
          <div className="text-center">
            <span className="block text-[42px] font-medium leading-none tracking-[-0.06em] text-foreground tabular">
              78
            </span>
            <span className="mt-1.5 block font-mono text-[9px] uppercase tracking-[0.2em] text-primary/90">
              Partial → strong
            </span>
          </div>
        </ScoreDial>
        <div className="flex w-[220px] items-center justify-between font-mono text-[8.5px] uppercase tracking-[0.16em] text-muted-foreground/60">
          <span>Low</span>
          <span className="text-primary/80">Threshold 75</span>
          <span>High</span>
        </div>
      </div>
    </div>
  );
}

function CoverageGraphic() {
  const reduce = useReducedMotion();
  const rows = [
    { label: "Core stack", value: 92, tone: "from-[#ffe0a3] to-primary" },
    { label: "Evidence depth", value: 74, tone: "from-primary/80 to-primary/40" },
    { label: "Tools & process", value: 58, tone: "from-primary/60 to-primary/25" },
    { label: "Nice-to-have", value: 30, tone: "from-white/30 to-white/10" },
  ];

  return (
    <div className="flex h-full flex-col justify-center gap-3.5 px-6 pt-8">
      {rows.map((row, index) => (
        <div key={row.label}>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[11px] text-muted-foreground">{row.label}</span>
            <span className="font-mono text-[10px] text-foreground/80 tabular">
              {row.value}%
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
            <motion.div
              className={`h-full rounded-full bg-gradient-to-r ${row.tone}`}
              initial={reduce ? { width: `${row.value}%` } : { width: 0 }}
              whileInView={{ width: `${row.value}%` }}
              viewport={{ once: true, margin: "-15%" }}
              transition={{ duration: 1.1, delay: 0.1 + index * 0.1, ease: [0.16, 1, 0.3, 1] }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function GapsGraphic() {
  const gaps = ["Kubernetes", "Design systems at scale", "GraphQL", "Team leadership"];

  return (
    <div className="flex h-full flex-col justify-center gap-2.5 px-5 pt-8">
      <div className="flex flex-wrap gap-2">
        {gaps.map((gap, index) => (
          <span
            key={gap}
            className={
              index === 0
                ? "inline-flex items-center gap-1.5 rounded-full border border-rose/30 bg-rose/[0.08] px-2.5 py-1 text-[11px] text-rose"
                : "inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] text-muted-foreground"
            }
          >
            <X className="size-3 opacity-70" />
            {gap}
          </span>
        ))}
      </div>
      <p className="mt-1 font-mono text-[8.5px] uppercase tracking-[0.16em] text-muted-foreground/60">
        4 missing · 2 core
      </p>
    </div>
  );
}

function EvidenceGraphic() {
  const rows = [
    { text: "Led migration of the design system", tone: "bg-mint" },
    { text: "Reduced onboarding time by 38%", tone: "bg-mint" },
    { text: "No evidence for container orchestration", tone: "bg-rose" },
  ];

  return (
    <div className="relative flex h-full flex-col justify-center gap-4 px-6 pt-8">
      <div className="absolute bottom-8 left-[33px] top-12 w-px bg-gradient-to-b from-primary/40 via-white/10 to-transparent" />
      {rows.map((row) => (
        <div key={row.text} className="flex items-center gap-3">
          <span className={`relative z-10 size-2 shrink-0 rounded-full ${row.tone}`} />
          <span className="rounded-md border border-white/[0.06] bg-white/[0.02] px-2.5 py-1.5 text-[10.5px] leading-4 text-muted-foreground">
            {row.text}
          </span>
        </div>
      ))}
    </div>
  );
}

function NextStepsGraphic() {
  const steps = [
    "Quantify two project bullets",
    "Add one systems example",
    "Close the orchestration gap",
  ];

  return (
    <div className="flex h-full flex-col justify-center gap-2 px-5 pt-8">
      {steps.map((step, index) => (
        <div
          key={step}
          className="flex items-center gap-3 rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2"
        >
          <span className="grid size-5 place-items-center rounded-full border border-primary/30 font-mono text-[9px] text-primary">
            {index + 1}
          </span>
          <span className="text-[11px] text-muted-foreground">{step}</span>
          <ArrowUpRight className="ml-auto size-3 text-primary/50" />
        </div>
      ))}
    </div>
  );
}
