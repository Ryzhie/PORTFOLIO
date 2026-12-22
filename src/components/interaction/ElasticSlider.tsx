"use client";

import {
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import "./ElasticSlider.css";

/**
 * ElasticSlider — ReactBits (reactbits.dev/components/elastic-slider), rebuilt.
 *
 * The original pulls in an icon set and animates a spring pair with rAF for the
 * whole time the component is on screen, and its track is a pill. This one is
 * a stepped slider on the site's hairline language: a 1px rail, eleven ticks at
 * 10% intervals, a 3px thumb that stretches while it is being pushed and
 * settles when released. Nothing runs between interactions.
 *
 * Keyboard is a standard slider (arrows, page keys, home/end) plus the mute
 * gesture the header's old button had: Enter or Space takes the level to zero
 * and back to where it was.
 */
export function ElasticSlider({
  value,
  onChange,
  label,
  step = 10,
  icon,
  className,
}: {
  /** 0–100. Zero is muted. */
  value: number;
  onChange: (next: number) => void;
  label: string;
  step?: number;
  icon?: ReactNode;
  className?: string;
}) {
  const trackRef = useRef<HTMLSpanElement>(null);
  const restore = useRef(value > 0 ? value : 100);
  const origin = useRef<"left" | "right" | "center">("center");
  const lastX = useRef(0);
  const [dragging, setDragging] = useState(false);

  if (value > 0) restore.current = value;

  const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n / step) * step));

  const fromX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const box = el.getBoundingClientRect();
    if (box.width <= 0) return;
    const next = clamp(((clientX - box.left) / box.width) * 100);
    if (next !== value) onChange(next);
  };

  const down = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    event.currentTarget.focus();
    event.currentTarget.setPointerCapture(event.pointerId);
    lastX.current = event.clientX;
    setDragging(true);
    fromX(event.clientX);
  };

  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    const dx = event.clientX - lastX.current;
    if (Math.abs(dx) > 1) {
      origin.current = dx > 0 ? "right" : "left";
      lastX.current = event.clientX;
    }
    fromX(event.clientX);
  };

  const up = (event: PointerEvent<HTMLDivElement>) => {
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const key = (event: KeyboardEvent<HTMLDivElement>) => {
    const big = step * 2;
    let next: number | null = null;
    switch (event.key) {
      case "ArrowRight":
      case "ArrowUp":
        next = clamp(value + step);
        break;
      case "ArrowLeft":
      case "ArrowDown":
        next = clamp(value - step);
        break;
      case "PageUp":
        next = clamp(value + big);
        break;
      case "PageDown":
        next = clamp(value - big);
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = 100;
        break;
      case "Enter":
      case " ":
        next = value === 0 ? restore.current : 0;
        break;
      default:
        return;
    }
    event.preventDefault();
    if (next !== null && next !== value) onChange(next);
  };

  const muted = value === 0;

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      aria-valuetext={muted ? "Muted" : `${value} per cent`}
      className={className ? `es ${className}` : "es"}
      data-muted={muted ? "" : undefined}
      data-drag={dragging ? "" : undefined}
      style={
        {
          "--es-value": value,
          "--es-origin": origin.current,
        } as CSSProperties
      }
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onKeyDown={key}
    >
      {icon ? (
        <span className="es-icon hw-grille" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <span ref={trackRef} className="es-track hw-well" aria-hidden="true">
        <span className="es-rail" />
        <span className="es-ticks" />
        <span className="es-fill" />
        <span className="es-thumb" />
      </span>
    </div>
  );
}
