"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useSpring, useTransform, useVelocity } from "framer-motion";

export interface SquishSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  offLabel?: string;
  onLabel?: string;
  disabled?: boolean;
  width?: number;
  height?: number;
}

interface Grip {
  id: number;
  grab: number;
  moved: boolean;
  startX: number;
  onAtPress: boolean;
  slop: number;
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const FLOW = { stiffness: 320, damping: 40, mass: 0.6 };
const SWELL = { stiffness: 520, damping: 34, mass: 0.6 };
const MAX_STRETCH = 0.4;
const STRETCH_SPEED = 600;

/**
 * SquishSwitch (React Bits) rebuilt on the site's tokens: the thumb stretches
 * with drag speed and squashes against the end. Used for the dark/paper theme,
 * where the gesture is the point.
 */
export function SquishSwitch({
  checked,
  onChange,
  label,
  offLabel,
  onLabel,
  disabled = false,
  width = 34,
  height = 18,
}: SquishSwitchProps) {
  const reduce = useReducedMotion();
  const inset = Math.max(2, Math.round(height * 0.12));
  const thumb = height - inset * 2;
  const min = inset;
  const max = width - inset - thumb;
  const mid = (min + max) / 2;

  const [dragging, setDragging] = useState(false);
  const trackRef = useRef<HTMLSpanElement>(null);
  const grip = useRef<Grip | null>(null);
  const skipClick = useRef(false);
  const onRef = useRef(checked);
  onRef.current = checked;
  const id = useId();

  const x = useMotionValue(checked ? max : min);
  const flow = useSpring(useVelocity(x), FLOW);
  const swell = useSpring(1, SWELL);
  const stretchOf = (v: number) => 1 + Math.min(MAX_STRETCH, Math.abs(v) / STRETCH_SPEED);
  const scaleX = useTransform([flow, swell], ([v, h]: number[]) => (reduce ? 1 : stretchOf(v) * h));
  const scaleY = useTransform([flow, swell], ([v, h]: number[]) => (reduce ? 1 : h / stretchOf(v)));

  useEffect(() => {
    if (dragging) return undefined;
    const target = checked ? max : min;
    if (reduce) {
      x.jump(target);
      return undefined;
    }
    const controls = animate(x, target, { type: "spring", stiffness: 320, damping: 29, mass: 0.9, restDelta: 0.001 });
    return () => controls.stop();
  }, [checked, dragging, min, max, reduce, x]);

  const localX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    const scale = rect.width / (el.offsetWidth || rect.width) || 1;
    return (clientX - rect.left) / scale;
  };

  const down = (e: PointerEvent<HTMLButtonElement>) => {
    if (disabled || grip.current || e.button !== 0) return;
    grip.current = {
      id: e.pointerId,
      grab: localX(e.clientX) - x.get(),
      moved: false,
      startX: e.clientX,
      onAtPress: onRef.current,
      slop: e.pointerType === "touch" ? 8 : 4,
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // capture is a nicety; the tap still works
    }
    if (!reduce) swell.set(1.09);
    setDragging(true);
  };

  const move = (e: PointerEvent<HTMLButtonElement>) => {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    if (!g.moved && Math.abs(e.clientX - g.startX) > g.slop) g.moved = true;
    if (!g.moved) return;
    const next = clamp(localX(e.clientX) - g.grab, min, max);
    x.set(next);
    const nextOn = next > mid;
    if (nextOn !== onRef.current) {
      onRef.current = nextOn;
      onChange(nextOn);
    }
  };

  const up = (e: { pointerId: number; currentTarget: HTMLButtonElement }, cancelled: boolean) => {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    grip.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // already released
    }
    if (cancelled) {
      onRef.current = g.onAtPress;
      onChange(g.onAtPress);
    } else if (!g.moved) {
      onRef.current = !onRef.current;
      onChange(onRef.current);
    }
    skipClick.current = true;
    setTimeout(() => {
      skipClick.current = false;
    }, 0);
    swell.set(1);
    setDragging(false);
  };

  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      data-held={dragging ? "" : undefined}
      className="group/squish relative inline-flex touch-pan-y items-center p-0 select-none disabled:cursor-not-allowed disabled:opacity-40 after:absolute after:-inset-2 after:content-[''] [-webkit-tap-highlight-color:transparent]"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={(e) => up(e, false)}
      onPointerCancel={(e) => up(e, true)}
      onLostPointerCapture={(e) => up(e, true)}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse" && !disabled && !reduce) swell.set(1.035);
      }}
      onPointerLeave={() => swell.set(1)}
      onKeyDown={(e: KeyboardEvent<HTMLButtonElement>) => {
        if (e.key === "Escape" && grip.current) up({ pointerId: grip.current.id, currentTarget: e.currentTarget }, true);
      }}
      onClick={() => {
        if (skipClick.current) {
          skipClick.current = false;
          return;
        }
        if (disabled) return;
        onChange(!onRef.current);
      }}
    >
      <span
        ref={trackRef}
        aria-hidden="true"
        className="relative block border border-rule-strong transition-colors duration-300 group-data-[held]/squish:border-accent/60"
        style={{
          width,
          height,
          borderRadius: 2,
          background: checked ? "var(--color-signal-soft)" : "transparent",
        }}
      >
        <motion.span
          className="absolute left-0 block"
          style={{
            x,
            scaleX,
            scaleY,
            top: inset,
            width: thumb,
            height: thumb,
            borderRadius: 1,
            background: checked ? "var(--color-signal)" : "var(--text-secondary)",
            transition: "background-color 300ms ease",
          }}
        />
      </span>
    </button>
  );
}
