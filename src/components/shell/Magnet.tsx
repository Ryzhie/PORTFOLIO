"use client";

import { useEffect, useRef, type ReactNode } from "react";

type MagnetSettings = {
  padding: number;
  strength: number;
  maxOffset: number;
};

type Entry = { el: HTMLElement; settings: () => MagnetSettings };

const entries = new Set<Entry>();
let listening = false;

const smoothstep = (from: number, to: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

const lean = (entry: Entry, x: number, y: number) => {
  const { padding, strength, maxOffset } = entry.settings();
  const box = entry.el.getBoundingClientRect();
  const dx = x - (box.left + box.width / 2);
  const dy = y - (box.top + box.height / 2);
  const outside = Math.hypot(
    Math.max(0, Math.abs(dx) - box.width / 2),
    Math.max(0, Math.abs(dy) - box.height / 2)
  );
  if (outside > padding) return "translate3d(0, 0, 0)";
  const pull = 1 - smoothstep(padding * 0.5, padding, outside);
  let ox = (dx / strength) * pull;
  let oy = (dy / strength) * pull;
  const length = Math.hypot(ox, oy);
  if (length > maxOffset) {
    ox *= maxOffset / length;
    oy *= maxOffset / length;
  }
  return `translate3d(${ox.toFixed(2)}px, ${oy.toFixed(2)}px, 0)`;
};

function attach() {
  if (listening) return;
  listening = true;
  const move = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    for (const entry of entries) entry.el.style.transform = lean(entry, event.clientX, event.clientY);
  };
  const reset = () => {
    for (const entry of entries) entry.el.style.transform = "translate3d(0, 0, 0)";
  };
  window.addEventListener("pointermove", move, { passive: true });
  window.addEventListener("blur", reset);
  document.documentElement.addEventListener("pointerleave", reset);
}

/**
 * Magnet — ReactBits (reactbits.dev/animations/magnet), reduced to one listener.
 *
 * The library keeps a global registry with exclusive arbitration between
 * magnets. Only buttons that sit alone use this, so the arbitration is dead
 * weight: the pull is a distance test, a capped offset and a transform. There is
 * no frame loop — the CSS transition on `.magnet` carries the settle.
 *
 * Primary buttons only: not nav links, not text links, and nothing at all on a
 * coarse pointer or under reduced motion.
 */
export function Magnet({
  children,
  className,
  padding = 60,
  strength = 3,
  maxOffset = 8,
  disabled = false,
}: {
  children: ReactNode;
  className?: string;
  /** How far outside the button the pull begins, px. */
  padding?: number;
  /** Larger is a weaker pull. */
  strength?: number;
  /** Hard cap on the displacement, px. */
  maxOffset?: number;
  disabled?: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const settings = useRef<MagnetSettings>({ padding, strength, maxOffset });
  settings.current = { padding, strength, maxOffset };

  useEffect(() => {
    const el = ref.current;
    if (!el || disabled) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const entry: Entry = { el, settings: () => settings.current };
    entries.add(entry);
    attach();
    return () => {
      entries.delete(entry);
      el.style.transform = "";
    };
  }, [disabled]);

  return (
    <span ref={ref} className={className ? `magnet ${className}` : "magnet"}>
      {children}
    </span>
  );
}
