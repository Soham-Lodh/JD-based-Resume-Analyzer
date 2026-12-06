import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/Reveal";

export function CtaSection({ onStartAssessment }: { onStartAssessment: () => void }) {
  return (
    <section className="relative py-8 sm:py-12">
      <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8">
        <Reveal>
          <div className="relative overflow-hidden rounded-[26px] border border-primary/20 bg-[radial-gradient(120%_180%_at_18%_-20%,rgba(252,163,17,0.16),rgba(9,13,22,0.9)_58%)] px-6 py-10 sm:px-10 sm:py-12">
            <div
              className="pointer-events-none absolute -right-20 -top-28 size-[360px] rounded-full border border-primary/10"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute -right-8 -top-40 size-[360px] rounded-full border border-primary/[0.07]"
              aria-hidden="true"
            />

            <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary/90">
                  Start with one target role
                </p>
                <h2 className="display mt-4 max-w-[20ch] text-[clamp(1.9rem,3.6vw,2.7rem)] text-foreground">
                  Apply with evidence, not guesswork.
                </h2>
                <p className="mt-3 max-w-[46ch] text-[13.5px] leading-6 text-muted-foreground">
                  Two documents in, one clear report out. No account, no stored files, no generic
                  advice.
                </p>
              </div>

              <div className="flex shrink-0 flex-col gap-3 sm:flex-row lg:flex-col lg:items-stretch">
                <Button size="lg" onClick={onStartAssessment} className="group">
                  Analyze my résumé
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                </Button>
                <p className="text-center font-mono text-[9.5px] uppercase tracking-[0.16em] text-muted-foreground/70 lg:text-right">
                  PDF · DOCX · MD · TXT
                </p>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
