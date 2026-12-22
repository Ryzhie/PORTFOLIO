"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { CSSProperties } from "react";
import { Noise } from "../shell/Noise";
import { useExperienceSettings } from "../ExperienceSettingsProvider";
import "./metal-wordmark.css";

/* The shader is the whole cost of this component and it has nothing to work on
   until the wordmark is measured, so it is a client-only dynamic import:
   nothing about the identity sits in the route's first payload, and a route
   that never renders a wordmark never fetches it. */
const MetallicPaint = dynamic(() => import("../bits/MetallicPaint"), { ssr: false });

const SAMPLE_SIZE = 320;

/* The outline's aspect ratio, from `public/type/ryzhe-metal.svg`
   (2867.5 x 660 font units; `scripts/metal-mark.py` regenerates both). */
const MARK_ASPECT = 2867.5 / 660;

/* The face's cap height (OS/2 sCapHeight, 660/1000 em): the height of the
   outline above the baseline, and therefore of the box the sheen fills. */
const CAP_HEIGHT = 0.66;

/* How far from the wordmark the light starts to move, in CSS pixels, and how
   slowly it travels while it is there. 0.22 is about a third of a band a
   second -- fast enough to read as light crossing something, slow enough that
   it never looks like an object turning. */
const REACH = 320;
const SWEEP_SPEED = 0.22;

type Box = { left: number; top: number; width: number; height: number };

/* Asked once, then released: a browser without WebGL2 gets the plain wordmark
   and never mounts a canvas at all. The probe context is dropped immediately
   so the page's context budget is unchanged. */
let webgl2: boolean | undefined;
const hasWebgl2 = () => {
  if (webgl2 !== undefined) return webgl2;
  try {
    const probe = document.createElement("canvas").getContext("webgl2");
    probe?.getExtension("WEBGL_lose_context")?.loseContext();
    webgl2 = Boolean(probe);
  } catch {
    webgl2 = false;
  }
  return webgl2;
};

/**
 * The wordmark with a moving sheen on it.
 *
 * The site's texture is grain, not gloss, so this is not a metal object: it is
 * the page's ink with a highlight travelling across it. The canvas draws the
 * metal and is composited with `screen` inside the wordmark's own stacking
 * context, so the dark half of the metal disappears into the ink and only the
 * lit half shows; the layer's opacity keeps even that at a whisper, and the
 * page's own grain sits on top of it.
 *
 * The real text stays underneath and is never hidden. It sizes the box, it is
 * what a screen reader reads and what a selection copies, and it is the whole
 * mark whenever the sheen is off -- no WebGL2, reduced motion, or a pointer
 * nowhere near the hero.
 */
