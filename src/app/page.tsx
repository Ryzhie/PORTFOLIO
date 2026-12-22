import Link from "next/link";
import DitherVeil from "@/components/bits/DitherVeil";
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
  src: "/portrait/plate-1600.webp",
  poster: "/portrait/plate-640.webp",
  srcSet:
    "/portrait/plate-480.webp 480w, /portrait/plate-640.webp 640w, /portrait/plate-800.webp 800w, /portrait/plate-1200.webp 1200w, /portrait/plate-1600.webp 1600w",
};

/* The plate is served pre-composited onto the page ground, which is what it is
   painted over anyway, and that is the whole difference on the largest-contentful
   paint: the same dot screen with its alpha channel baked out is 63 KB at the
   width a phone picks instead of 174 KB, because the silhouette's coverage was
   most of the file. Alpha compositing is linear, so a flattened source at the
   same opacity renders the identical pixels.

   Measured, not assumed: AVIF loses on this source (188 KB against 193 KB at
   800 with alpha retained), and re-encoding WebP at another quality lands
   within 60 bytes. The wins were the duplicate request and the alpha channel,
   not the codec. */

export default function HomePage() {
  return (
    <div>
      {/* The field is drawn from the live tokens, so the plate inverts with the
          theme instead of forcing the section dark. The portrait is the plate:
          the face is dithered into the field and resolves under the cursor. Its
          static copy is an <img> underneath, so the hero is never an empty box
          before the canvas, or without it. */}
      <section className="relative isolate overflow-hidden border-b border-rule">
        <div className="absolute inset-0 -z-10">
          <DitherVeil
            src={PORTRAIT.src}
            poster={PORTRAIT.poster}
            posterSrcSet={PORTRAIT.srcSet}
            posterPriority
            alt="Illustrated portrait of Rishi Patel, shaded in halftone with a rim light traced along the silhouette."
            pixelSize={2}
            contrast={3.6}
            brightness={0.55}
            blur={0.7}
            revealRadius={190}
            softness={0.6}
            linger={0.75}
            rim={0.06}
            clickBurst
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
