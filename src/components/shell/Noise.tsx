"use client";

import type { CSSProperties } from "react";

/**
 * Noise — ReactBits (reactbits.dev/backgrounds/noise), reduced to its still.
 *
 * The library paints a canvas tile once and then runs a rAF loop that
 * repositions it at `fps`, repainting the whole viewport 24 times a second for
 * a texture nobody reads as moving. Passed `fps: 0` that loop does not draw a
 * different frame, it just burns frames — so there is no loop here at all: one
 * tile, tiled by the compositor, adjusted through `filter` and `opacity`.
 *
 * Static under reduced motion by construction, because it is static always.
 */
export function Noise({
  opacity = 0.06,
  size = 1,
  contrast = 0.5,
  className,
  style,
}: {
  /** 0–1. The grain is texture, not a layer. */
  opacity?: number;
  /** Multiplier on the 180px tile. */
  size?: number;
  /** feTurbulence sits at mid-grey; under 1 flattens it toward the page. */
  contrast?: number;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      aria-hidden="true"
      className={className ? `noise ${className}` : "noise"}
      style={
        {
          "--noise-opacity": opacity,
          "--noise-size": size,
          "--noise-contrast": contrast,
          ...style,
        } as CSSProperties
      }
    />
  );
}
