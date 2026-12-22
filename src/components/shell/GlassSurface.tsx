"use client";

import type { CSSProperties, ReactNode } from "react";

/**
 * GlassSurface — ReactBits (reactbits.dev/components/glass-surface), cut down to
 * the header's job.
 *
 * The original ships a 70 KB WebGL shader path, an SVG displacement generator,
 * a distance field solver and a DOM mirror that redraws the page into a canvas
 * so the glass can refract it. None of that survives a sticky bar over another
 * component's canvas: it would have to copy the whole page every frame.
 *
 * What is left is the same gesture in CSS. The page colour is mixed into the
 * glass at 88% so the bar stays legible over the dark dither hero in both
 * themes, a backdrop blur does the frost, and one SVG turbulence filter
 * displaces the page as it crosses the bottom edge — the one place a lens of
 * this thickness bends anything. Where `backdrop-filter` is unsupported the
 * surface is simply opaque, and where the browser will not take a filter
 * reference in `backdrop-filter` the rim is absent and the frost remains.
 */
export function GlassSurface({
  children,
  className,
  tint,
  blur = 14,
  refraction = true,
  settled = false,
  style,
}: {
  children: ReactNode;
  className?: string;
  /** Percentage of the page colour mixed into the glass. Defaults per theme. */
  tint?: number;
  /** Backdrop blur radius, px. */
  blur?: number;
  /** Draw the refracted rim. */
  refraction?: boolean;
  /** Compress the glass once the page has moved under it. */
  settled?: boolean;
  style?: CSSProperties;
}) {
  return (
    <div
      className={className ? `glass ${className}` : "glass"}
      data-settled={settled ? "" : undefined}
      style={
        {
          ...(tint === undefined ? null : { "--glass-tint": `${tint}%` }),
          "--glass-blur": `${blur}px`,
          ...style,
        } as CSSProperties
      }
    >
      {refraction ? (
        <svg className="glass-filter" aria-hidden="true" focusable="false">
          <filter
            id="ryzhe-glass-bend"
            x="-4%"
            y="-40%"
            width="108%"
            height="180%"
            colorInterpolationFilters="sRGB"
          >
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.006 0.05"
              numOctaves={1}
              seed={9}
              result="warp"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="warp"
              scale={18}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </svg>
      ) : null}
      {refraction ? <span className="glass-bend" aria-hidden="true" /> : null}
      <span className="glass-frost" aria-hidden="true" />
      <span className="glass-edge" aria-hidden="true" />
      <div className="glass-body">{children}</div>
    </div>
  );
}
