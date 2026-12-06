"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";

import { cn } from "@/lib/utils";

const EASE = [0.16, 1, 0.3, 1] as const;

export function BentoGrid({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6", className)}>
      {children}
    </div>
  );
}

export function BentoCard({
  eyebrow,
  title,
  description,
  graphic,
  className,
  index = 0,
  tone = "default",
}: {
  eyebrow: ReactNode;
  title: ReactNode;
  description: ReactNode;
  graphic?: ReactNode;
  className?: string;
  index?: number;
  tone?: "default" | "amber";
}) {
  const reduce = useReducedMotion();

  return (
    <motion.article
      initial={reduce ? false : { opacity: 0, y: 26 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-8% 0px -8% 0px" }}
      transition={{ duration: 0.8, delay: index * 0.06, ease: EASE }}
      whileHover={reduce ? undefined : { y: -5 }}
      className={cn(
        "group surface card-corner relative flex min-h-[320px] flex-col overflow-hidden rounded-[22px]",
        tone === "amber" &&
          "border-primary/25 bg-[linear-gradient(165deg,rgba(252,163,17,0.12),rgba(9,13,22,0.72)_58%)]",
        className,
      )}
    >
      <div className="relative min-h-[190px] flex-1 overflow-hidden">
        {graphic}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#080c14] via-[#080c14]/70 to-transparent" />
      </div>

      <div className="relative z-10 p-6 pt-2">
        <p className="eyebrow">{eyebrow}</p>
        <h3 className="mt-3 text-[17px] font-medium tracking-[-0.02em] text-foreground">
          {title}
        </h3>
        <p className="mt-2 max-w-[46ch] text-[13px] leading-6 text-muted-foreground">
          {description}
        </p>
      </div>

      <span className="pointer-events-none absolute inset-0 rounded-[22px] opacity-0 ring-1 ring-inset ring-primary/25 transition-opacity duration-500 group-hover:opacity-100" />
      <span className="pointer-events-none absolute -right-10 -bottom-16 size-40 rounded-full bg-primary/10 opacity-0 blur-3xl transition-opacity duration-500 group-hover:opacity-100" />
    </motion.article>
  );
}
