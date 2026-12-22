import Link from "next/link";
import DitherPortrait from "@/components/bits/DitherPortrait";
import { DecryptedText } from "@/components/bits/DecryptedText";
import { metadataFor, siteConfig } from "@/content/site";
import VariableProximity from "@/components/home/VariableProximity";
import { StickerPeel } from "@/components/home/StickerPeel";
import { LayeredWord } from "@/components/LayeredWord";
import { ghostMark } from "@/content/mark";
import { Findings } from "@/components/home/Findings";
import { Measured } from "@/components/home/Measured";
import { Contents } from "@/components/home/Contents";
import { Contact } from "@/components/home/Contact";

export const metadata = metadataFor("/");

// Rishi's own file is already halftone on near-black, so it is the plate as it
// stands. Swap these three paths to /portrait/recolour-* for the violet-to-cyan
// treatment; both sets live in public/, and the contrast below is the only
// thing that needs re-tuning for a smoother source.
const PORTRAIT = {
  src: "/portrait/halftone-1600.webp",
  poster: "/portrait/halftone-800.webp",
  srcSet: "/portrait/halftone-800.webp 800w, /portrait/halftone-1600.webp 1600w",
  // This file's tone is in its alpha: every visible pixel is the accent
  // colour, so the dither has to read coverage, not luminance.
  tone: "alpha" as const,
};

/* The brush. `revealRadius` is the aperture's radius in CSS pixels and
   `softness` is the fraction of it spent dissolving back into the screen, so
   the sharp core is radius x (1 - softness). The first pass here was 190 / 0.6:
   a 114px ramp on a 228px opening, which is a soft blob that smears the face.
   Measured against the plate, eyes and brows only read once the ramp is under
   half the radius. */
const PORTRAIT_FIELD = {
  revealRadius: 128,
  softness: 0.1,
  linger: 0.2,
  pixelSize: 2,
  pattern: "floyd" as const,
  contrast: 2,
  brightness: -0.33,
  rim: 0.12,
  revealSrc: "/portrait/recolour-800.webp",
};

/* Measured, not assumed: this source is a dot screen whose bytes are mostly
   its alpha, so AVIF comes out *larger* than the tuned WebP (188 KB against
   193 KB at 800, 693 KB against 497 KB at 1600) and re-encoding WebP at any
   quality lands on the same 194 KB. The hero's weight was not the encoding,
   it was the second request — the plate used to load this same file again
   through `new Image()`. */

export default function HomePage() {
  return (
    <div>
      {/* The plate inverts with the theme instead of forcing the section dark:
          the portrait is dithered into the field and the brush resolves it back
          into the drawing. Its still copy is server-rendered underneath, so the
          hero is never an empty box before the canvas, or without it. */}
      <section className="relative isolate overflow-hidden border-b border-rule">
        <div className="hero-plate -z-10">
          <DitherPortrait
            src={PORTRAIT.src}
            poster={PORTRAIT.poster}
            posterSrcSet={PORTRAIT.srcSet}
            tone={PORTRAIT.tone}
            posterPriority
            alt="Illustrated portrait of Rishi Patel, shaded in halftone with a rim light traced along the silhouette."
            {...PORTRAIT_FIELD}
            className="h-full w-full"
          />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 hero-shade"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-32 hero-foot"
        />

        <div className="absolute left-4 top-4 z-10 md:left-8 md:top-8">
          <StickerPeel />
        </div>

        <div className="mx-auto flex min-h-svh max-w-page flex-col justify-center px-4 pb-32 pt-32 md:px-8">
          {/* The ghost is twice the wordmark's line height and sits along the Z's
              diagonal, so the heading carries the space its ink needs instead of
              the mark being cut short: 1em keeps the copy below clear at every
              clamp size (measured, not guessed). */}
          <h1 className="display text-mega text-ink" style={{ marginBottom: "1em" }}>
            <LayeredWord opacity={ghostMark.opacity.hero} weight="drawn">
              RYZHE
            </LayeredWord>
          </h1>

          <p className="mt-4 max-w-measure text-body">
            <VariableProximity
              label={siteConfig.tagline}
              radius={110}
              falloff="gaussian"
              smoothing={0.24}
              thickness={0.6}
              fromColor="var(--text-secondary)"
              toColor="var(--text-ink)"
            />
          </p>

          <p className="mt-4 max-w-measure text-body text-ink-secondary">
            <span className="text-ink">Rishi Patel</span> — Year 12 in Harrow,
            London. I study maths and physics, wire things that probably
            shouldn’t work, and write down what I find.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
            <Link
              href="/projects"
              className="border-b border-ink pb-1 text-small text-ink transition-colors hover:border-accent hover:text-accent"
            >
              Field notes
            </Link>
            <Link
              href="/profile"
              className="border-b border-rule pb-1 text-small text-ink-secondary transition-colors hover:border-ink hover:text-ink"
            >
              The record
            </Link>
            <a
              href={`mailto:${siteConfig.links[0].value}`}
              className="border-b border-rule pb-1 text-small text-ink-secondary transition-colors hover:border-ink hover:text-ink"
            >
              Write to me
            </a>
          </div>

          <p className="mt-8 text-caption text-ink-muted">
            <DecryptedText text="The field resolves under the cursor." />
          </p>
        </div>
      </section>

      <Findings />
      <Measured />
      <Contents />
      <Contact />
    </div>
  );
}
