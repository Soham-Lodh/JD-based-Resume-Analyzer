import { ArrowRight, Check, Fingerprint, TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ScoreDial } from "@/components/ScoreDial";
import { BRAND } from "@/lib/brand";

type HeroSectionProps = {
  onStartAssessment: () => void;
  onSeeWorkflow: () => void;
};

export function HeroSection({ onStartAssessment, onSeeWorkflow }: HeroSectionProps) {
  return (
    <section id="overview" className="relative overflow-hidden pt-28 sm:pt-32 lg:pt-36">
      <div className="pointer-events-none absolute inset-0 grid-field" aria-hidden="true" />
      <div
        className="pointer-events-none absolute -right-24 top-4 size-[540px] rounded-full bg-primary/[0.08] blur-[130px]"
        aria-hidden="true"
      />

      <div className="relative mx-auto w-full max-w-[1240px] px-5 pb-16 sm:px-8 lg:pb-24">
        <div className="grid items-center gap-14 lg:grid-cols-[1.04fr_0.96fr] lg:gap-10">
          <div className="enter-up">
            <p className="eyebrow flex items-center gap-3">
              <span className="eyebrow-line" />
              Résumé × job description
            </p>

            <h1 className="display mt-6 max-w-[15ch] text-[clamp(2.7rem,6.2vw,4.7rem)] text-foreground">
              Know how your résumé{" "}
              <span className="text-primary">reads to the role.</span>
            </h1>

            <p className="mt-6 max-w-[46ch] text-[15px] leading-7 text-muted-foreground sm:text-base sm:leading-8">
              One résumé, one job description, one honest comparison. SkillSync shows what aligns,
              what is missing, and the reasoning behind the score — before you press apply.
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button size="lg" onClick={onStartAssessment} className="group">
                Analyze my résumé
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </Button>
              <Button size="lg" variant="ghost" onClick={onSeeWorkflow} className="text-foreground/80">
                See the workflow
              </Button>
            </div>

            <ul className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2.5 border-t border-white/[0.07] pt-6 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground/80">
              {[`${BRAND.formats.join(" · ")}`, "No account", "Files not stored"].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <Check className="size-3 text-primary/80" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative enter-up" style={{ "--enter-delay": "140ms" } as React.CSSProperties}>
            <SampleReport />
          </div>
        </div>

        <MetricsStrip />
      </div>
    </section>
  );
}

function SampleReport() {
  return (
    <div
      className="relative mx-auto max-w-[520px]"
      role="img"
      aria-label="Sample alignment report showing a score of 84 out of 100, twelve matched skills and four missing requirements."
    >
      <div
        className="absolute inset-x-8 -top-4 h-full rotate-[2.4deg] rounded-[26px] border border-white/[0.05] bg-white/[0.012]"
        aria-hidden="true"
      />
      <div
        className="absolute inset-x-4 -top-2 h-full rotate-[1.1deg] rounded-[26px] border border-white/[0.06] bg-white/[0.018]"
        aria-hidden="true"
      />

      <div className="surface relative rounded-[26px] p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.07] pb-4">
          <div>
            <p className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-primary/90">
              Alignment report
            </p>
            <p className="mt-1.5 text-[13px] text-muted-foreground">
              Senior Frontend Engineer · full description
            </p>
          </div>
          <span className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-muted-foreground/70">
            SS / 01
          </span>
        </div>

        <div className="flex items-center gap-5 py-6">
          <div className="relative">
            <ScoreDial value={84} size={128} stroke={6} />
            <span className="absolute inset-0 -z-10 rounded-full bg-primary/10 blur-2xl" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-muted-foreground">
              Verdict
            </p>
            <p className="mt-1 text-[17px] font-medium tracking-[-0.02em] text-foreground">
              Strong alignment
            </p>
            <p className="mt-1.5 text-[12px] leading-5 text-muted-foreground">
              Most core requirements are evidenced. Three gaps remain.
            </p>
            <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-white/10">
              <div className="h-full w-[84%] rounded-full bg-gradient-to-r from-[#ffe0a3] to-primary" />
            </div>
          </div>
        </div>

        <div className="space-y-px overflow-hidden rounded-xl border border-white/[0.07]">
          <ReportRow
            icon={<Check className="size-3.5" />}
            label="Skills matched"
            value="12"
            tone="mint"
          />
          <ReportRow
            icon={<TriangleAlert className="size-3.5" />}
            label="Missing requirements"
            value="04"
            tone="rose"
          />
          <ReportRow
            icon={<Fingerprint className="size-3.5" />}
            label="Evidence confidence"
            value="High"
            tone="amber"
          />
        </div>

        <p className="mt-4 font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground/60">
          Sample report · your documents produce their own values
        </p>
      </div>

      

      <div
        className="absolute -right-2 bottom-14 hidden items-center gap-2 rounded-full border border-primary/25 bg-[#120d04]/90 px-3 py-1.5 backdrop-blur-xl sm:flex"
        style={{ animation: "float-y 8.5s ease-in-out infinite 0.8s" }}
        aria-hidden="true"
      >
        <span className="size-1.5 rounded-full bg-primary" />
        <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-primary/90">
          Role specific
        </span>
      </div>
    </div>
  );
}

function ReportRow({
  icon,
  label,
  value,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  tone: "mint" | "rose" | "amber";
}) {
  const toneClass =
    tone === "mint" ? "text-mint" : tone === "rose" ? "text-rose" : "text-primary";

  return (
    <div className="flex items-center justify-between gap-4 bg-white/[0.02] px-3.5 py-3">
      <span className="flex items-center gap-2.5 text-[12.5px] text-muted-foreground">
        <span className={toneClass}>{icon}</span>
        {label}
      </span>
      <span className={`font-mono text-[12px] tabular ${toneClass}`}>{value}</span>
    </div>
  );
}

function MetricsStrip() {
  const metrics = [
    { value: "04", label: "Document formats" },
    { value: "05", label: "Evaluation dimensions" },
    { value: "0", label: "Files stored" },
    { value: "1:1", label: "Role at a time" },
  ];

  return (
    <div className="mt-16 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.06] sm:mt-20 lg:grid-cols-4">
      {metrics.map((metric) => (
        <div key={metric.label} className="bg-[#070a11] px-4 py-5 sm:px-6">
          <p className="font-mono text-[22px] font-medium tracking-[-0.02em] text-foreground tabular sm:text-[26px]">
            {metric.value}
          </p>
          <p className="mt-1 text-[11.5px] leading-5 text-muted-foreground">{metric.label}</p>
        </div>
      ))}
    </div>
  );
}
