import type { ProjectStatus } from "@/content/projects";

const statusMeta: Record<ProjectStatus, { label: string; mark: string }> = {
  completed: { label: "Completed", mark: "bg-ink" },
  ongoing: { label: "Ongoing", mark: "bg-accent" },
  experimental: { label: "Experimental", mark: "bg-data" },
  planned: { label: "Planned", mark: "bg-rule-strong" },
};

export function StatusBadge({ status }: { status: ProjectStatus }) {
  const meta = statusMeta[status];
  return (
    <span className="inline-flex items-center gap-2 text-caption text-ink-secondary">
      <span className={`h-2 w-2 ${meta.mark}`} aria-hidden="true" />
      {meta.label}
    </span>
  );
}
