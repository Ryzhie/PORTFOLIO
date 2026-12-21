"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { WritingEntry, WritingKind } from "@/content/writing";
import { useExperienceSettings } from "./ExperienceSettingsProvider";

export function HomeWritingTabs({ items }: { items: WritingEntry[] }) {
  const [tab, setTab] = useState<"all" | WritingKind>("all");
  const { playTick } = useExperienceSettings();

  const filtered = tab === "all" ? items : items.filter((w) => w.kind === tab);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
        {(
          [
            { id: "all", label: "All" },
            { id: "article", label: "Articles" },
            { id: "note", label: "Notes & Observations" },
          ] as const
        ).map((t, i) => (
          <span key={t.id} className="inline-flex items-center gap-2">
            {i > 0 && <span className="text-rule-strong">/</span>}
            <button
              type="button"
              onClick={() => {
                playTick(600, 0.02);
                setTab(t.id);
              }}
              className={`transition-colors ${
                tab === t.id
                  ? "text-accent font-medium underline underline-offset-4 decoration-accent"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              {t.label}
            </button>
          </span>
        ))}
      </div>

      <div className="divide-y divide-rule rule-t rule-b">
        {filtered.map((entry) => (
          <Link
            key={entry.slug}
            href={`/writing/${entry.slug}`}
            className="group flex items-center gap-3 py-3.5 px-1 transition-colors hover:bg-surface-hover/40"
          >
            {/* Dithered mini thumbnail placeholder */}
            <span
              aria-hidden="true"
              className="hidden sm:flex h-9 w-12 shrink-0 items-center justify-center border border-rule bg-surface text-ink-muted dither-grid font-mono text-[9px]"
            >
              <span className="bg-surface/90 px-1 uppercase text-[8px] text-accent">
                {entry.kind === "article" ? "ESS" : "NOTE"}
              </span>
            </span>

            <span className="text-sm text-ink group-hover:text-accent transition-colors truncate">
              {entry.title}
            </span>
            <span className="dotted-leader" aria-hidden="true" />
            <span className="font-mono text-[11px] text-ink-muted shrink-0">
              {entry.date}
            </span>
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-ink-muted group-hover:text-accent" />
          </Link>
        ))}
      </div>
    </div>
  );
}
