import type { CSSProperties } from "react";
import Link from "next/link";
import DitherPortrait from "@/components/bits/DitherPortrait";
import { DecryptedText } from "@/components/bits/DecryptedText";
import { metadataFor } from "@/content/site";
import { homeModule } from "@/content/home";
import VariableProximity from "@/components/home/VariableProximity";
import { StickerPeel } from "@/components/home/StickerPeel";
import { LayeredWord } from "@/components/LayeredWord";
import { MetalWordmark } from "@/components/shell/MetalWordmark";
import { ghostMark } from "@/content/mark";
import { Thinking } from "@/components/home/Thinking";
import { TurningOver } from "@/components/home/TurningOver";
import { Contact } from "@/components/home/Contact";
import "@/components/home/home.css";
import { CloudField } from "@/components/shell/CloudField";

export const metadata = metadataFor("/");

/* The plate is the drawing, not the halftone. The halftone's tone lives in its
   alpha — every visible pixel is the accent colour — so it dithers into a mass
   and cannot resolve a face in the aperture; its own dots are already a screen,
   and re-screening them only destroys resolution. The drawing carries tone in
   its pixels and line in its edges, so the field and the aperture both read. */
const PORTRAIT = {
  src: "/portrait/recolour-1600.webp",
  poster: "/portrait/recolour-800.webp",
  srcSet: "/portrait/recolour-800.webp 800w, /portrait/recolour-1600.webp 1600w",
  tone: "luminance" as const,
};

/* The brush. `revealRadius` is the aperture's radius in CSS pixels and
   `softness` is the fraction of it spent dissolving back into the screen, so the
   ramp is radius x softness x 1.6 wide — 10px either side of this aperture.
   190/0.6 was the first pass (a 182px ramp on a 228px opening) and 128/0.10 the
   second: both displace more of the drawing than a brush should, and 128 is a
   third of a phone's width. 64 here, 48 on a coarse pointer — 7% of the plate
   against 13%, so the same gesture reads the same at both sizes. */
const PORTRAIT_FIELD = {
  revealRadius: 64,
  revealRadiusCoarse: 48,
  softness: 0.1,
  linger: 0.2,
  pixelSize: 2,
  pattern: "floyd" as const,
  contrast: 1.05,
  rim: 0.05,
};

/* Weight, measured: 59,808 bytes at 800 and 151,628 at 1600, so the whole
   plate is a fifth of the halftone it replaces (163,574 / 423,142) and the
   drawing is lighter at every rung. Nothing fetches a plate twice: the still is
   the server's <img>, and the field is built from that same element rather than
   from a second request, so the visitor pays for whichever rung the browser
   chose for the viewport and no more. */

/* The route's hue. The identity accent is the violet this route owns, so the
   page reads it rather than inventing a second colour for itself; when the
   per-route token lands in the token file this is the one line that changes. */
const pageHue = { "--page-hue": "var(--color-signal)" } as CSSProperties;

export default function HomePage() {
  return (
    <div className="thread-scope" style={pageHue}>
      <CloudField variant="home" />
      {/* The field is drawn from the live tokens, so the plate inverts with the
          theme instead of forcing the section dark. The portrait is the plate:
          the halftone is dithered into the field and the brush resolves it back
          into the drawing, which the alpha channel carries. Its still copy is
          server-rendered underneath, so the hero is never an empty box before
          the canvas, or without it. */}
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

        <div className="mx-auto flex min-h-svh max-w-page flex-col justify-end px-4 pb-32 pt-32 md:justify-center md:px-8">
          {/* The ghost is twice the wordmark's line height and sits along the Z's
              diagonal, so the heading carries the space its ink needs instead of
              the mark being cut short: 1em keeps the copy below clear at every
              clamp size (measured, not guessed). */}
          <h1 className="display text-mega text-ink" style={{ marginBottom: "1em" }}>
            <LayeredWord opacity={ghostMark.opacity.hero} weight="drawn">
              <MetalWordmark
                className="text-ink"
                weight={500}
                density={1.2}
                softness={0.85}
                dispersion={0}
                edgeBend={0}
                distortion={0.15}
                angle={70}
                speed={0}
                mouseTilt={0.5}
              >
                RYZHE
              </MetalWordmark>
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

          <p className="mt-8 max-w-measure text-small text-ink-secondary md:mt-4">
            {homeModule.who}
          </p>

          <p className="mt-16 text-caption text-ink-muted md:mt-8">
            <DecryptedText text={homeModule.hint} />
          </p>
        </div>
      </section>

      <Thinking />
      <TurningOver />
      <Contact />
    </div>
  );
}
