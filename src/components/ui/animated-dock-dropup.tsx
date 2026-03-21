"use client";

import { useState, useRef, useEffect, type ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

export interface DropupOption {
  label: string;
  icon?: LucideIcon;
  description?: string;
  onClick: () => void;
}

interface AnimatedDockDropupProps {
  options: DropupOption[];
  children: ReactNode;
  className?: string;
  onInteractOutside?: (e: MouseEvent) => void;
}

/* ------------------------------------------------------------------ */
/*  Animation variants                                                 */
/* ------------------------------------------------------------------ */

const menuVariants = {
  hidden: { opacity: 0, scale: 0.92, filter: "blur(8px)" },
  visible: {
    opacity: 1,
    scale: 1,
    filter: "blur(0px)",
    transition: { type: "spring" as const, stiffness: 300, damping: 24, staggerChildren: 0.04 },
  },
  exit: {
    opacity: 0,
    scale: 0.92,
    filter: "blur(8px)",
    transition: { duration: 0.18, ease: "easeIn" as const },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 350, damping: 25 } },
  exit: { opacity: 0, y: 8, transition: { duration: 0.12 } },
};

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export default function AnimatedDockDropup({ options, children, className, onInteractOutside }: AnimatedDockDropupProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  /* ---- click-outside ---- */
  useEffect(() => {
    if (!isOpen) return;
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        if (onInteractOutside) onInteractOutside(e);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      {/* Trigger – renders whatever the parent passes */}
      <div onClick={() => setIsOpen((prev) => !prev)} className="cursor-pointer">
        {children}
      </div>

      {/* Drop-UP menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            variants={menuVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="absolute bottom-full mb-4 left-1/2 -translate-x-1/2 min-w-[220px] rounded-xl bg-popover/80 backdrop-blur-xl text-popover-foreground border border-border/50 shadow-2xl p-1.5 z-50 pointer-events-none"
          >
            {options.map((option, idx) => {
              const Icon = option.icon;
              return (
                <motion.button
                  key={idx}
                  variants={itemVariants}
                  onClick={() => { option.onClick(); setIsOpen(false); }}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors duration-150 hover:bg-muted/60 cursor-pointer pointer-events-auto"
                >
                  {Icon && <Icon className="size-4 shrink-0 text-muted-foreground" />}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{option.label}</p>
                    {option.description && (
                      <p className="text-xs text-muted-foreground truncate">{option.description}</p>
                    )}
                  </div>
                </motion.button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
