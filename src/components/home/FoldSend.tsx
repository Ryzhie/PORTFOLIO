"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties, MouseEvent } from "react";
import "./FoldSend.css";

/* The React Bits FoldSend choreography — fold, takeoff, trail, landing check,
   retry — rebuilt on Web Animations and one short rAF fold, no motion/react.
   A `mailto:` hand-off is a link, not a send: the anchor stays a real anchor
   so it copies and middle-clicks before hydration, and nothing on it claims
   the message was sent. */

const FOLDS: [string, string, string][] = [
  [
    "M4 12 Q2 11 4 10.4 L26 3.8 Q29 3 28 6 L21 28 Q20.4 30 19.3 28 L14 18 Q13.8 17.5 13.2 17.2 Z",
    "M4 11 Q2 10 4 10 L28 9 Q30 9 28 11 L9 23 Q7 24 8 22 L12 16 Q12.5 15 11 14.5 Z",
    "M4 9 Q2 7 5 7.4 L29 11 Q31 11.4 29 13 L9 27 Q7 28 8 26 L11 16 Q11.2 15.4 10.5 15 Z",
  ],
  ["M14 18 L27.5 4.5", "M12 15 L28 10", "M11 15.5 L29 12"],
  ["M14 18 L14 18 L14 18", "M12 15 L9 22 L15 18", "M11 15.5 L16 22 L17 14.5"],
];

type Stage = "ready" | "fold" | "wait" | "fly" | "done" | "error";

export interface FoldSendProps {
  /** A real `mailto:` — the link's native action, kept on the anchor. */
  href: string;
  /** Plain-text address shown after the hand-off, for when nothing opened. */
  fallback: string;
  /** Optional hand-off hook; a rejected promise drives the retry state. */
  onSend?: () => void | Promise<unknown>;
  onSuccess?: () => void;
  onError?: (reason: unknown) => void;
  label?: string;
  pendingLabel?: string;
  successLabel?: string;
  retryLabel?: string;
  background?: string;
  color?: string;
  successColor?: string;
  errorColor?: string;
  width?: number;
  height?: number;
  radius?: number;
  foldDuration?: number;
  flightDuration?: number;
  resetDelay?: number;
  disabled?: boolean;
  className?: string;
  /** Fill the parent's width instead of a fixed box. The fold travel is
   *  estimated from `width` (or a default) because the box is fluid. */
  stretch?: boolean;
  /** Hand the anchor its native `download` attribute instead of navigating. */
  download?: string | boolean;
  /** What the status line says after a hand-off that is a download. */
  successStatus?: string;
  failureStatus?: string;
  /** Keep the status line for assistive tech but out of the layout. */
  srOnlyStatus?: boolean;
}

const NUM = /-?\d*\.?\d+/g;
const numbers = (path: string) => (path.match(NUM) ?? []).map(Number);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function morphPath(from: string, to: string, t: number) {
  const a = numbers(from);
  const b = numbers(to);
  let i = 0;
  return from.replace(NUM, () => {
    const v = lerp(a[i] ?? 0, b[i] ?? a[i] ?? 0, t);
    i += 1;
    return String(Math.round(v * 1000) / 1000);
  });
}

function bezier(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sampleX = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sampleY = (t: number) => ((ay * t + by) * t + cy) * t;
  return (x: number) => {
    let t = x;
    for (let i = 0; i < 8; i += 1) {
      const err = sampleX(t) - x;
      if (Math.abs(err) < 1e-5) break;
      const d = (3 * ax * t + 2 * bx) * t + cx;
      if (Math.abs(d) < 1e-5) break;
      t -= err / d;
    }
    return sampleY(Math.min(1, Math.max(0, t)));
  };
}

const easeFold = bezier(0.77, 0, 0.175, 1);

function sample(values: number[], t: number, ease: (x: number) => number) {
  const n = values.length - 1;
  const scaled = Math.min(1, Math.max(0, t)) * n;
  const i = Math.min(n - 1, Math.floor(scaled));
  return lerp(values[i], values[i + 1], ease(Math.min(1, scaled - i)));
}

function useReducedMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduce(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return reduce;
}

