"use client";

import StatusMark from "./reactbits/StatusMark";
import WarmTooltip from "./reactbits/WarmTooltip";
import type { ProjectStatus } from "@/content/projects";

/**
 * Evidence level → StatusMark glyph + mono label.
 * The glyph encodes the level itself: a drawn check for completed,
 * a partial arc for ongoing, an open ring for exploratory or not-yet.
 * Motion is a one-time entrance on mount, then static, so no row is
 * ever animating on its own.
 */
const levelMeta: Record<ProjectStatus, { mark: "done" | "running" | "pending"; progress?: number; color: string; doneColor?: string; explanation: string }> = {
  completed: {
    mark: "done",
    color: "var(--color-status-completed)",
    doneColor: "var(--color-status-completed)",
    explanation:
      "Finished and observed. The entry is closed and its account is on the record.",
  },
  ongoing: {
    mark: "running",
    progress: 0.55,
    color: "var(--color-status-ongoing)",
    explanation:
      "In daily use. The record grows as the work does — nothing here is final yet.",
  },
  experimental: {
    mark: "pending",
    color: "var(--color-status-experimental)",
    explanation:
      "A direction under test. Treated as a sketch on the bench, not a result.",
  },
  planned: {
    mark: "pending",
    color: "var(--color-status-planned)",
    explanation: "Not started yet. Nothing on the bench to photograph.",
  },
};

export function StatusLevel({ status, size = 13 }: { status: ProjectStatus; size?: number }) {
  const meta = levelMeta[status];
  return (
    <WarmTooltip
      content={meta.explanation}
      side="top"
      size="sm"
      radius={3}
      surfaceColor="var(--bg-elevated)"
      inkColor="var(--text-ink)"
      arrow={false}
    >
      <span className="inline-flex cursor-help items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em]">
        <StatusMark
          status={meta.mark}
          progress={meta.progress}
          size={size}
          color={meta.color}
          doneColor={meta.doneColor}
          strike={false}
          strokeWidth={2.4}
          srLabel={`Evidence level: ${status}`}
        />
        <span style={{ color: meta.color }}>{status}</span>
      </span>
    </WarmTooltip>
  );
}