export function MetalWordmark({
  children,
  className,
  imageSrc = "/type/ryzhe-metal.svg",
  weight = 500,
  family = "Bricolage Grotesque",
  ...paint
}: {
  children: string;
  className?: string;
  imageSrc?: string;
  weight?: number;
  family?: string;
  [key: string]: unknown;
}) {
  const { theme } = useExperienceSettings();
  const hostRef = useRef<HTMLSpanElement>(null);
  const typeRef = useRef<HTMLSpanElement>(null);
  const [box, setBox] = useState<Box | null>(null);
  const [ready, setReady] = useState(false);
  const [near, setNear] = useState(false);
  const [reduce, setReduce] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReduce(query.matches);
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    const type = typeRef.current;
    if (!host || !type) return undefined;
    let alive = true;

    const measure = () => {
      if (!alive) return;
      const style = getComputedStyle(type);
      const fontPx = Number.parseFloat(style.fontSize);
      if (!fontPx) return;
      const probe = document.createElement("canvas").getContext("2d");
      if (!probe) return;
      probe.font = `${weight} ${SAMPLE_SIZE}px "${family}", sans-serif`;
      /* Tracking belongs to the call site, not the font, and the display face
         is set at -0.035em. Canvas takes it in px of its own size, so the
         computed value is rescaled to the sample. */
      const tracking = Number.parseFloat(style.letterSpacing);
      if (Number.isFinite(tracking) && tracking !== 0) {
        try {
          probe.letterSpacing = `${tracking * (SAMPLE_SIZE / fontPx)}px`;
        } catch {
          /* not implemented: measure without it */
        }
      }
      const metrics = probe.measureText(children);
      const left = metrics.actualBoundingBoxLeft || 0;
      const right = metrics.actualBoundingBoxRight || metrics.width;
      const ratio = fontPx / SAMPLE_SIZE;

      /* The baseline, measured rather than derived: an inline-block with a
         hidden overflow has its bottom margin edge on the baseline, so this
         zero-sized probe reports where the type actually sits inside its line
         box without a guess at the engine's half-leading. */
      const ruler = document.createElement("span");
      ruler.style.cssText =
        "display:inline-block;width:0;height:0;overflow:hidden;vertical-align:baseline";
      type.appendChild(ruler);
      const baseline = ruler.getBoundingClientRect().bottom;
      ruler.remove();

      const rect = type.getBoundingClientRect();
      const hostRect = host.getBoundingClientRect();
      const inkLeft = rect.left - hostRect.left - left * ratio;
      const inkTop = baseline - hostRect.top - CAP_HEIGHT * fontPx;
      const inkWidth = (left + right) * ratio;

      const next = {
        left: inkLeft,
        top: inkTop,
        width: inkWidth,
        height: inkWidth / MARK_ASPECT,
      };
      setBox((prev) =>
        prev &&
        Math.abs(prev.left - next.left) < 0.5 &&
        Math.abs(prev.top - next.top) < 0.5 &&
        Math.abs(prev.width - next.width) < 0.5
          ? prev
          : next
      );
    };

    /* `document.fonts.ready` can resolve before this face has ever been
       required, and metrics taken against the fallback are a different shape.
       Asking for the face first is what makes the measurement the type's own. */
    const start = async () => {
      try {
        await document.fonts?.load(`${weight} ${SAMPLE_SIZE}px "${family}"`, children);
      } catch {
        /* no font loading support: measure anyway */
      }
      measure();
      setReady(true);
    };

    const fonts = document.fonts;
    start();
    const onFonts = () => measure();
    fonts?.addEventListener("loadingdone", onFonts);
    const observer = new ResizeObserver(measure);
    observer.observe(type);
    return () => {
      alive = false;
      observer.disconnect();
      fonts?.removeEventListener("loadingdone", onFonts);
    };
  }, [children, family, weight]);

  /* Proximity, not hover: the light has to start moving before the pointer is
     on the letters, and it has to stop when the pointer leaves. A plain
     listener with a distance test, so nothing polls and nothing runs at rest. */
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    let frame = 0;
    let inside = false;
    const test = (event: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      const dx = Math.max(rect.left - event.clientX, 0, event.clientX - rect.right);
      const dy = Math.max(rect.top - event.clientY, 0, event.clientY - rect.bottom);
      const next = Math.hypot(dx, dy) < REACH;
      if (next === inside) return;
      inside = next;
      setNear(next);
    };
    const onMove = (event: PointerEvent) => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        test(event);
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  const paintStyle: CSSProperties | undefined = box
    ? { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` }
    : undefined;

  const live = ready && !reduce && hasWebgl2();

  return (
    <span ref={hostRef} className="metal-word">
      <span ref={typeRef} className={className}>
        {children}
      </span>
      {live && paintStyle ? (
        <span
          className={`metal-word__paint${theme === "paper" ? " metal-word__paint--paper" : ""}`}
          style={paintStyle}
          aria-hidden="true"
        >
          <MetallicPaint
            imageSrc={imageSrc}
            scale={1}
            speed={near ? SWEEP_SPEED : 0}
            lightMode
            {...paint}
            {...(theme === "paper" ? { softness: 0.9, density: 0.7 } : {})}
          />
          <Noise fps={0} size={1} blendMode="overlay" contrast={0.85} opacity={0.22} />
        </span>
      ) : null}
    </span>
  );
}
