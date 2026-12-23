"use client";

import { StatusMark } from "./StatusMark";
import WarmTooltip from "./reactbits/WarmTooltip";
import type { ProjectStatus } from "@/content/projects";
import type { MarkShape } from "./StatusMark";

/**
 * Evidence level → StatusMark glyph + mono label.
 * The glyph encodes the level itself: a drawn check for completed,
 * a partial arc for ongoing, an open ring for exploratory or not-yet.
 * Motion is a one-time entrance on mount, then static, so no row is
 * ever animating on its own.
 */
const levelMeta: Record<ProjectStatus, { mark: MarkShape; progress?: number; color: string; explanation: string }> = {
  completed: {
    mark: "done",
    color: "var(--accent-data)",
    explanation:
      "Finished and observed. The entry is closed and its account is on the record.",
  },
  ongoing: {
    mark: "running",
    progress: 0.55,
    color: "var(--page-hue)",
    explanation:
      "Open and unfinished. The record grows as the work does — nothing here is final yet.",
  },
  experimental: {
    mark: "pending",
    color: "var(--text-secondary)",
    explanation:
      "A direction under test. Treated as a sketch on the bench, not a result.",
  },
  planned: {
    mark: "pending",
    color: "var(--text-muted)",
    explanation: "Not started yet. Nothing on the bench to photograph.",
  },
};

export function StatusLevel({
  status,
  size = 13,
  align = "start",
}: {
  status: ProjectStatus;
  size?: number;
  align?: "start" | "end";
}) {
  const meta = levelMeta[status];
  return (
    <WarmTooltip content={meta.explanation} side="top" align={align}>
      <span className="inline-flex cursor-help items-center gap-2 font-mono text-caption uppercase tracking-wide">
        <span className="hw-lamp hw-key">
          <StatusMark
            mark={meta.mark}
            progress={meta.progress}
            size={size}
            color={meta.color}
            srLabel={`Evidence level: ${status}`}
          />
        </span>
        <span style={{ color: meta.color }}>{status}</span>
      </span>
    </WarmTooltip>
  );
}
