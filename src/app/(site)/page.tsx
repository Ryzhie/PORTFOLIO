import type { CSSProperties } from "react";
import DitherPortrait from "@/components/bits/DitherPortrait";
import { metadataFor } from "@/content/site";
import { homeModule } from "@/content/home";
import { Entrance, Featured } from "@/components/home/Entrance";
import { Thinking } from "@/components/home/Thinking";
import { TurningOver } from "@/components/home/TurningOver";
import { Contact } from "@/components/home/Contact";
import { PageWash } from "@/components/home/PageWash";
import DitherFacePlate from "@/components/bits/DitherFacePlate";
import "@/components/home/home.css";

export const metadata = metadataFor("/");

/* The plate is the drawing, not the halftone. The live field reads the
   cut-out head's tone and draws one shaded blue sphere per cell; the poster is
   the same screen rendered at build time, so the still, the no-JS view and the
   reduced-motion view all show the blue balls rather than the greyscale
   drawing. The cutout carries transparency, so the head floats on the page
   wash instead of on a plate ground. */
const PORTRAIT = {
  src: "/portrait/head-1600.webp",
  poster: "/portrait/balls-1600.webp",
  posterSources: [{ media: "(max-width: 759px)", srcSet: "/portrait/balls-800.webp" }],
  posterPaper: "/portrait/balls-paper-1600.webp",
  posterPaperSources: [
    { media: "(max-width: 759px)", srcSet: "/portrait/balls-paper-800.webp" },
  ],
  tone: "luminance" as const,
};

/* The brush. `revealRadius` is the aperture's radius in CSS pixels and
   `softness` is the fraction of it spent dissolving back into the screen, so
   the ramp is radius x softness x 1.6 wide. 0.5 gives a ~50px ramp around a
   64px aperture: the revealed tone grows out of the screen and decays back
   into it instead of stopping on a circle. `linger` lets the trail fade rather
   than cut. `pixelSize` is the desktop cell in CSS px (5px balls); the plate
   steps down to 3px on a phone so the face keeps its features. */
const PORTRAIT_FIELD = {
  revealRadius: 64,
  revealRadiusCoarse: 48,
  softness: 0.5,
  linger: 0.4,
  pixelSize: 5,
  pattern: "floyd" as const,
  contrast: 1.05,
  rim: 0.05,
  ball: true,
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

      {/* The first viewport is one composition, stacked: the face above, the
          word and the sentence below it, and nothing else. The doors begin
          below the fold. The plate band and one scrim sit behind the text, and
          the field's wash is the section's own background, so nothing stacks. */}
      <section className="hero-fold relative isolate overflow-hidden">
        <div className="hero-plate -z-10">
          <DitherPortrait
            src={PORTRAIT.src}
            poster={PORTRAIT.poster}
            posterSources={PORTRAIT.posterSources}
            posterPaper={PORTRAIT.posterPaper}
            posterPaperSources={PORTRAIT.posterPaperSources}
            tone={PORTRAIT.tone}
            posterPriority
            alt="Illustrated portrait of Rishi Patel, drawn as a field of blue spheres with a rim light traced along the silhouette."
            {...PORTRAIT_FIELD}
            className="h-full w-full"
          />
          {/* Rishi's pick, 28 Dec: the React Bits DitherVeil, verbatim, as the
              plate's hover layer. The dither field is his face; the brush
              burns through to the true image and the trail knits back. The
              shipped plate stays the first frame — the veil mounts on the
              first pointer enter, fades over it, and rests at 0 rAF when the
              pointer leaves. Palette is the theme's datum pair, aliased; the
              brush values are his own example props. */}
          <DitherFacePlate
            src={PORTRAIT.src}
            pattern="lines"
            pixelSize={2}
            levels={3}
            revealRadius={90}
            softness={0.5}
            linger={0.5}
            brightness={-0.05}
            contrast={1.0}
            rim={0.12}
            fit="cover"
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
            {/* The wordmark reads solid: Bricolage set heavy and tight at the
                mega clamp — Rishi's 28 Dec call ("dont want the dotted thing,
                just put a solid font"). Plain text in the h1, no drawing. */}
            <h1 className="text-mega text-ink hero-wordmark">
              {homeModule.wordmark}
            </h1>

            <p className="hero-intro max-w-brief text-body text-ink md:text-heading">
              <span className="hero-intro-place block text-ink-secondary md:text-title">
                {homeModule.intro.stage} {homeModule.intro.place}
              </span>
              <span className="block">
                <em className="hero-intro-em">{homeModule.intro.lead}</em>{" "}
                <span className="font-semibold">
                  {homeModule.intro.focus}
                </span>{" "}
                {homeModule.intro.tail}
              </span>
            </p>
          </div>
        </div>
      </section>

      {/* The slip-box made visible: one spine from the fold to node 05.
          01 branches on the page ground, 02–04 gather on one Zibaldone plate,
          05 closes the spine outside it. */}
      <div className="slip-tree">
        <Entrance />

        <div className="zibaldone">
          <span className="plate-corner plate-corner--tl" aria-hidden="true" />
          <span className="plate-corner plate-corner--tr" aria-hidden="true" />
          <span className="plate-corner plate-corner--bl" aria-hidden="true" />
          <span className="plate-corner plate-corner--br" aria-hidden="true" />

          <Featured />
          <Thinking />
          <TurningOver />
        </div>

        <Contact />
      </div>
    </div>
  );
}
