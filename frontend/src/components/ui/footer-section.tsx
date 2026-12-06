"use client";

import { ArrowUp, ArrowUpRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { BRAND, NAV_LINKS } from "@/lib/brand";

type FooterSectionProps = {
  onStartAssessment: () => void;
};


export function FooterSection({ onStartAssessment }: FooterSectionProps) {

  return (
    <footer className="relative mt-24 overflow-hidden border-t border-white/[0.07]">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/45 to-transparent" />
      <div className="pointer-events-none absolute -bottom-40 left-1/2 size-[520px] -translate-x-1/2 rounded-full bg-primary/[0.06] blur-[120px]" />

      <div className="relative mx-auto w-full max-w-[1240px] px-5 pb-8 pt-14 sm:px-8 sm:pt-16">
        <div className="grid gap-10 lg:grid-cols-[1.3fr_0.7fr_0.9fr] lg:gap-0">
          <div className="lg:pr-12">
            <img
              src="/logo-transparent.png"
              alt="SkillSync"
              width={1329}
              height={330}
              className="h-7 w-auto"
            />
            <p className="mt-5 max-w-[36ch] text-[13.5px] leading-6 text-muted-foreground">
              Compare one résumé with one job description and see what the evidence actually
              supports — before you apply.
            </p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
              <span className="size-1.5 rounded-full bg-primary" />
              {BRAND.formats.join(" · ")} · {BRAND.maxFileSizeMb} MB
            </div>
          </div>

          <div className="lg:border-l lg:border-white/[0.07] lg:pl-10">
            <h3 className="font-mono text-[10.5px] uppercase tracking-[0.22em] text-muted-foreground">
              Explore
            </h3>
            <nav className="mt-5 space-y-3 text-sm" aria-label="Footer">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="block text-muted-foreground transition-colors hover:text-foreground"
                >
                  {link.label}
                </a>
              ))}
            </nav>
          </div>

          <div className="lg:border-l lg:border-white/[0.07] lg:pl-10">
            <h3 className="font-mono text-[10.5px] uppercase tracking-[0.22em] text-muted-foreground">
              Start
            </h3>
            <Button className="group mt-5 w-full sm:w-auto" onClick={onStartAssessment}>
              Analyze a résumé
              <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Button>

          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-white/[0.07] pt-5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground/60 sm:flex-row sm:items-center sm:justify-between">
          <p>No account · Documents are not stored · Model output can be wrong</p>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="inline-flex items-center gap-1.5 uppercase tracking-[0.14em] transition-colors hover:text-foreground"
          >
            Back to top
            <ArrowUp className="size-3" />
          </button>
        </div>
      </div>
    </footer>
  );
}
