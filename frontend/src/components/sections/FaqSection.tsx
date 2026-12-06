import { Plus } from "lucide-react";

import { Reveal } from "@/components/Reveal";
import { FAQS } from "@/lib/brand";
import { trackEvent } from "@/lib/analytics";

export function FaqSection() {
  return (
    <section id="faq" className="relative border-t border-white/[0.06] py-24 sm:py-28">
      <div className="mx-auto grid w-full max-w-[1240px] gap-12 px-5 sm:px-8 lg:grid-cols-[0.78fr_1.22fr] lg:gap-16">
        <Reveal>
          <div className="lg:sticky lg:top-28">
            <p className="eyebrow flex items-center gap-3">
              <span className="eyebrow-line" />
              Questions
            </p>
            <h2 className="display mt-5 text-[clamp(2rem,3.8vw,3rem)] text-foreground">
              The honest details.
            </h2>
            <p className="mt-5 max-w-[36ch] text-[14px] leading-7 text-muted-foreground">
              What the score means, what happens to your files, and where the limits are. The
              report itself explains how the score was reached.
            </p>
          </div>
        </Reveal>

        <div className="border-t border-white/[0.08]">
          {FAQS.map((faq, index) => (
            <Reveal key={faq.question} delay={index * 0.04} distance={14}>
              <details
                className="group border-b border-white/[0.08]"
                onToggle={(event) => {
                  if (event.currentTarget.open) {
                    trackEvent("faq_open", { question: faq.question });
                  }
                }}
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-[15px] font-medium text-foreground transition-colors hover:text-white [&::-webkit-details-marker]:hidden">
                  <span className="flex items-baseline gap-4">
                    <span className="font-mono text-[10px] text-primary/60">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    {faq.question}
                  </span>
                  <span className="grid size-7 shrink-0 place-items-center rounded-full border border-white/10 bg-white/[0.03] transition-colors group-open:border-primary/40 group-open:bg-primary/10">
                    <Plus className="size-3.5 text-muted-foreground transition-transform duration-300 group-open:rotate-45 group-open:text-primary" />
                  </span>
                </summary>
                <div className="pb-6 pl-[30px] pr-10">
                  <p className="max-w-[62ch] text-[13.5px] leading-7 text-muted-foreground">
                    {faq.answer}
                  </p>
                </div>
              </details>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
