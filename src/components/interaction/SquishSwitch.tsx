"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { cue } from "./sound";
import "./SquishSwitch.css";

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
  flipped?: boolean;
  moved: boolean;
  startX: number;
  onAtPress: boolean;
  slop: number;
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const MAX_STRETCH = 0.4;
const STRETCH_SPEED = 600;

/* The two springs, as damped harmonic oscillators rather than a library:
   acceleration = (−k · displacement − c · velocity) / m, integrated per frame.
   `stiffness`, `damping` and `mass` keep the values the framer-motion build
   used, so the gesture is the same one. */
const GLIDE = { stiffness: 320, damping: 29, mass: 0.9 };
const SWELL_SPRING = { stiffness: 520, damping: 34, mass: 0.6 };
const REST = 0.01;

type Spring = { value: number; velocity: number };

const integrate = (spring: Spring, target: number, k: number, c: number, m: number, dt: number) => {
  const force = -k * (spring.value - target) - c * spring.velocity;
  spring.velocity += (force / m) * dt;
  spring.value += spring.velocity * dt;
};

const atRest = (spring: Spring, target: number) =>
  Math.abs(spring.value - target) < REST && Math.abs(spring.velocity) < REST;

/**
 * SquishSwitch (React Bits) rebuilt on the site's tokens: the thumb stretches
 * with drag speed and squashes against the end. Used for the dark/paper theme,
 * where the gesture is the point.
 *
 * No animation library: the thumb is one transform written from a rAF loop
 * that stops the frame it reaches rest, and does not run at all under reduced
 * motion or when nothing has moved.
 */
