"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";

export interface DodgeFieldProps {
  children: ReactNode;
  /** Dodges before it relents. */
  patience?: number;
  reach?: number;
  radius?: number;
  fieldHeight?: number;
  className?: string;
}

const DEAD_ZONE = 6;
const INSET = 12;

/**
 * DodgeField (React Bits): the child keeps its distance while the pointer is
 * near, gives up after `patience` dodges, and can be caught. Tokens only, and
 * it stays perfectly still under reduced motion or on touch.
 */
export function DodgeField({
  children,
  patience = 3,
  reach = 64,
  radius = 110,
  fieldHeight = 200,
  className = "",
}: DodgeFieldProps) {
  const field = useRef<HTMLDivElement>(null);
  const mover = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [fine, setFine] = useState(false);
  const [dodges, setDodges] = useState(0);
  const [caught, setCaught] = useState(false);

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const transform = useTransform([x, y], ([mx, my]: number[]) => `translate(${mx}px, ${my}px)`);

  const gave = dodges >= patience;
  const still = gave || caught || !!reduce;
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const armed = useRef(true);
  const room = useRef({ x: 0, y: 0 });
  const frame = useRef(0);
  const live = useRef({ still, radius, reach, reduce });
  live.current = { still, radius, reach, reduce };

  useEffect(() => {
    const el = field.current;
    const box = mover.current;
    if (!el || !box) return undefined;
    const measure = () => {
      room.current = {
        x: Math.max(0, (el.clientWidth - box.offsetWidth) / 2 - INSET),
        y: Math.max(0, (el.clientHeight - box.offsetHeight) / 2 - INSET),
      };
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  const tick = useCallback(() => {
    frame.current = 0;
    const el = field.current;
    const p = pointer.current;
    const L = live.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = p ? p.x - (rect.left + rect.width / 2) : Infinity;
    const dy = p ? p.y - (rect.top + rect.height / 2) : Infinity;
    const d = Math.hypot(dx, dy);
    const inside = d <= L.radius;

    if (!L.still) {
      if (d < L.radius * 0.55 && armed.current) {
        armed.current = false;
        setDodges((n) => n + 1);
      } else if (d > L.radius) {
        armed.current = true;
      }
    }

    const power = inside && !L.still ? (1 - d / L.radius) ** 2 : 0;
    const bx = d > DEAD_ZONE ? dx / d : 1;
    const by = d > DEAD_ZONE ? dy / d : 0;
    const tx = Math.min(room.current.x, Math.max(-room.current.x, -bx * power * L.reach));
    const ty = Math.min(room.current.y, Math.max(-room.current.y, -by * power * L.reach));

    if (L.reduce) {
      x.jump(0);
      y.jump(0);
    } else {
      const cfg =
        power > 0
          ? ({ type: "spring", duration: 0.13, bounce: 0 } as const)
          : ({ type: "spring", duration: 0.62, bounce: 0.1 } as const);
      animate(x, tx, cfg);
      animate(y, ty, cfg);
    }
  }, [x, y]);

  useEffect(() => {
    const query = window.matchMedia("(hover: hover) and (pointer: fine)");
    const sync = () => setFine(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!fine || reduce) return undefined;
    const wake = () => {
      if (!frame.current) frame.current = requestAnimationFrame(tick);
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      pointer.current = { x: event.clientX, y: event.clientY };
      wake();
    };
    const onLeave = () => {
      pointer.current = null;
      wake();
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", wake, { passive: true, capture: true });
    document.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", wake, { capture: true });
      document.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
      cancelAnimationFrame(frame.current);
      frame.current = 0;
    };
  }, [fine, reduce, tick]);

  useEffect(() => {
    if (!frame.current) frame.current = requestAnimationFrame(tick);
  }, [still, tick]);

  return (
    <div
      ref={field}
      className={`relative grid w-full place-items-center ${className}`}
      style={{ minHeight: fieldHeight }}
    >
      <motion.div
        ref={mover}
        style={{ transform }}
        className="inline-grid will-change-transform"
        data-relented={gave ? "true" : "false"}
        data-caught={caught ? "true" : "false"}
        onClick={() => {
          if (!gave) return;
          setCaught(true);
        }}
      >
        {children}
      </motion.div>
    </div>
  );
}
