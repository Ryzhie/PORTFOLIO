"use client";

import { useEffect, useRef } from "react";
import "./profile-card.css";

/**
 * The portrait as a foil card. The scan sits in a 4:5 frame and shifts a few
 * pixels against the pointer; the foil is the palette's two lit colours over it
 * at low strength, never enough to eat the portrait.
 *
 * Pointer-fine only, and nothing here listens to scroll: reduced motion and
 * coarse pointers get the still card at its resting angle.
 */
export function ProfileCard({
  src,
  srcSet,
  alt,
}: {
  src: string;
  srcSet?: string;
  alt: string;
}) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const fine = window.matchMedia("(pointer: fine)");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!fine.matches || still.matches) return;

    const move = (event: PointerEvent) => {
      const box = host.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width - 0.5;
      const y = (event.clientY - box.top) / box.height - 0.5;
      host.style.setProperty("--px", x.toFixed(3));
      host.style.setProperty("--py", y.toFixed(3));
      host.dataset.live = "true";
    };
    const leave = () => {
      delete host.dataset.live;
      host.style.removeProperty("--px");
      host.style.removeProperty("--py");
    };

    host.addEventListener("pointermove", move, { passive: true });
    host.addEventListener("pointerleave", leave, { passive: true });
    return () => {
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <div ref={hostRef} className="foil">
      <img
        className="foil-image"
        src={src}
        srcSet={srcSet}
        sizes="(min-width: 1024px) 380px, (min-width: 640px) 46vw, 88vw"
        alt={alt}
        width={1600}
        height={1551}
        decoding="async"
      />
      <span className="foil-holo" aria-hidden="true" />
      <span className="foil-ridge" aria-hidden="true" />
    </div>
  );
}
