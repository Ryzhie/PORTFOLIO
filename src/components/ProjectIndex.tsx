"use client";

import Link from "next/link";
import { useState } from "react";
import type { ProjectEntry } from "@/content/projects";
import { StatusBadge } from "./StatusBadge";

export function ProjectIndex({ items }: { items: ProjectEntry[] }) {
  const [hoveredSlug, setHoveredSlug] = useState<string>(items[0]?.slug ?? "");
  const active = items.find((p) => p.slug === hoveredSlug) ?? items[0];

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="divide-y divide-rule border-t border-b border-rule lg:col-span-7">
        {items.map((project) => {
          const isActive = project.slug === active?.slug;
          return (
            <Link
              key={project.slug}
              href={`/projects/${project.slug}`}
              onMouseEnter={() => setHoveredSlug(project.slug)}
              onFocus={() => setHoveredSlug(project.slug)}
              className="group flex flex-col gap-2 px-2 py-8 transition-colors hover:bg-hover sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <h3
                  className={`text-title transition-colors ${
                    isActive ? "text-ink" : "text-ink-secondary group-hover:text-ink"
                  }`}
                >
                  {project.title}
                </h3>
                <p className="mt-2 text-caption text-ink-muted">
                  {project.category}, {project.year}
                </p>
              </div>

              <div className="flex items-center gap-4">
                <StatusBadge status={project.status} />
              </div>
            </Link>
          );
        })}
      </div>

      {active && (
        <div className="hidden lg:col-span-5 lg:block">
          <div className="sticky top-32 space-y-4 rule-all bg-surface p-8">
            <div className="flex items-center justify-between border-b border-rule pb-4">
              <span className="text-caption text-ink-muted">
                {active.category}
              </span>
              {active.pendingDisclosure && (
                <span className="text-caption text-ink-muted">
                  Not published yet
                </span>
              )}
            </div>

            <h4 className="text-heading text-ink">{active.title}</h4>

            <p className="text-small text-ink-secondary">{active.summary}</p>

            <ul className="flex flex-wrap gap-2 border-t border-rule pt-4">
              {active.tags.map((tag) => (
                <li
                  key={tag}
                  className="rounded-card rule-all px-2 py-1 text-caption text-ink-muted"
                >
                  {tag}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
