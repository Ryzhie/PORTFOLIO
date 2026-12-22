"use client";

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";

/** Once per page load, not once per route: the header mounts on every navigation. */
let swept = false;

/**
 * BorderGlow — ReactBits (reactbits.dev/components/border-glow), rebuilt as a
 * ring instead of a halo.
 *
 * The original builds a mesh of seven radial gradients, a conic mask, a
 * seven-layer box-shadow and a JS tween that writes state 60 times a second for
 * four and a half seconds. Two things are wrong here: the tween keeps painting
 * after it has finished its gesture, and a stack of drop shadows is elevation,
 * which this design does not own. What is left is one conic gradient masked to
 * the 1px edge, in the accent, animated once by CSS on mount and afterwards
 * aimed by the pointer. It never loops.
 */
export function BorderGlow({
  children,
  className,
  animated = true,
}: {
  children: ReactNode;
  className?: string;
  /** Sweep the ring once on mount. */
  animated?: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [sweeping, setSweeping] = useState(false);

  useEffect(() => {
    if (!animated || swept) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    swept = true;
    setSweeping(true);
  }, [animated]);

  const aim = (event: PointerEvent<HTMLSpanElement>) => {
    const el = ref.current;
    if (!el) return;
    const box = el.getBoundingClientRect();
    const dx = event.clientX - (box.left + box.width / 2);
    const dy = event.clientY - (box.top + box.height / 2);
    const angle = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    el.style.setProperty("--bgw-angle", `${angle.toFixed(1)}deg`);
    el.setAttribute("data-glow", "");
  };

  return (
    <span
      ref={ref}
      className={className ? `bgw ${className}` : "bgw"}
      data-sweep={sweeping ? "" : undefined}
      onPointerEnter={aim}
      onPointerMove={aim}
      onPointerLeave={() => ref.current?.removeAttribute("data-glow")}
      onAnimationEnd={() => setSweeping(false)}
    >
      <span className="bgw-ring" aria-hidden="true" />
      {children}
    </span>
  );
}
