"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import {
  projectCategories,
  projectStatuses,
  type ProjectCategory,
  type ProjectEntry,
  type ProjectStatus,
} from "@/content/projects";
import { StatusBadge } from "./StatusBadge";

export function ProjectsFilterClient({ items }: { items: ProjectEntry[] }) {
  const [category, setCategory] = useState<"All" | ProjectCategory>("All");
  const [status, setStatus] = useState<"All" | ProjectStatus>("All");

  const filtered = items.filter((p) => {
    const matchCategory = category === "All" || p.category === category;
    const matchStatus = status === "All" || p.status === status;
    return matchCategory && matchStatus;
  });

  return (
    <div className="space-y-10">
      {/* Controls */}
      <div className="space-y-5 rule-t rule-b py-6">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink-muted w-20">
            Area
          </span>
          <div className="flex flex-wrap gap-2">
            {projectCategories.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-3 py-1 text-xs transition-colors ${
                    active
                      ? "bg-ink text-canvas font-medium"
                      : "rule-all text-ink-secondary hover:text-ink hover:border-ink-muted"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink-muted w-20">
            Status
          </span>
          <div className="flex flex-wrap gap-2">
            {projectStatuses.map((st) => {
              const active = status === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatus(st)}
                  className={`px-3 py-1 font-mono text-[11px] uppercase tracking-[0.12em] transition-colors ${
                    active
                      ? "bg-accent text-canvas font-medium"
                      : "rule-all text-ink-secondary hover:text-ink hover:border-ink-muted"
                  }`}
                >
                  {st}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="rule-all bg-surface/50 p-10 text-center space-y-2">
          <p className="font-serif text-2xl text-ink">No projects match these filters.</p>
          <p className="text-sm text-ink-muted">
            New entries can be added cleanly in <code className="font-mono text-xs text-ink-secondary">src/content/projects.ts</code>.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-rule rule-b">
          {filtered.map((project) => (
            <Link
              key={project.slug}
              href={`/projects/${project.slug}`}
              className="group grid gap-4 py-8 transition-colors hover:bg-surface/40 px-2 md:grid-cols-12 md:items-center"
            >
              <div className="md:col-span-1 font-mono text-xs text-ink-muted">
                {project.index}
              </div>
              <div className="md:col-span-4">
                <h2 className="font-serif text-3xl text-ink group-hover:text-accent transition-colors">
                  {project.title}
                </h2>
                <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted">
                  {project.category} · {project.year}
                </p>
              </div>
              <div className="md:col-span-4 text-sm leading-relaxed text-ink-secondary">
                {project.summary}
              </div>
              <div className="md:col-span-3 flex items-center justify-between md:justify-end gap-5">
                <StatusBadge status={project.status} />
                <ArrowUpRight className="h-4 w-4 text-ink-muted group-hover:text-accent transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
