"use client";

import { useState } from "react";
import Link from "next/link";
import type { WritingEntry, WritingKind } from "@/content/writing";

export function WritingFilterClient({ items }: { items: WritingEntry[] }) {
  const [kind, setKind] = useState<"all" | WritingKind>("all");

  const filtered =
    kind === "all" ? items : items.filter((w) => w.kind === kind);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-2 border-t border-b border-rule py-4">
        <span className="mr-2 text-caption text-ink-muted">Format</span>
        {(["all", "article", "note"] as const).map((option) => {
          const active = kind === option;
          return (
            <button
              key={option}
              type="button"
              onClick={() => setKind(option)}
              aria-pressed={active}
              className={`rounded-card px-4 py-1 text-small transition-colors ${
                active
                  ? "bg-ink text-canvas"
                  : "rule-all text-ink-secondary hover:text-ink"
              }`}
            >
              {option === "all"
                ? "All"
                : option === "article"
                ? "Long-form"
                : "Notes"}
            </button>
          );
        })}
      </div>

      <div className="divide-y divide-rule border-b border-rule">
        {filtered.map((entry) => (
          <Link
            key={entry.slug}
            href={`/writing/${entry.slug}`}
            className="group grid gap-4 px-2 py-8 transition-colors hover:bg-hover md:grid-cols-12 md:items-start"
          >
            <div className="space-y-2 md:col-span-3">
              <p className="text-caption text-ink-muted">
                {entry.kind === "article" ? "Article" : "Note"}
              </p>
              <p className="text-caption text-ink-muted">
                {entry.date}, {entry.topic}
              </p>
            </div>
            <div className="space-y-2 md:col-span-9">
              <h2 className="text-title text-ink transition-colors group-hover:text-accent">
                {entry.title}
              </h2>
              <p className="max-w-measure text-small text-ink-secondary">
                {entry.excerpt}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
