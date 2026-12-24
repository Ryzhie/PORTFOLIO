import type { CSSProperties } from "react";
import DitherPortrait from "@/components/bits/DitherPortrait";
import { metadataFor } from "@/content/site";
import { homeModule } from "@/content/home";
import { LayeredWord } from "@/components/LayeredWord";
import { ghostMark } from "@/content/mark";
import { Entrance, Featured } from "@/components/home/Entrance";
import { Thinking } from "@/components/home/Thinking";
import { TurningOver } from "@/components/home/TurningOver";
import { Contact } from "@/components/home/Contact";
import { PageWash } from "@/components/home/PageWash";
import { ThreadMotion } from "@/components/home/ThreadMotion";
import "@/components/home/home.css";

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

/* The route's hue. The home reads `--hue-home` — cobalt — for its line, its
   nodes and its section marks; the identity accent stays the plate's ink and
   the send control's face. This wrapper is the one place the route declares
   which page colour it is, and the token file is the one place the value
   lives. */
const pageHue = { "--page-hue": "var(--hue-home)" } as CSSProperties;

export default function HomePage() {
  return (
    <div className="thread-scope" style={pageHue}>
      {/* The wash below the hero is the route's own hue. The hero carries its
          own field in the accent, because a cyan wash under a violet plate
          desaturates the plate's edges until the violet reads as grey. One hue
          per field, never two. */}
      <PageWash />

      {/* The first viewport is one composition: the word, the sentence, and the
          doors. Two layers behind the text — the plate and one scrim — and the
          field's wash is the section's own background, so nothing stacks. */}
      <section className="hero-fold relative isolate overflow-hidden">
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

        <div className="hero-copy mx-auto flex max-w-page flex-col px-4 md:px-8">
          {/* The brush answers the plate, not the page: this block is the
              reading copy, and the veil skips it. */}
          <div className="hero-copy-block" data-brush-block>
            {/* The ghost is a signature stamp two thirds of the word's width,
                offset along the Z's diagonal. It reaches 0.51em below the
                wordmark's ink at every clamp size, so 0.6em keeps the sentence
                below clear without spending a line of the hero on nothing. */}
            <h1 className="display text-mega text-ink" style={{ marginBottom: "0.6em" }}>
              <LayeredWord opacity={ghostMark.opacity.hero} weight="medium">
                RYZHE
              </LayeredWord>
            </h1>

            <p className="max-w-brief text-body text-ink md:text-title lg:text-heading">
              {homeModule.lede}
            </p>
          </div>

          <Entrance />
        </div>
      </section>

      {/* The featured project and the who-line continue the thread one step
          below the hero, so the first viewport can end above the floating
          dock. */}
      <Featured />

      <Thinking />
      <TurningOver />
      <Contact />
      <ThreadMotion />
    </div>
  );
}
