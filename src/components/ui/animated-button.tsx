"use client";

import { FC } from "react";
import { LucideIcon, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";

interface Props extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  icon?: LucideIcon;
  href?: string;
  variant?: "default" | "blue-glass" | "emerald-glass" | "red-glass";
}

/**
 * AnimatedButton — Liquid Fill Engine
 *
 * Layout (at rest):
 *   ┌──────────────────────────────────────────┐
 *   │ ●  │  Label text               │         │
 *   │◄──►│◄────────────────────────►│◄──────►│
 *   │ pl │       flex-1 text         │  pr-6  │
 *   └──────────────────────────────────────────┘
 *
 * The decorative circle span is position:absolute and purely visual.
 * All layout is driven by padding on the <button> itself:
 *   pl-[52px]  — reserves space for the icon (40px circle + 12px gap)
 *   pr-6       — right breathing room
 *
 * The icon sits inside the circle via another absolute span at left-1 top-1 bottom-1.
 */
export const AnimatedButton: FC<Props> = ({
  label,
  icon: Icon = Plus,
  className,
  href,
  onClick,
  variant = "default",
  ...props
}) => {
  const isBlue    = variant === "blue-glass";
  const isEmerald = variant === "emerald-glass";
  const isRed     = variant === "red-glass";

  // ── Circle background ──────────────────────────────────────────────────────
  const circleBg = isBlue
    ? "bg-gradient-to-br from-blue-500/20 to-cyan-400/20 backdrop-blur-md border border-white/20 shadow-[inset_0_0_12px_rgba(255,255,255,0.2)]"
    : isEmerald
    ? "bg-gradient-to-br from-emerald-500/20 to-emerald-400/20 backdrop-blur-md border border-white/20 shadow-[inset_0_0_12px_rgba(255,255,255,0.2)]"
    : isRed
    ? "bg-gradient-to-br from-red-500/20 to-rose-400/20 backdrop-blur-md border border-white/20 shadow-[inset_0_0_12px_rgba(255,255,255,0.2)]"
    : "bg-primary";

  // ── Icon colour ────────────────────────────────────────────────────────────
  const iconColor = isBlue
    ? "text-blue-600 group-hover:text-blue-700"
    : isEmerald
    ? "text-emerald-600 group-hover:text-emerald-700"
    : isRed
    ? "text-red-600 group-hover:text-red-700"
    : "text-primary-foreground";

  // ── Label colour ───────────────────────────────────────────────────────────
  const labelColor = isBlue
    ? "text-zinc-800 group-hover:text-blue-900 dark:group-hover:text-blue-100"
    : isEmerald
    ? "text-zinc-800 group-hover:text-emerald-900 dark:group-hover:text-emerald-100"
    : isRed
    ? "text-zinc-800 group-hover:text-red-900 dark:group-hover:text-red-100"
    : "text-zinc-800 group-hover:text-primary-foreground";

  // ── Button shell ───────────────────────────────────────────────────────────
  const buttonBorder = isBlue
    ? "bg-blue-500/5 border-blue-500/20 hover:shadow-[0_8px_32px_rgba(59,130,246,0.15)] hover:border-blue-400/40"
    : isEmerald
    ? "bg-emerald-500/5 border-emerald-500/20 hover:shadow-[0_8px_32px_rgba(16,185,129,0.15)] hover:border-emerald-400/40"
    : isRed
    ? "bg-red-500/5 border-red-500/20 hover:shadow-[0_8px_32px_rgba(239,68,68,0.15)] hover:border-red-400/40"
    : "bg-background border-border/50 hover:shadow-md hover:border-primary/50";

  const shellClasses = cn(
    // Core shape — height fixed, width follows content
    "group relative h-12 cursor-pointer select-none",
    "rounded-full border outline-none",
    "overflow-hidden",
    // Layout: padding reserves icon zone on left + breathing room on right
    "inline-flex items-center",
    "pl-[52px] pr-6",
    // Transitions
    "transition-[box-shadow,border-color] duration-300",
    buttonBorder,
    className
  );

  const inner = (
    <>
      {/* ── Liquid-fill circle (decorative, absolute) ─────────────────────── */}
      {/* Starts as w-10 (40px) pill behind the icon, expands to full width on hover */}
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute left-1 top-1 bottom-1 rounded-full",
          "w-10 transition-[width] duration-500 ease-out",
          "group-hover:w-[calc(100%-8px)]",
          circleBg
        )}
      />

      {/* ── Icon (absolute, centred inside the circle zone) ────────────────── */}
      {/* left-1 + w-10 = same bounds as the circle above */}
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute left-1 top-1 bottom-1 w-10",
          "flex items-center justify-center",
          "transition-transform duration-500 ease-out group-hover:translate-x-0.5",
          "z-10"
        )}
      >
        <Icon className={cn("size-4 transition-colors duration-500", iconColor)} />
      </span>

      {/* ── Label (in flow, positioned by pl-[52px] on the shell) ─────────── */}
      <span
        className={cn(
          "relative z-10 whitespace-nowrap",
          "text-sm font-medium tracking-wide",
          "transition-colors duration-500",
          labelColor
        )}
      >
        {label}
      </span>
    </>
  );

  if (href) {
    return (
      <Link href={href} className={shellClasses} onClick={onClick as any}>
        {inner}
      </Link>
    );
  }

  return (
    <button className={shellClasses} onClick={onClick} {...props}>
      {inner}
    </button>
  );
};
