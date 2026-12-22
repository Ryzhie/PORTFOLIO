"use client";

import { useState } from "react";
import Link from "next/link";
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
    <div className="space-y-8">
      {/* Controls */}
      <div className="space-y-4 border-t border-b border-rule py-4">
        <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
          <span className="w-16 text-caption text-ink-muted">Area</span>
          <div className="flex flex-wrap gap-2">
            {projectCategories.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  aria-pressed={active}
                  className={`rounded-card px-4 py-1 text-small transition-colors ${
                    active
                      ? "bg-ink text-canvas"
                      : "rule-all text-ink-secondary hover:border-ink-muted hover:text-ink"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
          <span className="w-16 text-caption text-ink-muted">Status</span>
          <div className="flex flex-wrap gap-2">
            {projectStatuses.map((st) => {
              const active = status === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatus(st)}
                  aria-pressed={active}
                  className={`rounded-card px-4 py-1 text-small transition-colors ${
                    active
                      ? "bg-ink text-canvas"
                      : "rule-all text-ink-secondary hover:border-ink-muted hover:text-ink"
                  }`}
                >
                  {st.charAt(0).toUpperCase() + st.slice(1)}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="space-y-2 border-t border-rule py-16">
          <p className="text-title text-ink">Nothing matches both filters.</p>
          <p className="text-small text-ink-muted">
            Clear one and the archive comes back.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-rule border-b border-rule">
          {filtered.map((project) => (
            <Link
              key={project.slug}
              href={`/projects/${project.slug}`}
              className="group grid gap-4 px-2 py-8 transition-colors hover:bg-hover md:grid-cols-12 md:items-baseline"
            >
              <div className="md:col-span-4">
                <h2 className="text-title text-ink transition-colors group-hover:text-accent">
                  {project.title}
                </h2>
                <p className="mt-2 text-caption text-ink-muted">
                  {project.category}, {project.year}
                </p>
              </div>
              <div className="text-small text-ink-secondary md:col-span-5">
                {project.summary}
              </div>
              <div className="flex items-center justify-between gap-4 md:col-span-3 md:justify-end">
                <StatusBadge status={project.status} />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
