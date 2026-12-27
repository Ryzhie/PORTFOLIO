import { layoutWordmark, type WordmarkLayout } from "@/content/wordmark";

/**
 * The wordmark, drawn. One SVG of balls on the face's own grid: the hero's A4
 * bulb surface at `r 0.46` (each bulb carries its fixed brightness seed, the
 * same ±10% the shipped tile had), or the ink reading at `r 0.52` where the
 * balls touch and the mass is solid. Server-rendered: the served HTML is the
 * finished drawing, zero rAF. The hero ships the intrinsic grid at every
 * width — decimating to the coarse grid (`coarse`) halves the bulb count and
 * broke the letterforms at the phone's cap height, so the read is kept by
 * scaling the same drawing, which is what A4 §5's density rule was for.
 */
export function WordmarkFace({
  text,
  coarse = false,
  mode = "bulbs",
  className,
}: {
  text: string;
  /** Halve the density: every second cell on both axes. Unused by the hero. */
  coarse?: boolean;
  /** bulbs = the A4 treatment; ink = the solid reading of the same face. */
  mode?: "bulbs" | "ink";
  className?: string;
}) {
  const layout: WordmarkLayout = layoutWordmark(text);
  const on = layout.cells.filter(([x, y]) => !coarse || (x % 2 === 0 && y % 2 === 0));
  const r = mode === "ink" ? 0.52 : 0.46;
  return (
    <svg
      viewBox={`0 0 ${layout.width} 16`}
      className={className}
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      {on.map(([x, y]) => (
        <circle
          key={`${x}-${y}`}
          cx={x + 0.5}
          cy={y + 0.5}
          r={r}
          fillOpacity={mode === "bulbs" ? bulbVariance(x, y) : 1}
        />
      ))}
    </svg>
  );
}

/** Fixed per-bulb brightness seed, 0.90–1.00, deterministic per cell (A4 §2). */
function bulbVariance(x: number, y: number): number {
  const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return 0.9 + (h - Math.floor(h)) * 0.1;
}
