import type { CSSProperties } from "react";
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

/* The plate is ONE portrait in both themes: the React Bits DitherFace veil,
   Rishi's 28 Dec pick, printed in the paper theme's own datum pair — dark ink
   on warm ground — the read his hover landed on. The still is that same plate
   rendered once by the veil engine, so the no-JS view, the reduced-motion view
   and every software-rasterised browser hold the face at first paint; a WebGL2
   visitor gets the live field, which mounts with the page, prints its one
   bounded intro and rests at 0 rAF until a pointer or a tap drives it. The
   blue ball composite is gone (Rishi, 28 Dec: "ONLY USE THE NEW DITHERED
   VERSION"). The cutout under the dither stays the veil's tone source. */
const PORTRAIT = {
  src: "/portrait/head-1600.webp",
  still: "/portrait/veil-1600.webp",
  stillSources: [{ media: "(max-width: 759px)", srcSet: "/portrait/veil-800.webp" }],
};

/* Weight, measured: the 1600 still is 217,362 bytes and the 800 rung 53,686 —
   the price of a full-bleed engraved plate — and it buys back the whole ball
   fetch chain (field chunk, four ball posters, the tone probes) for one
   picture and one canvas. Nothing fetches a plate twice: the still is the
   server's <img>, and the field is built over it. */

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

      {/* The first viewport is one composition: the dither plate, the word and
          the sentence, and nothing else. The doors begin below the fold. Two
          layers behind the text — the plate and one scrim — and the plate's
          wash is the section's own background, so nothing stacks. */}
      <section className="hero-fold relative isolate overflow-hidden">
        <div className="hero-plate -z-10">
          <picture>
            <source media="(max-width: 759px)" srcSet={PORTRAIT.stillSources[0].srcSet} />
            <img
              className="hero-plate-still"
              src={PORTRAIT.still}
              alt="Illustrated portrait of Rishi Patel, printed as a dithered plate in ink on warm ground."
              decoding="async"
              fetchPriority="high"
            />
          </picture>
          {/* The veil is the plate now, not a hover layer over it: it mounts
              with the page for a WebGL2, full-motion visitor, prints the same
              dither the still holds, and rests at 0 rAF until the pointer
              drives the brush or a tap opens the pulse. The still stays
              visible through the engine's first beat, so the plate reads as
              the face from the first paint and the live canvas fades over a
              settled plate instead of over its own dark intro ground. */}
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
