import { useId, type ReactNode } from "react";

import { cn } from "@/lib/utils";

type ScoreDialProps = {
  value: number;
  size?: number;
  stroke?: number;
  className?: string;
  children?: ReactNode;
  dim?: boolean;
};

export function ScoreDial({
  value,
  size = 148,
  stroke = 6,
  className,
  children,
  dim = false,
}: ScoreDialProps) {
  const gradientId = `dial-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const percent = Math.max(0, Math.min(100, value));
  const offset = circumference - (percent / 100) * circumference;

  return (
    <div
      className={cn("relative inline-grid shrink-0 place-items-center", className)}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffe0a3" />
            <stop offset="55%" stopColor="#fca311" />
            <stop offset="100%" stopColor="#d97706" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.09)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          opacity={dim ? 0.75 : 1}
          style={{ transition: "stroke-dashoffset 1.4s cubic-bezier(0.16, 1, 0.3, 1)" }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">
        {children ?? (
          <div className="text-center">
            <span className="block text-[clamp(2rem,3.4vw,2.6rem)] font-medium leading-none tracking-[-0.05em] text-foreground tabular">
              {Math.round(percent)}
            </span>
            <span className="mt-1 block font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground">
              / 100
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
