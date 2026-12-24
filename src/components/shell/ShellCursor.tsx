"use client";

import { useEffect, useState } from "react";
import { useMedia } from "../interaction/prefs";
import { onFirstPress } from "@/lib/after-paint";
import { CURSOR_TARGETS } from "./cursor-targets";
import TargetCursor from "./TargetCursor";

/**
 * The one place TargetCursor is allowed to exist.
 *
 * The library component is used as shipped; four decisions live here:
 *
 * - It does not arm while the home hero is on screen. The dither field already
 *   answers the pointer — it resolves under it and bursts on click — and a
 *   second pointer affordance in the first viewport is one too many. The
 *   brackets arm once the field has scrolled past.
 * - Under `prefers-reduced-motion` the brackets still appear, still lock and
 *   still squeeze; only the travel goes. `spinDuration` becomes 0 so the
 *   reticle does not rotate, `hoverDuration` drops far enough that the lock
 *   arrives rather than springs (0.12s, not lower: the library's spring is
 *   integrated explicitly, and below ~0.1s a dropped frame makes it overshoot
 *   off-screen), and the parallax lean is off. A frame around the thing you are
 *   pointing at is feedback, not decoration.
 * - The reticle carries its own contrast instead of borrowing the page's. It
 *   used to blend with `difference` over one mid-tone colour: that cancels the
 *   pointer wherever the backdrop meets its tone — most of the 3D desk canvas —
 *   and sits under 3:1 on the paper theme. The dot is now a dark core with a
 *   light rim, and the brackets a light stroke with a dark halo, so the pointer
 *   is legible over the black canvas and a cream certificate scan alike.
 * - Labels are off: `data-cursor-label` is the decorative floating label this
 *   site bans.
 * - It locks on the site's whole cursor vocabulary (`cursor-targets.ts`), not
 *   on the two header elements the first pass opted in. Between the reticle
 *   hiding the system pointer and the selector naming two links, every other
 *   control on the site was a spinning bracket with no promise in it.
 */
export function ShellCursor() {
  const reduced = useMedia("(prefers-reduced-motion: reduce)");
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    const hero =
      window.location.pathname === "/"
        ? document.querySelector("main section")
        : null;
    if (!hero || typeof IntersectionObserver !== "function") {
      /* The reticle exists for the pointer, so it mounts when the pointer
         first moves rather than with the hydration commit. */
      return onFirstPress(() => setArmed(true));
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setArmed(!entry.isIntersecting);
      },
      { threshold: 0.2 }
    );
    observer.observe(hero);
    return () => observer.disconnect();
  }, []);

  if (!armed) return null;

  return (
    <TargetCursor
      targetSelector={CURSOR_TARGETS}
      cursorColor="color-mix(in oklab, var(--text-ink) 62%, var(--bg-canvas))"
      cursorColorOnTarget={undefined}
      spinDuration={reduced ? 0 : 3}
      hoverDuration={reduced ? 0.12 : 0.2}
      parallaxOn={false}
      hideDefaultCursor
      size={28}
      cornerSize={10}
      thickness={1.5}
      padding={6}
      matchRadius
      dotSize={6}
      blendMode="normal"
      showLabel={false}
      container={undefined}
    />
  );
}