export function FoldSend({
  href,
  fallback,
  onSend,
  onSuccess,
  onError,
  label = "Write to me",
  pendingLabel = "Opening",
  successLabel = "Handed off",
  retryLabel = "Try again",
  background = "var(--bg-surface)",
  color = "var(--text-ink)",
  successColor = "var(--page-hue)",
  errorColor = "var(--text-ink)",
  width = 168,
  height = 48,
  radius = 10,
  foldDuration = 480,
  flightDuration = 570,
  resetDelay = 1700,
  disabled = false,
  className = "",
  stretch = false,
  download,
  successStatus,
  failureStatus,
  srOnlyStatus = false,
}: FoldSendProps) {
  const reduce = useReducedMotion();
  const [stage, setStage] = useState<Stage>("ready");
  const lock = useRef(false);
  const version = useRef(0);
  const timers = useRef<number[]>([]);
  const pathsRef = useRef<(SVGPathElement | null)[]>([]);
  const planeRef = useRef<HTMLSpanElement | null>(null);
  const trailRef = useRef<SVGSVGElement | null>(null);

  useEffect(
    () => () => {
      version.current += 1;
      timers.current.forEach((id) => window.clearTimeout(id));
      timers.current = [];
    },
    []
  );

  const pending = stage === "fold" || stage === "wait" || stage === "fly";
  const done = stage === "done";
  const failed = stage === "error";
  const flying = stage === "fly";
  const foldMs = reduce ? 0 : Math.max(0, foldDuration);
  const flightMs = reduce ? 0 : Math.max(0, flightDuration);
  const weight = reduce ? 0 : Math.min(foldMs / 1000, 0.32);
  const glyph = Math.round(height * 0.46);
  const widthBudget = typeof width === "number" ? width : 360;
  const travel = Math.min(widthBudget * 0.78, height * 2.35);
  const text = done ? successLabel : failed ? retryLabel : label;

  const start = () => {
    if (disabled || lock.current) return;
    lock.current = true;
    const token = ++version.current;
    const active = () => token === version.current;
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];

    const later = (ms: number, fn: () => void) => {
      const id = window.setTimeout(() => {
        if (active()) fn();
      }, Math.max(0, ms));
      timers.current.push(id);
    };

    let folded = false;
    let result: "pending" | "sent" | "failed" = "pending";
    let reason: unknown;

    const finish = () => {
      setStage("done");
      onSuccess?.();
      later(resetDelay, () => {
        setStage("ready");
        lock.current = false;
      });
    };

    const settle = () => {
      if (!active() || !folded) return;
      if (result === "pending") {
        setStage("wait");
        return;
      }
      if (result === "failed") {
        lock.current = false;
        setStage("error");
        onError?.(reason);
        return;
      }
      if (!flightMs) {
        finish();
        return;
      }
      setStage("fly");
      later(flightMs, finish);
    };

    setStage("fold");
    later(foldMs, () => {
      folded = true;
      settle();
    });

    Promise.resolve()
      .then(() => (active() ? onSend?.() : undefined))
      .then(
        () => {
          result = "sent";
          settle();
        },
        (err) => {
          reason = err;
          result = "failed";
          settle();
        }
      );
  };

  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (disabled || lock.current) {
      event.preventDefault();
      return;
    }
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    start();
  };

  /* Fold: one rAF for the 480ms path morph and the paper's 3D crease.
     Everything after it (flight, trail) runs on the compositor. */
  useEffect(() => {
    if (stage !== "fold" || reduce) return;
    const started = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, foldMs ? (now - started) / foldMs : 1);
      const half = t < 0.5 ? t / 0.5 : (t - 0.5) / 0.5;
      const eased = easeFold(half);
      FOLDS.forEach(([from, mid, to], i) => {
        const el = pathsRef.current[i];
        if (!el) return;
        const d = t < 0.5 ? morphPath(from, mid, eased) : morphPath(mid, to, eased);
        el.setAttribute("d", d);
      });
      const plane = planeRef.current;
      if (plane) {
        const scale = sample([1, 0.86, 1], t, easeFold);
        const rotate = sample([0, -16, 0], t, easeFold);
        const rotateX = sample([0, 58, -10, 0], t, easeFold);
        const rotateY = sample([0, 20, 0], t, easeFold);
        plane.style.transform = `rotate(${rotate}deg) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(${scale})`;
      }
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [stage, reduce, foldMs]);

  /* Flight + trail on the Web Animations API. */
  useEffect(() => {
    if (stage !== "fly" || reduce) return;
    const animations: Animation[] = [];
    const plane = planeRef.current;
    if (plane) {
      animations.push(
        plane.animate(
          [
            { transform: "translate(0px, 0px) rotate(0deg) rotateX(0deg) scale(1)", opacity: 1, offset: 0 },
            { transform: "translate(-6px, 2px) rotate(6deg) rotateX(23deg) scale(0.94)", opacity: 1, offset: 0.18 },
            {
              transform: `translate(${travel * 0.15}px, ${-height * 0.1}px) rotate(-6deg) rotateX(4deg) scale(1.1)`,
              opacity: 1,
              offset: 0.46,
            },
            {
              transform: `translate(${travel * 0.57}px, ${-height * 0.76}px) rotate(-23deg) rotateX(-24deg) scale(0.94)`,
              opacity: 0.92,
              offset: 0.74,
            },
            {
              transform: `translate(${travel}px, ${-height * 2.2}px) rotate(-43deg) rotateX(-55deg) scale(0.55)`,
              opacity: 0,
              offset: 1,
            },
          ].map((frame) => ({ ...frame, easing: "ease-in" })),
          { duration: flightMs, fill: "forwards" }
        )
      );
    }
    trailRef.current?.querySelectorAll("path").forEach((path) => {
      animations.push(
        path.animate(
          [
            { strokeDasharray: "0 1", strokeDashoffset: "0", opacity: 0, offset: 0 },
            { strokeDasharray: "0.16 1", strokeDashoffset: "0", opacity: 0.5, offset: 0.4 },
            { strokeDasharray: "0.28 1", strokeDashoffset: "-0.24", opacity: 0.36, offset: 0.7 },
            { strokeDasharray: "0 1", strokeDashoffset: "-0.98", opacity: 0, offset: 1 },
          ].map((frame) => ({ ...frame, easing: "ease-in" })),
          { duration: flightMs, fill: "forwards" }
        )
      );
    });
    return () => animations.forEach((animation) => animation.cancel());
  }, [stage, reduce, flightMs, travel, height]);

  const pendingSurface = pending;
  const doneWidth = Math.min(widthBudget, height + 37 + successLabel.length * height * 0.145);
  const surfaceWidth = pendingSurface
    ? height + 12
    : done
      ? stretch
        ? `min(100%, ${doneWidth}px)`
        : doneWidth
      : stretch
        ? "100%"
        : width;
  const surfaceRadius = pendingSurface ? Math.min(height / 2, radius + 4) : Math.min(height / 2, radius);
  const labelMax = Math.max(0, width - glyph - 24);
  const status = done
    ? successStatus ?? `Handed to your mail client. If nothing opened, write to ${fallback}.`
    : failed
      ? failureStatus ?? `Could not open your mail client. Write to ${fallback}.`
      : pending
        ? `Opening your mail client. If nothing opens, write to ${fallback}.`
        : "";

  const buttonStyle = {
    color,
    width: stretch ? "100%" : width,
    height,
    fontSize: "var(--text-small)",
    "--fs-bg": background,
    "--fs-dur": `${weight}s`,
    "--fs-label-max": `${labelMax}px`,
  } as CSSProperties;

  return (
    <div
      className={`fold-send-wrap${stretch ? " fold-send--stretch" : ""}${className ? ` ${className}` : ""}`}
      data-stage={stage}
    >
      <a
        href={href}
        download={download}
        className="fold-send"
        data-state={stage}
        aria-disabled={disabled || pending || done}
        aria-busy={pending}
        aria-label={failed ? `Send failed. ${retryLabel}` : undefined}
        onClick={onClick}
        style={buttonStyle}
      >
        <span
          aria-hidden="true"
          className="fold-send__surface"
          style={{
            width: surfaceWidth,
            borderRadius: surfaceRadius,
            transitionDuration: `${weight}s`,
          }}
        />
        <span className="fold-send__row" aria-hidden="true">
          <span className="fold-send__tile" style={{ width: glyph, height: glyph }}>
            {failed || done ? (
              <svg
                key="status"
                className="fold-send__paper fold-send__status"
                data-status={failed ? "error" : "done"}
                viewBox="0 0 32 32"
                fill="none"
                stroke={failed ? errorColor : successColor}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2.6"
              >
                {failed ? (
                  <path d="M5 11 A12 12 0 1 1 5 21 M5 4 V12 H13" />
                ) : (
                  <path className="fold-send__check" pathLength={1} d="M5.5 16 L12.5 23 L26.5 9" />
                )}
              </svg>
            ) : (
              <>
                {flying && !reduce ? (
                  <svg
                    ref={trailRef}
                    aria-hidden="true"
                    className="fold-send__trail"
                    viewBox="0 0 32 32"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                  >
                    <path pathLength={1} d="M-6 17 Q55 14 148 -114" strokeWidth="2" />
                    <path pathLength={1} d="M2 23 Q45 22 103 -42" strokeWidth="1.5" />
                  </svg>
                ) : null}
                <span key="plane" ref={planeRef} className="fold-send__plane">
                  <svg
                    className="fold-send__paper"
                    viewBox="0 0 32 32"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.15"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    {FOLDS.map(([from, mid, end], i) => (
                      <path
                        key={i}
                        ref={(el) => {
                          pathsRef.current[i] = el;
                        }}
                        d={pending ? end : from}
                        fill="currentColor"
                        fillOpacity={i === 2 ? 0.29 : 0}
                        strokeWidth={i === 2 ? 1.45 : 2.15}
                        opacity={i === 2 ? (pending ? 0.85 : 0) : 1}
                      />
                    ))}
                  </svg>
                </span>
              </>
            )}
          </span>
          <span className="fold-send__label">
            <span key={done || failed ? text : label} className="fold-send__text">
              {text}
            </span>
          </span>
        </span>
        <span className="fold-send__sr">
          {pending ? pendingLabel : done ? successLabel : failed ? "Send failed" : ""}
        </span>
      </a>
      <p
        className={`${srOnlyStatus ? "fold-send__fallback--sr " : ""}fold-send__fallback text-caption`}
        role="status"
      >
        {status}
      </p>
    </div>
  );
}

export default FoldSend;
