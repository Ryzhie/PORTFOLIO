"use client";

import { useCallback, useRef } from "react";
import { useBeat } from "./quiet";
import {
  KEY_ROWS,
  KEY_WELL,
  LAPTOP,
  LAPTOP_VIEW,
  SCREEN_BARS,
  SCREEN_GLASS,
  SCREEN_LINES,
  SCREEN_TROUGH,
  TRACKPAD,
} from "./laptopShape";

/**
 * Record 01's ThinkPad, with one model load cycling on the screen. The bar is
 * the only thing that moves: it fills, holds, and empties again.
 */
export function Laptop() {
  const svg = useRef<SVGSVGElement>(null);

  const load = useCallback(() => {
    const bars = [...(svg.current?.querySelectorAll<SVGElement>("[data-bar]") ?? [])];
    if (bars.length === 0) return undefined;

    const timers: ReturnType<typeof setTimeout>[] = [];
    const at = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms));

    /* The drawing rests with two cells already lit, so a still frame still
       says a load is running. The pass tops it up and lets it fall back. */
    const arriving = bars.slice(2);
    arriving.forEach((bar, i) => at(120 + i * 140, () => (bar.style.opacity = "1")));
    at(1900, () => arriving.forEach((bar) => (bar.style.opacity = "")));

    return () => timers.forEach(clearTimeout);
  }, []);

  useBeat(svg, load);

  return (
    <svg ref={svg} className="af" viewBox={LAPTOP_VIEW} aria-hidden="true">
      {LAPTOP.map((face, i) => (
        <path key={i} data-f={face.t} d={face.d} />
      ))}
      <path data-glass d={SCREEN_GLASS} />
      {SCREEN_LINES.map((d, i) => (
        <path key={i} data-rule d={d} />
      ))}
      <path data-trough d={SCREEN_TROUGH} />
      {SCREEN_BARS.map((d, i) => (
        <path key={i} data-bar d={d} style={i < 2 ? { opacity: 1 } : undefined} />
      ))}
      <path data-well d={KEY_WELL} />
      {KEY_ROWS.map((d, i) => (
        <path key={i} data-rule data-muted d={d} />
      ))}
      <path data-well d={TRACKPAD} />
    </svg>
  );
}
