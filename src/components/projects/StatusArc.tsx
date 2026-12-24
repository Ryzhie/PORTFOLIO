import type { ProjectStatus } from "@/content/projects";

/**
 * Work status as a drawn mark and its word — never a gauge. The arc is set at
 * the fraction the record claims; its track is drawn in --text-muted so the
 * reading-bearing ring clears the 3:1 non-text floor on both grounds (the
 * shipped 25%-alpha track measured 1.40:1 — the ticks correction).
 */
const RADIUS = 4.2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const ARC = 0.55;

export function StatusArc({ status }: { status: ProjectStatus }) {
  return (
    <span className="status font-mono text-caption">
      <svg viewBox="0 0 12 12" fill="none" aria-hidden="true" focusable="false">
        {status === "resolved" && (
          <path
            d="M2.2 6.6 4.9 9.2 9.8 3.2"
            stroke="var(--page-hue)"
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {status === "ongoing" && (
          <>
            <circle cx="6" cy="6" r={RADIUS} stroke="var(--text-muted)" strokeWidth={1.5} />
            <circle
              cx="6"
              cy="6"
              r={RADIUS}
              transform="rotate(-90 6 6)"
              stroke="var(--page-hue)"
              strokeWidth={1.5}
              strokeLinecap="round"
              strokeDasharray={`${(CIRCUMFERENCE * ARC).toFixed(2)} ${CIRCUMFERENCE.toFixed(2)}`}
            />
          </>
        )}
        {status === "planned" && (
          <circle
            cx="6"
            cy="6"
            r={RADIUS}
            stroke="var(--text-muted)"
            strokeWidth={1.5}
            strokeDasharray="3.1 1.9"
          />
        )}
        {status === "archived" && (
          <circle
            cx="6"
            cy="6"
            r={RADIUS}
            stroke="var(--text-secondary)"
            strokeWidth={1.5}
            strokeDasharray="3.1 1.9"
          />
        )}
      </svg>
      <span className="status-word">{status}</span>
    </span>
  );
}
