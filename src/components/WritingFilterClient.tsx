"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { WritingEntry, WritingKind } from "@/content/writing";

export function WritingFilterClient({ items }: { items: WritingEntry[] }) {
  const [kind, setKind] = useState<"all" | WritingKind>("all");

  const filtered =
    kind === "all" ? items : items.filter((w) => w.kind === kind);

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-center gap-3 rule-t rule-b py-5">
        <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink-muted mr-2">
          Format
        </span>
        {(["all", "article", "note"] as const).map((option) => {
          const active = kind === option;
          return (
            <button
              key={option}
              type="button"
              onClick={() => setKind(option)}
              className={`px-3.5 py-1 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors ${
                active
                  ? "bg-ink text-canvas font-medium"
                  : "rule-all text-ink-secondary hover:text-ink"
              }`}
            >
              {option === "all"
                ? "All"
                : option === "article"
                ? "Long-form Articles"
                : "Notes & Observations"}
            </button>
          );
        })}
      </div>

      <div className="divide-y divide-rule rule-b">
        {filtered.map((entry) => (
          <Link
            key={entry.slug}
            href={`/writing/${entry.slug}`}
            className="group grid gap-4 py-8 px-2 transition-colors hover:bg-surface/40 md:grid-cols-12 md:items-start"
          >
            <div className="md:col-span-3 space-y-1.5">
              <span className="inline-block font-mono text-[10px] uppercase tracking-[0.14em] text-accent rule-all px-2 py-0.5">
                {entry.kind === "article" ? "Article" : "Note"}
              </span>
              <p className="font-mono text-xs text-ink-muted">
                {entry.date} · {entry.topic}
              </p>
            </div>
            <div className="md:col-span-8 space-y-2">
              <h2 className="font-serif text-3xl text-ink group-hover:text-accent transition-colors">
                {entry.title}
              </h2>
              <p className="max-w-2xl text-sm leading-relaxed text-ink-secondary">
                {entry.excerpt}
              </p>
            </div>
            <div className="md:col-span-1 flex md:justify-end pt-1">
              <ArrowUpRight className="h-4 w-4 text-ink-muted group-hover:text-accent transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
