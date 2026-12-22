"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { Check, X } from "lucide-react";

export interface ToastProps {
  id: number;
  title: string;
  description?: string;
  duration: number;
  onClose: (id: number) => void;
}

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const FLICK = 0.11;
const DEAD_ZONE = 3;
const RESIST = 24;
const EXIT = 0.7;
const BURN = [{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }];

const rubberband = (over: number, dim: number) => (over * dim * 0.55) / (dim + 0.55 * Math.abs(over));

export function SwipeToast({ id, title, description, duration, onClose }: ToastProps) {
  const reduce = useReducedMotion();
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

  const y = useMotionValue(0);
  const fade = useMotionValue(1);
  const transform = useTransform(y, (v) => `translateY(${v}px)`);

  useEffect(() => {
    requestAnimationFrame(() => setMounted(true));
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
    y.stop();
    drag.current = { id: event.pointerId, startY: event.clientY, grab: null, moved: false, hist: [[performance.now(), 0]] };
    flags.current.interacting = true;
    syncFuse();
  };

  const onMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    if (d.grab === null) {
      if (Math.abs(event.clientY - d.startY) < DEAD_ZONE) return;
      d.grab = event.clientY - y.get();
      if (card.current) card.current.dataset.swiping = "";
    }
    const raw = event.clientY - d.grab;
    const next = raw >= 0 ? raw : rubberband(raw, RESIST);
    y.set(next);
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
    const dyv = y.get();
    if (event.type === "pointerup" && dyv > 0 && (v > FLICK || (dyv >= 40 && v >= 0))) {
      leaving.current = true;
      y.set(dyv + (card.current?.offsetHeight ?? 80));
      close("swipe");
      return;
    }
    if (d.moved) {
      animate(y, 0, reduce ? { duration: 0.2, ease: EASE_OUT } : { type: "spring", duration: 0.5, bounce: 0.2, velocity: v * 1000 });
    }
    syncFuse();
  };

  return (
    <div
      data-phase={phase}
      data-instant={instant ? "" : undefined}
      data-mounted={mounted ? "true" : "false"}
      className="group pointer-events-auto w-[min(320px,calc(100vw-32px))] [grid-template-rows:1fr] data-[phase=closing]:[grid-template-rows:0fr] grid transition-[grid-template-rows] duration-200"
    >
      <div className="min-h-0 overflow-hidden">
        <motion.div
          ref={card}
          role="status"
          aria-live="polite"
          aria-atomic="true"
          tabIndex={0}
          style={{ transform, opacity: fade }}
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
          className={[
            "group relative flex cursor-grab touch-none items-center gap-2.5 overflow-hidden border border-rule-strong bg-canvas p-3 select-none",
            "opacity-0 translate-y-2 transition-[opacity,translate] duration-300 ease-out",
            "group-data-[mounted=true]:opacity-100 group-data-[mounted=true]:translate-y-0",
            "group-data-[phase=closing]:opacity-0 group-data-[phase=closing]:translate-y-2",
            "focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent",
            "data-[swiping]:cursor-grabbing",
          ]
            .filter(Boolean)
            .join(" ")}
        >
          <span className="flex h-5 w-5 flex-none items-center justify-center border border-accent/40 text-accent" aria-hidden="true">
            <Check className="h-3 w-3" />
          </span>
          <span className="min-w-0 flex-auto">
            <span className="block text-[13px] leading-snug text-ink">{title}</span>
            {description && (
              <span className="mt-0.5 block text-[11px] text-ink-muted">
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
            className="pointer-events-none absolute bottom-0 left-0 h-px w-full origin-left bg-accent/60"
          />
        </motion.div>
      </div>
    </div>
  );
}
