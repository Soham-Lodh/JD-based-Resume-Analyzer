import { Fingerprint, ShieldCheck, Target } from "lucide-react";

import { HeroSection } from "@/components/sections/HeroSection";
import { WorkflowSection } from "@/components/sections/WorkflowSection";
import { ReportSection } from "@/components/sections/ReportSection";
import { FaqSection } from "@/components/sections/FaqSection";
import { CtaSection } from "@/components/sections/CtaSection";
import { Reveal } from "@/components/Reveal";

const PRINCIPLES = [
  {
    icon: Fingerprint,
    title: "Evidence over keywords",
    body: "A technology named in a skills list is not the same as a project that used it. Only supported claims count.",
  },
  {
    icon: Target,
    title: "One role at a time",
    body: "Generic résumé scores reward nothing in particular. A single job description keeps the feedback specific.",
  },
  {
    icon: ShieldCheck,
    title: "Private by default",
    body: "No account and no stored documents. Analytics are optional and never include document contents.",
  },
];

export function HomeView({ onStartAssessment }: { onStartAssessment: () => void }) {
  return (
    <main id="main">
      <HeroSection
        onStartAssessment={onStartAssessment}
        onSeeWorkflow={() =>
          document.getElementById("workflow")?.scrollIntoView({ behavior: "smooth", block: "start" })
        }
      />
      <WorkflowSection />
      <ReportSection />

      <section className="relative border-t border-white/[0.06] py-16 sm:py-20">
        <div className="mx-auto grid w-full max-w-[1240px] gap-px overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.06] md:grid-cols-3">
          {PRINCIPLES.map((principle, index) => {
            const Icon = principle.icon;
            return (
              <Reveal key={principle.title} delay={index * 0.06} className="bg-[#070a11]">
                <div className="h-full p-6 sm:p-7">
                  <span className="grid size-9 place-items-center rounded-lg border border-white/10 bg-white/[0.03]">
                    <Icon className="size-4 text-primary" />
                  </span>
                  <h3 className="mt-5 text-[14.5px] font-medium tracking-[-0.01em] text-foreground">
                    {principle.title}
                  </h3>
                  <p className="mt-2 text-[12.5px] leading-6 text-muted-foreground">
                    {principle.body}
                  </p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </section>

      <FaqSection />
      <CtaSection onStartAssessment={onStartAssessment} />
    </main>
  );
}
