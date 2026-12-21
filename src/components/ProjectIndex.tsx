"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import type { ProjectEntry } from "@/content/projects";
import { StatusBadge } from "./StatusBadge";

export function ProjectIndex({ items }: { items: ProjectEntry[] }) {
  const [hoveredSlug, setHoveredSlug] = useState<string>(items[0]?.slug ?? "");
  const active = items.find((p) => p.slug === hoveredSlug) ?? items[0];

  return (
    <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
      {/* Numbered editorial list */}
      <div className="lg:col-span-7 divide-y divide-rule rule-t rule-b">
        {items.map((project) => {
          const isActive = project.slug === active?.slug;
          return (
            <Link
              key={project.slug}
              href={`/projects/${project.slug}`}
              onMouseEnter={() => setHoveredSlug(project.slug)}
              onFocus={() => setHoveredSlug(project.slug)}
              className="group flex flex-col gap-3 py-6 transition-colors hover:bg-surface/60 px-2 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-baseline gap-5">
                <span className="font-mono text-xs text-ink-muted tabular-nums">
                  {project.index}
                </span>
                <div>
                  <h3
                    className={`font-serif text-3xl tracking-tight transition-colors ${
                      isActive ? "text-ink" : "text-ink-secondary group-hover:text-ink"
                    }`}
                  >
                    {project.title}
                  </h3>
                  <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted">
                    {project.category} · {project.year}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-5 pl-9 sm:pl-0">
                <StatusBadge status={project.status} />
                <ArrowUpRight className="h-4 w-4 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent" />
              </div>
            </Link>
          );
        })}
      </div>

      {/* Live preview frame (desktop) */}
      {active && (
        <div className="hidden lg:block lg:col-span-5">
          <div className="sticky top-28 rule-all bg-surface p-7">
            <div className="flex items-center justify-between border-b border-rule pb-4">
              <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink-muted">
                Preview · {active.index}
              </span>
              {active.pendingDisclosure && (
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-accent">
                  Pending Disclosure
                </span>
              )}
            </div>

            <div className="mt-6 space-y-4">
              <div className="flex items-center gap-3">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: active.accentTone }}
                  aria-hidden="true"
                />
                <h4 className="font-serif text-3xl text-ink">{active.title}</h4>
              </div>

              <p className="text-sm leading-relaxed text-ink-secondary">
                {active.summary}
              </p>

              <div className="pt-4 rule-t flex flex-wrap gap-2">
                {active.tags.map((tag) => (
                  <span
                    key={tag}
                    className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted rule-all px-2.5 py-1"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
