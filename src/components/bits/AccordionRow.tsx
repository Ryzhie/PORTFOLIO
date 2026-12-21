"use client";

import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useExperienceSettings } from "../ExperienceSettingsProvider";

export function AccordionRow({
  title,
  subtitle,
  meta,
  children,
  defaultOpen = false,
}: {
  title: string;
  subtitle?: string;
  meta?: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const { playTick } = useExperienceSettings();

  return (
    <div className="group border-b border-rule last:border-b-0">
      <button
        type="button"
        onClick={() => {
          playTick(open ? 420 : 580, 0.024);
          setOpen((v) => !v);
        }}
        aria-expanded={open}
        className="flex w-full items-center gap-3 py-3.5 text-left transition-colors hover:bg-surface-hover/50 px-2"
      >
        <span
          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border border-rule bg-surface text-ink-muted transition-transform duration-200 ${
            open ? "rotate-90 text-accent border-accent/50" : "group-hover:text-ink"
          }`}
        >
          <ChevronRight className="h-3 w-3" />
        </span>

        <span className="font-medium text-sm text-ink shrink-0">{title}</span>
        {subtitle && (
          <span className="hidden sm:inline text-xs text-ink-muted truncate">
            {subtitle}
          </span>
        )}
        <span className="dotted-leader" aria-hidden="true" />
        {meta && (
          <span className="font-mono text-[11px] text-ink-muted shrink-0 tabular-nums">
            {meta}
          </span>
        )}
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="ml-4 border-l border-rule pl-6 pb-4 pt-1 pr-2 text-sm leading-relaxed text-ink-secondary">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
