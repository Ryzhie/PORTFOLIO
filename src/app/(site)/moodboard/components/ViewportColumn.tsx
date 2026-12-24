"use client";

import { useEffect, useRef, useState } from "react";

/**
 * One live viewport column of the component board.
 *
 * The iframe is the viewport: its element width is the target width, so the
 * page inside answers its own media queries at 390, 768, 1440 or 1920 exactly
 * as it would on that device. The wrapper measures the column it was given,
 * scales the iframe to fit, and the iframe scrolls inside — the whole strip
 * is reachable without leaving the board.
 */

const STAGE_HEIGHT = 1600;

export function ViewportColumn({
  width,
  src,
  label,
  note,
}: {
  width: number;
  src: string;
  label: string;
  note: string;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return undefined;
    const read = () => setScale(Math.min(1, frame.clientWidth / width));
    read();
    const observer = new ResizeObserver(read);
    observer.observe(frame);
    return () => observer.disconnect();
  }, [width]);

  return (
    <figure className="min-w-0">
      <div className="flex items-baseline justify-between gap-4">
        <figcaption className="font-mono text-caption text-ink">{label}</figcaption>
        <span className="font-mono text-caption text-ink-muted">{note}</span>
      </div>
      <div
        ref={frameRef}
        className="bd-viewport mt-2"
        style={{ height: Math.round(STAGE_HEIGHT * scale) }}
      >
        <iframe
          src={src}
          title={label}
          loading="lazy"
          style={{
            width,
            height: STAGE_HEIGHT,
            transform: `scale(${scale.toFixed(4)})`,
          }}
        />
      </div>
    </figure>
  );
}
