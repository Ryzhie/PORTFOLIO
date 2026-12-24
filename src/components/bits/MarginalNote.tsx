import type { ReactNode } from "react";
import "./MarginalNote.css";

/**
 * MARGINALIA — the author's own marked-up copy.
 *
 * Three marks, a closed set of SVG paths: the underline (the sentence the
 * author stands behind), the bracket (which sentence a note is about) and the
 * ring (a number the author measured or counted). The note is a real
 * <p role="note"> placed after the paragraph it belongs to — never a tooltip,
 * never behind a hover, present at rest at every width.
 *
 * Motion (motion-pattern-library §11, patched 01:45):
 *   MN-1 — the bracket stem draws and the note text fades as one block when
 *          the note mounts (route arrival), pure CSS, no JS, no rAF. The
 *          resting drawn state lives in the base style and the keyframes run
 *          with fill-mode none — a finished forwards/both animation stays
 *          registered in document.getAnimations() and leaks the idle count.
 *   MN-2 — the ring closes its at-rest overshoot gap on intent (hover or
 *          focus-within on the host phrase): a transition, not an animation,
 *          so it ends by construction.
 * Reduced motion: animation none, transition none — everything drawn, present.
 */

/* Paths verbatim from the MARGINALIA board (council/design/marginalia/ and the
   pixel-reference): the underline is one open bowed stroke, the bracket one
   open path, the ring one open loop that overlaps its own start. */
const UNDERLINE = "M3 24 C 70 16, 130 29, 190 21 S 262 27, 297 20";
const BRACKET = "M8.4 2 L2.4 3.6 L2.9 30 L2.4 56.4 L8.4 58";
const RING =
  "M51 3 C 79 2.2 97.4 7.8 97.6 19.6 C 97.8 32.2 75 37 48 37.4 C 22 37.8 2.6 32.2 2.8 20.2 C 3 8.2 24 2.4 52.6 3.4";

type MarkKind = "underline" | "ring";

/** Wraps a phrase (underline) or a measured number (ring) in its mark. */
export function Annotated({
  mark = "underline",
  children,
}: {
  mark?: MarkKind;
  children: ReactNode;
}) {
  return (
    <span className={`annotated annotated--${mark}`}>
      {children}
      <svg
        className={`annot-mark annot-mark--${mark}`}
        viewBox={mark === "ring" ? "0 0 100 40" : "0 0 300 32"}
        preserveAspectRatio="none"
        aria-hidden="true"
        focusable="false"
      >
        <path d={mark === "ring" ? RING : UNDERLINE} pathLength={1} />
      </svg>
    </span>
  );
}

/** A paragraph and the marginal note that belongs to it. */
export function MarginalNote({
  note,
  children,
}: {
  note: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="annotated-block">
      {children}
      <p className="marginal-note text-small" role="note">
        <svg
          className="annot-bracket"
          viewBox="0 0 10 60"
          preserveAspectRatio="none"
          aria-hidden="true"
          focusable="false"
        >
          <path d={BRACKET} pathLength={1} />
        </svg>
        <span className="annot-text">{note}</span>
      </p>
    </div>
  );
}
