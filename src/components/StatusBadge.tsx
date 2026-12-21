import type { ProjectStatus } from "@/content/projects";

const statusMeta: Record<ProjectStatus, { label: string; color: string }> = {
  completed: { label: "Completed", color: "bg-status-completed" },
  ongoing: { label: "Ongoing", color: "bg-status-ongoing" },
  experimental: { label: "Experimental", color: "bg-status-experimental" },
  planned: { label: "Planned", color: "bg-status-planned" },
};

export function StatusBadge({ status }: { status: ProjectStatus }) {
  const meta = statusMeta[status];
  return (
    <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-secondary">
      <span className={`h-1.5 w-1.5 rounded-full ${meta.color}`} aria-hidden="true" />
      {meta.label}
    </span>
  );
}
