"use client";

import { useState } from "react";
import Link from "next/link";
import type { WritingEntry, WritingKind } from "@/content/writing";
import { useExperienceSettings } from "./ExperienceSettingsProvider";

export function HomeWritingTabs({ items }: { items: WritingEntry[] }) {
  const [tab, setTab] = useState<"all" | WritingKind>("all");
  const { playTick } = useExperienceSettings();

  const filtered = tab === "all" ? items : items.filter((w) => w.kind === tab);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4 text-small">
        {(
          [
            { id: "all", label: "All" },
            { id: "article", label: "Articles" },
            { id: "note", label: "Notes" },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              playTick(600, 0.02);
              setTab(t.id);
            }}
            aria-pressed={tab === t.id}
            className={`transition-colors ${
              tab === t.id
                ? "text-ink underline underline-offset-4"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="divide-y divide-rule border-t border-b border-rule">
        {filtered.map((entry) => (
          <Link
            key={entry.slug}
            href={`/gallery/writing/${entry.slug}`}
            className="group flex items-center gap-4 px-1 py-4 transition-colors hover:bg-hover"
          >
            <span className="truncate text-small text-ink transition-colors group-hover:text-accent">
              {entry.title}
            </span>
            <span className="dotted-leader" aria-hidden="true" />
            <span className="shrink-0 text-caption text-ink-muted">
              {entry.date}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
