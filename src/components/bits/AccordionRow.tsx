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
        className="flex w-full items-center gap-4 px-2 py-4 text-left transition-colors hover:bg-hover"
      >
        <span
          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-card border border-rule text-ink-muted transition-transform duration-200 ${
            open ? "rotate-90 border-accent text-accent" : "group-hover:text-ink"
          }`}
        >
          <ChevronRight className="h-3 w-3" />
        </span>

        <span className="flex min-w-0 flex-1 flex-col gap-1 text-left sm:flex-row sm:items-baseline sm:gap-4">
          <span className="truncate text-small font-medium text-ink">{title}</span>
          {subtitle && (
            <span className="truncate text-small text-ink-muted">{subtitle}</span>
          )}
        </span>
        {meta && (
          <span className="shrink-0 text-caption text-ink-muted tabular-nums">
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
            <div className="ml-4 border-l border-rule pr-2 pb-4 pl-8 pt-1 text-small text-ink-secondary">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
