import type { ProjectStatus } from "@/content/projects";

/**
 * Three marks in ink, drawn here rather than imported.
 *
 * The library version was an agent-task glyph: five states, a travelling
 * arc, a spring, a strike-through, and `role="status"` — so an evidence badge
 * announced itself as a live region. An evidence level is not an event. It is
 * a shape you read once.
 *
 *   completed    a drawn tick
 *   ongoing      an arc at the point the work has actually reached
 *   experimental an open ring: a direction, not a result
 */
export type MarkShape = "done" | "running" | "pending";

const RADIUS = 4.2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export interface StatusMarkProps {
  mark: MarkShape;
  /** How much of the ring is drawn, 0–1. Ignored by the other two shapes. */
  progress?: number;
  color?: string;
  size?: number;
  /** Read by assistive technology in place of the shape. */
  srLabel?: string;
}

export function StatusMark({
  mark,
  progress = 0,
  color = "currentColor",
  size = 12,
  srLabel,
}: StatusMarkProps) {
  return (
    <svg
      viewBox="0 0 12 12"
      width={size}
      height={size}
      fill="none"
      stroke={color}
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
      role={srLabel ? "img" : undefined}
      aria-label={srLabel}
      aria-hidden={srLabel ? undefined : true}
      focusable="false"
    >
      {mark === "done" && <path d="M2.2 6.6 4.9 9.2 9.8 3.2" />}
      {mark === "running" && (
        <>
          <circle cx="6" cy="6" r={RADIUS} opacity="0.25" />
          <circle
            cx="6"
            cy="6"
            r={RADIUS}
            transform="rotate(-90 6 6)"
            strokeDasharray={`${(CIRCUMFERENCE * Math.min(1, Math.max(0, progress))).toFixed(2)} ${CIRCUMFERENCE.toFixed(2)}`}
          />
        </>
      )}
      {mark === "pending" && (
        <circle cx="6" cy="6" r={RADIUS} strokeDasharray="3.1 1.9" opacity="0.75" />
      )}
    </svg>
  );
}

export function markFor(status: ProjectStatus): MarkShape {
  if (status === "completed") return "done";
  if (status === "ongoing") return "running";
  return "pending";
}
