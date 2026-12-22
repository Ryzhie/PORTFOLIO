import type { CSSProperties } from "react";
import DitherVeil from "@/components/bits/DitherVeil";
import { DecryptedText } from "@/components/bits/DecryptedText";
import { metadataFor } from "@/content/site";
import { homeModule } from "@/content/home";
import VariableProximity from "@/components/home/VariableProximity";
import { StickerPeel } from "@/components/home/StickerPeel";
import { LayeredWord } from "@/components/LayeredWord";
import { ghostMark } from "@/content/mark";
import { Thinking } from "@/components/home/Thinking";
import { TurningOver } from "@/components/home/TurningOver";
import { Doors } from "@/components/home/Doors";
import { Contact } from "@/components/home/Contact";
import "@/components/home/home.css";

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

/* The route's hue. The identity accent is the violet this route owns, so the
   page reads it rather than inventing a second colour for itself; when the
   per-route token lands in the token file this is the one line that changes. */
const pageHue = { "--page-hue": "var(--color-signal)" } as CSSProperties;

export default function HomePage() {
  return (
    <div className="thread-scope" style={pageHue}>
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

          <p className="max-w-brief text-body text-ink">
            <VariableProximity
              label={homeModule.lede}
              radius={110}
              falloff="gaussian"
              smoothing={0.24}
              thickness={0.6}
              fromColor="var(--text-secondary)"
              toColor="var(--text-ink)"
            />
          </p>

          <p className="mt-4 max-w-measure text-small text-ink-secondary">
            {homeModule.who}
          </p>

          <p className="mt-8 text-caption text-ink-muted">
            <DecryptedText text={homeModule.hint} />
          </p>
        </div>
      </section>

      <Thinking />
      <TurningOver />
      <Doors />
      <Contact />
    </div>
  );
}
