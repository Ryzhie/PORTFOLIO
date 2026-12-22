"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Check, X } from "lucide-react";
import "./SwipeToast.css";

export interface ToastProps {
  id: number;
  title: string;
  description?: string;
  duration: number;
  onClose: (id: number) => void;
}

/* A spring back to rest, as the oscillator the framer-motion build asked for:
   `duration 0.5, bounce 0.2` at unit mass is ω ≈ 12.6 rad/s, so k ≈ 158 and
   c = 2ω(1 − bounce) ≈ 20. Integrated per frame and stopped at rest. */
const SPRING = { stiffness: 158, damping: 20, mass: 1 };
const REST = 0.4;
const FLICK = 0.11;
const DEAD_ZONE = 3;
const RESIST = 24;
const EXIT = 0.7;
const BURN = [{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }];

const rubberband = (over: number, dim: number) => (over * dim * 0.55) / (dim + 0.55 * Math.abs(over));

export function SwipeToast({ id, title, description, duration, onClose }: ToastProps) {
  const reduce = useRef(false);
  const [phase, setPhase] = useState<"open" | "closing">("open");
  const [instant, setInstant] = useState(false);
  const [mounted, setMounted] = useState(false);
  const card = useRef<HTMLDivElement>(null);
  const fuse = useRef<HTMLElement>(null);
  const anim = useRef<Animation | null>(null);
  const drag = useRef<{ id: number; startY: number; grab: number | null; moved: boolean; hist: [number, number][] } | null>(null);
  const flags = useRef({ hover: false, interacting: false, focus: false, hidden: false });
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const leaving = useRef(false);

  /* The card's y position lives in a ref, not in React state: it is written
     straight to the element so a drag never re-renders the toast. */
  const dy = useRef({ value: 0, velocity: 0 });
  const frame = useRef(0);

  const paint = () => {
    if (card.current) card.current.style.transform = `translateY(${dy.current.value}px)`;
  };

  const glide = () => {
    if (frame.current) return;
    if (reduce.current) {
      dy.current = { value: 0, velocity: 0 };
      paint();
      return;
    }
    let last = performance.now();
    const loop = (now: number) => {
      frame.current = 0;
      const dt = Math.min(0.032, Math.max(0.001, (now - last) / 1000));
      last = now;
      const s = dy.current;
      s.velocity += ((-SPRING.stiffness * s.value - SPRING.damping * s.velocity) / SPRING.mass) * dt;
      s.value += s.velocity * dt;
      if (Math.abs(s.value) < REST && Math.abs(s.velocity) < REST * 10) {
        dy.current = { value: 0, velocity: 0 };
        paint();
        return;
      }
      paint();
      frame.current = requestAnimationFrame(loop);
    };
    frame.current = requestAnimationFrame(loop);
  };

  useEffect(() => {
    reduce.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(frame.current);
  }, []);

  const syncFuse = () => {
    const a = anim.current;
    if (!a) return;
    const f = flags.current;
    if (f.hover || f.interacting || f.focus || f.hidden) a.pause();
    else if (a.playState === "paused") a.play();
  };

  const close = (why: "timeout" | "swipe" | "escape" | "button") => {
    if (leaving.current) return;
    if (drag.current && why !== "swipe") return;
    leaving.current = true;
    anim.current?.pause();
    const now = why === "escape";
    setInstant(now);
    setPhase("closing");
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => onClose(id), now ? 0 : EXIT * 380 + 60);
  };

  useEffect(() => {
    if (phase !== "open" || !fuse.current) return undefined;
    const a = fuse.current.animate(BURN, { duration, easing: "linear", fill: "forwards" });
    a.onfinish = () => close("timeout");
    anim.current = a;
    syncFuse();
    return () => {
      a.onfinish = null;
      a.pause();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, duration]);

  useEffect(() => {
    const onVisibility = () => {
      flags.current.hidden = document.hidden;
      syncFuse();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      clearTimeout(closeTimer.current);
      anim.current?.cancel();
    };
  }, []);

  useLayoutEffect(() => {
    if (!card.current) return;
    card.current.style.transition = instant ? "none" : "";
  }, [instant]);

  const onDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || drag.current || leaving.current) return;
    if ((event.target as HTMLElement).closest("button")) return;
    try {
      card.current?.setPointerCapture(event.pointerId);
    } catch {
      // pointer capture is a nicety; the drag still works without it
    }
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    drag.current = { id: event.pointerId, startY: event.clientY, grab: null, moved: false, hist: [[performance.now(), 0]] };
    flags.current.interacting = true;
    syncFuse();
  };

  const onMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    if (d.grab === null) {
      if (Math.abs(event.clientY - d.startY) < DEAD_ZONE) return;
      d.grab = event.clientY - dy.current.value;
      if (card.current) card.current.dataset.swiping = "";
    }
    const raw = event.clientY - d.grab;
    const next = raw >= 0 ? raw : rubberband(raw, RESIST);
    dy.current = { value: next, velocity: 0 };
    paint();
    d.moved = true;
    d.hist.push([performance.now(), next]);
    if (d.hist.length > 4) d.hist.shift();
  };

  const onUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    drag.current = null;
    if (card.current) delete card.current.dataset.swiping;
    try {
      card.current?.releasePointerCapture(event.pointerId);
    } catch {
      // already released
    }
    flags.current.interacting = false;
    const [t0, y0] = d.hist[0];
    const [t1, y1] = d.hist[d.hist.length - 1];
    const v = performance.now() - t1 > 100 ? 0 : (y1 - y0) / Math.max(1, t1 - t0);
    const dyv = dy.current.value;
    if (event.type === "pointerup" && dyv > 0 && (v > FLICK || (dyv >= 40 && v >= 0))) {
      dy.current = { value: dyv + (card.current?.offsetHeight ?? 80), velocity: 0 };
      paint();
      close("swipe");
      return;
    }
    if (d.moved) {
      // The flick's own velocity seeds the return, so a hard throw overshoots.
      dy.current.velocity = reduce.current ? 0 : v * 1000;
      glide();
    }
    syncFuse();
  };

  return (
    <div
      data-phase={phase}
      data-instant={instant ? "" : undefined}
      data-mounted={mounted ? "true" : "false"}
      className="st-shell group pointer-events-auto"
    >
      <div className="min-h-0 overflow-hidden">
        <div
          ref={card}
          role="status"
          aria-live="polite"
          aria-atomic="true"
          tabIndex={0}
          translate="no"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onLostPointerCapture={onUp}
          onPointerEnter={(e) => {
            if (e.pointerType !== "mouse") return;
            flags.current.hover = true;
            syncFuse();
          }}
          onPointerLeave={(e) => {
            if (e.pointerType !== "mouse") return;
            flags.current.hover = false;
            syncFuse();
          }}
          onFocus={() => {
            flags.current.focus = true;
            syncFuse();
          }}
          onBlur={(e) => {
            if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
            flags.current.focus = false;
            syncFuse();
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.stopPropagation();
              close("escape");
            }
          }}
          data-cursor="grab"
          className="st-card group relative flex cursor-grab touch-none items-center gap-2 overflow-hidden border border-rule-strong bg-canvas p-2 select-none focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <span className="flex h-5 w-5 flex-none items-center justify-center border border-accent text-accent" aria-hidden="true">
            <Check className="h-3 w-3" />
          </span>
          <span className="min-w-0 flex-auto">
            <span className="block text-small text-ink">{title}</span>
            {description && (
              <span className="mt-1 block text-caption text-ink-muted">
                {description}
              </span>
            )}
          </span>
          <button
            type="button"
            onClick={() => close("button")}
            aria-label="Dismiss"
            className="-mr-1 flex h-6 w-6 flex-none items-center justify-center text-ink-muted transition-colors hover:text-ink"
          >
            <X className="h-3 w-3" />
          </button>
          <i
            ref={fuse}
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-0 h-px w-full origin-left bg-accent"
          />
        </div>
      </div>
    </div>
  );
}
