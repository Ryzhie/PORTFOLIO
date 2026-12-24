import type { Metadata } from "next";
import { MotionBoard } from "./MotionDemos";
import { slot } from "@/content/skeleton";
import "../moodboard.css";

export const metadata: Metadata = {
  title: "Moodboard — motion",
  description: "Every motion primitive in a controlled loop.",
  robots: { index: false, follow: false },
};

/**
 * The motion board — each primitive of the site's motion, looping in a
 * controlled tile.
 *
 * Rail draw, reveal, stagger, hover, press, transition, the needle's settle,
 * the boot's line, and the marginalia's two draws. The values are the token
 * file's; the classes are the components' own; the loop is the board's one
 * licence, and it stops under reduced motion or at the board's head.
 */
export default function MotionBoardPage() {
  return (
    <div className="mx-auto max-w-page px-4 py-16 md:px-8">
      <header>
        <p className="font-mono text-caption text-ink-muted">
          SKELETON: moodboard 03 — the motion board
        </p>
        <h1 className="display mt-4 text-display page-ink">Motion</h1>
        <p className="mt-4 max-w-measure text-body text-ink-secondary">
          {slot("motion lede — what this board decides")}. Every tile is the
          site&rsquo;s own motion at the token values: the confidence-without-
          showmanship character, one object alive at a time, idle at zero
          everywhere except this board.
        </p>
      </header>

      <div className="mt-16">
        <MotionBoard />
      </div>
    </div>
  );
}
