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
   outline above the baseline, and therefore of the box the chrome fills. */
const CAP_HEIGHT = 0.66;

type Box = { left: number; top: number; width: number; height: number };

/**
 * The wordmark in brushed chrome.
 *
 * `MetallicPaint` paints a shape from an image. The image is the wordmark's
 * own outlines, taken from the display face at the same tracking the type is
 * set in, so the chrome is the type rather than a rendering of it: no font
 * load to race, no letter-spacing the canvas does not know about.
 *
 * The real text stays underneath. It sizes the box, it is what a screen reader
 * reads and what a selection copies, and it is the whole mark when WebGL2 is
 * absent -- the canvas is transparent everywhere but the glyphs, so the two
 * never show as one another.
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

  const paintStyle: CSSProperties | undefined = box
    ? { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` }
    : undefined;

  return (
    <span ref={hostRef} className="metal-word">
      <span ref={typeRef} className={className}>
        {children}
      </span>
      {ready && paintStyle ? (
        <span className="metal-word__paint" style={paintStyle} aria-hidden="true">
          <MetallicPaint
            imageSrc={imageSrc}
            scale={1}
            lightMode={theme === "paper"}
            {...paint}
            {...(theme === "paper" ? { softness: 0.62, density: 1.7 } : {})}
          />
          <Noise fps={0} size={1} blendMode="overlay" contrast={0.9} opacity={0.3} />
        </span>
      ) : null}
    </span>
  );
}
