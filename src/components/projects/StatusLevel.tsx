"use client";

import { StatusMark } from "./StatusMark";
import WarmTooltip from "./reactbits/WarmTooltip";
import type { ProjectStatus } from "@/content/projects";
import type { MarkShape } from "./StatusMark";

/**
 * Work status → StatusMark glyph + mono label. The glyph encodes the status
 * itself: a drawn tick for resolved work, a partial arc for ongoing work, an
 * open ring for not-yet or stopped. Motion is a one-time entrance on mount,
 * then static, so no row is ever animating on its own.
 */
const levelMeta: Record<ProjectStatus, { mark: MarkShape; progress?: number; color: string; explanation: string }> = {
  planned: {
    mark: "pending",
    color: "var(--text-muted)",
    explanation: "Not started yet. Nothing on the bench to photograph.",
  },
  ongoing: {
    mark: "running",
    progress: 0.55,
    color: "var(--page-hue)",
    explanation:
      "Open and unfinished. The record grows as the work does — nothing here is final yet.",
  },
  resolved: {
    mark: "done",
    color: "var(--accent-data)",
    explanation:
      "The work reached its end. The record keeps what was built and what it produced.",
  },
  archived: {
    mark: "pending",
    color: "var(--text-secondary)",
    explanation:
      "The work stopped. What exists stays on the record; nothing more is promised.",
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
            srLabel={`Work status: ${status}`}
          />
        </span>
        <span style={{ color: meta.color }}>{status}</span>
      </span>
    </WarmTooltip>
  );
}
