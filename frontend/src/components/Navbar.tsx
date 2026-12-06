import { useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowUpRight, Menu, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { NAV_LINKS } from "@/lib/brand";
import { trackEvent } from "@/lib/analytics";
import { cn } from "@/lib/utils";

type NavbarProps = {
  activeView: "home" | "processing" | "results";
  onStartAssessment: () => void;
  onHome: () => void;
};

const VIEW_LABEL: Record<NavbarProps["activeView"], string> = {
  home: "Overview",
  processing: "Live assessment",
  results: "Alignment report",
};

export function Navbar({ activeView, onStartAssessment, onHome }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);
  const [activeSection, setActiveSection] = useState("overview");
  const [menuOpen, setMenuOpen] = useState(false);
  const isHome = activeView === "home";

  useEffect(() => {
    const handleScroll = () => {
      const top = window.scrollY;
      setScrolled(top > 10);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(1, Math.max(0, top / max)) : 0);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll);
    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, []);

  useEffect(() => {
    if (!isHome) return;

    const sections = NAV_LINKS.map((link) => document.getElementById(link.href.slice(1))).filter(
      (section): section is HTMLElement => Boolean(section),
    );

    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target.id) setActiveSection(visible.target.id);
      },
      { rootMargin: "-42% 0px -48% 0px", threshold: [0, 0.15, 0.4] },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [isHome]);

  const handleLink = (href: string, label: string) => {
    trackEvent("nav_click", { target: label, location: "navbar" });
    setMenuOpen(false);

    if (!isHome) {
      onHome();
      window.setTimeout(() => {
        document.querySelector(href)?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 90);
    }
  };

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
      >
        Skip to content
      </a>

      <header className="fixed inset-x-0 top-0 z-50">
        <div
          className={cn(
            "relative transition-[background-color,border-color,box-shadow] duration-500",
            scrolled
              ? "glass-nav"
              : "border-b border-transparent bg-gradient-to-b from-[#05070c]/70 to-transparent",
          )}
        >
          <div className="mx-auto flex h-[68px] w-full max-w-[1240px] items-center justify-between gap-6 px-5 sm:px-8">
            <button
              type="button"
              onClick={() => {
                onHome();
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="flex items-center gap-2.5 rounded-lg"
              aria-label="SkillSync home"
            >
              <img
                src="/logo-transparent.png"
                alt="SkillSync"
                width={1329}
                height={330}
                className="h-[30px] w-auto select-none"
                draggable={false}
              />
            </button>

            {isHome ? (
              <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Primary">
                {NAV_LINKS.map((link) => {
                  const active = activeSection === link.href.slice(1);
                  return (
                    <a
                      key={link.href}
                      href={link.href}
                      onClick={() => handleLink(link.href, link.label)}
                      aria-current={active ? "true" : undefined}
                      className={cn(
                        "relative rounded-full px-3.5 py-2 text-[13px] font-medium tracking-[-0.01em] transition-colors duration-200",
                        active
                          ? "text-foreground"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {link.label}
                      <span
                        className={cn(
                          "absolute inset-x-3.5 -bottom-px h-px origin-center bg-primary transition-transform duration-300",
                          active ? "scale-x-100" : "scale-x-0",
                        )}
                      />
                    </a>
                  );
                })}
              </nav>
            ) : (
              <div className="hidden items-center gap-2.5 lg:flex">
                <span className="size-1.5 rounded-full bg-primary shadow-[0_0_12px_rgba(252,163,17,0.9)]" />
                <span className="font-mono text-[10.5px] uppercase tracking-[0.22em] text-muted-foreground">
                  {VIEW_LABEL[activeView]}
                </span>
              </div>
            )}

            <div className="flex items-center gap-2">
              <Button
                size="sm"
                className="hidden h-10 px-4 sm:inline-flex"
                onClick={() => {
                  trackEvent("cta_click", { location: "navbar" });
                  onStartAssessment();
                }}
              >
                {isHome ? "Analyze résumé" : "New assessment"}
                <ArrowUpRight className="size-3.5" />
              </Button>

              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                aria-label="Open menu"
                aria-expanded={menuOpen}
                className="grid size-10 place-items-center rounded-[10px] border border-white/10 bg-white/[0.04] text-foreground/85 backdrop-blur-xl transition-colors hover:border-white/20 hover:bg-white/[0.08] lg:hidden"
              >
                <Menu className="size-[18px]" />
              </button>
            </div>
          </div>

          <div className="absolute inset-x-0 bottom-0 h-px bg-white/[0.06]">
            <div
              className="h-px origin-left bg-gradient-to-r from-primary/40 via-primary to-primary/40 transition-transform duration-150 ease-out"
              style={{ transform: `scaleX(${progress})` }}
            />
          </div>
        </div>
      </header>

      <Dialog.Root open={menuOpen} onOpenChange={setMenuOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="modal-overlay fixed inset-0 z-[60] bg-black/65 backdrop-blur-[3px]" />
          <Dialog.Content
            className={cn(
              "sheet-in fixed inset-y-0 right-0 z-[61] flex w-[min(88vw,380px)] flex-col border-l border-white/10",
              "bg-[linear-gradient(180deg,rgba(10,14,23,0.98),rgba(5,8,13,0.99))] shadow-[-30px_0_80px_-40px_rgba(0,0,0,0.9)]",
              "focus:outline-none",
            )}
          >
            <Dialog.Title className="sr-only">SkillSync menu</Dialog.Title>
            <Dialog.Description className="sr-only">
              Browse sections of SkillSync or start an assessment.
            </Dialog.Description>

            <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
              <img
                src="/logo-transparent.png"
                alt="SkillSync"
                width={1329}
                height={330}
                className="h-6 w-auto"
              />
              <Dialog.Close
                className="grid size-9 place-items-center rounded-lg border border-white/10 bg-white/[0.04] text-muted-foreground transition-colors hover:text-foreground"
                aria-label="Close menu"
              >
                <X className="size-4" />
              </Dialog.Close>
            </div>

            <nav className="flex-1 overflow-y-auto px-5 py-6" aria-label="Mobile">
              <p className="eyebrow">Navigate</p>
              <ul className="mt-4 space-y-1">
                {NAV_LINKS.map((link, index) => (
                  <li
                    key={link.href}
                    style={{ animationDelay: `${80 + index * 55}ms` }}
                    className="enter-up"
                  >
                    <a
                      href={link.href}
                      onClick={() => handleLink(link.href, link.label)}
                      className="group flex items-center justify-between gap-4 rounded-xl px-3 py-3.5 transition-colors hover:bg-white/[0.05]"
                    >
                      <span className="flex items-baseline gap-3">
                        <span className="font-mono text-[10px] text-primary/70">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span className="text-[17px] font-medium tracking-[-0.02em] text-foreground">
                          {link.label}
                        </span>
                      </span>
                      <ArrowUpRight className="size-4 text-muted-foreground/50 transition-all group-hover:translate-x-0.5 group-hover:text-primary" />
                    </a>
                  </li>
                ))}
              </ul>

              <div className="mt-8 rounded-2xl border border-primary/20 bg-primary/[0.06] p-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-primary/90">
                  One target role
                </p>
                <p className="mt-2 text-[13px] leading-6 text-muted-foreground">
                  Bring the résumé you plan to submit and the full job description. The report is
                  specific to that pairing.
                </p>
              </div>
            </nav>

            <div className="border-t border-white/[0.07] p-5">
              <Button
                className="w-full"
                onClick={() => {
                  setMenuOpen(false);
                  trackEvent("cta_click", { location: "mobile_menu" });
                  onStartAssessment();
                }}
              >
                Analyze a résumé
                <ArrowUpRight className="size-4" />
              </Button>
              <p className="mt-3 text-center font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground/70">
                PDF · DOCX · MD · TXT · 10 MB
              </p>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
