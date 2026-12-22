"use client";

import { useEffect, useRef, useState } from "react";

/**
 * GradualBlur — ReactBits (reactbits.dev/animations/gradual-blur), cut to one
 * edge and three layers.
 *
 * The library stacks up to sixteen masked backdrop-filter layers and measures
 * the scroller on every scroll event. Here the last layer is the page colour
 * itself, so the edge is a dissolve rather than a stack of blurs, and the
 * `autoHide` decision is an IntersectionObserver on the footer: the fade is in
 * place while there is page left below the fold, and it is gone before the
 * footer's own links enter its band, so it never sits over anything you can
 * click.
 */
export function GradualBlur({
  height = 64,
  zIndex = 40,
}: {
  /** Band height in px. 64 is one of the six spacing steps. */
  height?: number;
  zIndex?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [off, setOff] = useState(false);

  useEffect(() => {
    const band = ref.current;
    if (!band) return;
    const foot = document.querySelector("footer");
    if (!foot || typeof IntersectionObserver !== "function") return;

    // Intersecting means the footer has crossed the line 64px above the bottom
    // of the viewport: there is nothing left for the fade to dissolve.
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setOff(entry.isIntersecting);
      },
      { rootMargin: `0px 0px -${height}px 0px`, threshold: 0 }
    );
    observer.observe(foot);
    return () => observer.disconnect();
  }, [height]);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="gb"
      data-off={off ? "" : undefined}
      style={{ height, zIndex }}
    >
      <span className="gb-layer" data-depth="1" />
      <span className="gb-layer" data-depth="2" />
      <span className="gb-layer" data-depth="3" />
    </div>
  );
}
