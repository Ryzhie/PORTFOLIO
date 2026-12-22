"use client";

import { useEffect, useRef, useState } from "react";
import { markStrokes, markViewBox, markWeights } from "@/content/mark";

const SESSION_KEY = "ryzhe:boot";

/**
 * The boot. Three parts, all of them CSS: the site's own mark draws itself in
 * ink, one hairline of the identity accent opens along the centre line, and the
 * canvas field parts along it to show the page that painted underneath.
 *
 * CSS does the whole sequence, so it starts on the first paint, before
 * hydration, and finishes without a script. This component only does what CSS
 * cannot: spend the session, cut the sequence short on the visitor's first
 * press, and take the empty node out of the tree so the page rests on nothing.
 */
export function BootSequence() {
  const field = useRef<HTMLDivElement | null>(null);
  const [spent, setSpent] = useState(false);

  useEffect(() => {
    const node = field.current;
    if (!node) return;

    try {
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      /* A blocked session store only costs a second boot, never the first. */
    }

    const done = () => setSpent(true);
    const ended = (event: AnimationEvent) => {
      if (event.target === node) done();
    };

    node.addEventListener("animationend", ended);
    // Hydration can land after the sequence has already finished; in that case
    // the event has been and gone, so take the node out now rather than
    // waiting for the fallback timer.
    if (node.getAnimations().every((animation) => animation.playState === "finished")) done();
    // A press is a request for the page, not for the opening. Neither listener
    // is passive-blocking: the press reaches whatever it was aimed at.
    window.addEventListener("pointerdown", done, { once: true, passive: true });
    window.addEventListener("keydown", done, { once: true });
    // The last frame may never arrive — a stylesheet that failed to load, an
    // engine that skips the animation. The field still has to come off. The
    // fallback sits past the 2000ms sequence so it never cuts a beat short.
    const timer = window.setTimeout(done, 2600);

    return () => {
      node.removeEventListener("animationend", ended);
      window.removeEventListener("pointerdown", done);
      window.removeEventListener("keydown", done);
      window.clearTimeout(timer);
    };
  }, []);

  if (spent) return null;

  return (
    <div className="boot" aria-hidden="true" ref={field}>
      <div className="boot__field boot__field--top" />
      <div className="boot__field boot__field--bottom" />
      <div className="boot__line" />
      <svg
        className="boot__mark"
        viewBox={markViewBox}
        fill="none"
        stroke="currentColor"
        strokeWidth={markWeights.medium}
        strokeLinecap="round"
        strokeLinejoin="round"
        focusable="false"
      >
        {markStrokes.map((d, i) => (
          /* `pathLength` normalises every stroke to 1, so one dash keyframe
             draws all three without measuring anything at runtime. */
          <path key={i} d={d} pathLength={1} />
        ))}
      </svg>
    </div>
  );
}