export function SquishSwitch({
  checked,
  onChange,
  label,
  disabled = false,
  width = 34,
  height = 18,
}: SquishSwitchProps) {
  const inset = Math.max(2, Math.round(height * 0.12));
  const thumb = height - inset * 2;
  const min = inset;
  const max = width - inset - thumb;
  const mid = (min + max) / 2;

  const [dragging, setDragging] = useState(false);
  const trackRef = useRef<HTMLSpanElement>(null);
  const thumbRef = useRef<HTMLSpanElement>(null);
  const grip = useRef<Grip | null>(null);
  const skipClick = useRef(false);
  const onRef = useRef(checked);
  onRef.current = checked;
  const id = useId();

  /* First paint position, so a visitor whose theme is paper does not see the
     thumb snap across a moment after hydration. */
  const initial = checked ? max : min;
  const pos = useRef<Spring>({ value: initial, velocity: 0 });
  const swell = useRef<Spring>({ value: 1, velocity: 0 });
  const swellTarget = useRef(1);
  const frame = useRef(0);
  const reduce = useRef(false);

  const paint = () => {
    const el = thumbRef.current;
    if (!el) return;
    const stretch = reduce.current
      ? 1
      : 1 + Math.min(MAX_STRETCH, Math.abs(pos.current.velocity) / STRETCH_SPEED);
    const s = reduce.current ? 1 : swell.current.value;
    el.style.transform = `translateX(${pos.current.value}px) scale(${stretch * s}, ${s / stretch})`;
  };

  const wake = () => {
    if (frame.current) return;
    let last = performance.now();
    const loop = (now: number) => {
      frame.current = 0;
      const dt = Math.min(0.032, Math.max(0.001, (now - last) / 1000));
      last = now;
      if (!grip.current) {
        integrate(pos.current, onRef.current ? max : min, GLIDE.stiffness, GLIDE.damping, GLIDE.mass, dt);
        if (atRest(pos.current, onRef.current ? max : min)) {
          pos.current.value = onRef.current ? max : min;
          pos.current.velocity = 0;
        }
      }
      integrate(swell.current, swellTarget.current, SWELL_SPRING.stiffness, SWELL_SPRING.damping, SWELL_SPRING.mass, dt);
      const settled =
        !grip.current &&
        atRest(pos.current, onRef.current ? max : min) &&
        atRest(swell.current, swellTarget.current);
      paint();
      if (!settled) frame.current = requestAnimationFrame(loop);
    };
    frame.current = requestAnimationFrame(loop);
  };

  useEffect(() => {
    reduce.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    paint();
    return () => cancelAnimationFrame(frame.current);
  }, []);

  // An external change (a keyboard shortcut, another control) glides the thumb.
  useEffect(() => {
    if (reduce.current || grip.current) {
      pos.current.value = checked ? max : min;
      pos.current.velocity = 0;
      paint();
      return;
    }
    wake();
  }, [checked, max, min]);

  const localX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    const scale = rect.width / (el.offsetWidth || rect.width) || 1;
    return (clientX - rect.left) / scale;
  };

  const down = (e: PointerEvent<HTMLButtonElement>) => {
    if (disabled || grip.current || e.button !== 0) return;
    /* A new press clears the swallow flag: it only ever lives between a
       pointerup and the click that follows it. */
    skipClick.current = false;
    grip.current = {
      id: e.pointerId,
      grab: localX(e.clientX) - pos.current.value,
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
    swellTarget.current = 1.09;
    wake();
    setDragging(true);
  };

  const move = (e: PointerEvent<HTMLButtonElement>) => {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    // `moved` starts the drag as soon as the finger slides past the slop, but a
    // TAP is not that: a thumb rolls a few pixels on every press, and using the
    // drag slop to cancel the toggle meant a phone could not flip a switch at
    // all without a telekinetic finger. The tap test is its own, wider, travel
    // budget, checked at release.
    if (!g.moved && Math.abs(e.clientX - g.startX) > g.slop) g.moved = true;
    if (!g.moved) return;
    const next = clamp(localX(e.clientX) - g.grab, min, max);
    // The stretch reads the thumb's own speed, so a fast drag smears it out.
    const delta = next - pos.current.value;
    pos.current.value = next;
    pos.current.velocity = delta * 60;
    paint();
    const nextOn = next > mid;
    if (nextOn !== onRef.current) {
      onRef.current = nextOn;
      g.flipped = true;
      onChange(nextOn);
      /* The detent: a switch sounds as its state crosses, not when the hand
         first touches it — the switch is data-silent, so the generic press
         cue stands down and this cue is the whole answer. */
      cue(nextOn ? "toggle-on" : "toggle-off");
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
      const flipped = g.flipped === true;
      onRef.current = g.onAtPress;
      onChange(g.onAtPress);
      /* A drag that crossed the detent and was then taken back says so: the
         state it sprang back to is the state that sounds. */
      if (flipped) cue(g.onAtPress ? "toggle-on" : "toggle-off");
    } else if (!g.flipped) {
      // A press that ends within the tap budget is a tap, whether or not the
      // finger slid far enough to start a drag; a drag that already crossed the
      // detent is its own decision and must not double-toggle.
      onRef.current = !onRef.current;
      onChange(onRef.current);
      cue(onRef.current ? "toggle-on" : "toggle-off");
    }
    /* The pointerup is not the gesture's last event: the browser still owes a
       click, and the flag below is what keeps that click from toggling the
       switch a second time. The flag dies at the click itself (onClick) or at
       the next press (down) — never on a timer, which races the click and can
       swallow nothing or everything. */
    skipClick.current = true;
    swellTarget.current = 1;
    setDragging(false);
    if (reduce.current) {
      pos.current.value = onRef.current ? max : min;
      pos.current.velocity = 0;
      paint();
    } else {
      wake();
    }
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
      className="sq-root relative inline-flex touch-pan-y items-center p-0 select-none disabled:cursor-not-allowed disabled:opacity-40"
      data-tap="switch"
      data-silent=""
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={(e) => up(e, false)}
      onPointerCancel={(e) => up(e, true)}
      onLostPointerCapture={(e) => up(e, true)}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse" && !disabled && !reduce.current) {
          swellTarget.current = 1.035;
          wake();
        }
      }}
      onPointerLeave={() => {
        swellTarget.current = 1;
        wake();
      }}
      onKeyDown={(e: KeyboardEvent<HTMLButtonElement>) => {
        if (e.key === "Escape" && grip.current) up({ pointerId: grip.current.id, currentTarget: e.currentTarget }, true);
      }}
      onClick={() => {
        if (skipClick.current) {
          skipClick.current = false;
          return;
        }
        if (disabled) return;
        /* Keyboard activation arrives here with no pointer behind it: the
           switch answers its own new state, as it does at the detent. */
        const next = !onRef.current;
        onChange(next);
        cue(next ? "toggle-on" : "toggle-off");
      }}
    >
      <span ref={trackRef} aria-hidden="true" className="sq-track hw-well relative block" style={{ width, height }}>
        <span
          ref={thumbRef}
          aria-hidden="true"
          className="sq-thumb hw-dial absolute left-0 block"
          style={
            {
              top: inset,
              width: thumb,
              height: thumb,
              "--sq-x": `${initial}px`,
            } as CSSProperties
          }
        />
      </span>
    </button>
  );
}
