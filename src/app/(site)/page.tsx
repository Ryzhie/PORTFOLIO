import type { CSSProperties } from "react";
import DitherPortrait from "@/components/bits/DitherPortrait";
import { metadataFor } from "@/content/site";
import { homeModule } from "@/content/home";
import { LayeredWord } from "@/components/LayeredWord";
import { ghostMark } from "@/content/mark";
import { Entrance } from "@/components/home/Entrance";
import { Thinking } from "@/components/home/Thinking";
import { TurningOver } from "@/components/home/TurningOver";
import { Contact } from "@/components/home/Contact";
import "@/components/home/home.css";
import { FoldGradientAmbient } from "@/components/shell/FoldGradientAmbient";

export const metadata = metadataFor("/");

/* The plate is the drawing, not the halftone. The live field reads the
   drawing's tone and draws one shaded blue sphere per cell; the poster is the
   same screen rendered at build time, so the still, the no-JS view and the
   reduced-motion view all show the blue balls rather than the greyscale
   drawing. */
const PORTRAIT = {
  src: "/portrait/recolour-1600.webp",
  poster: "/portrait/balls-1600.webp",
  posterSources: [{ media: "(max-width: 759px)", srcSet: "/portrait/balls-800.webp" }],
  posterPaper: "/portrait/balls-paper-1600.webp",
  posterPaperSources: [
    { media: "(max-width: 759px)", srcSet: "/portrait/balls-paper-800.webp" },
  ],
  tone: "luminance" as const,
};

/* The brush. `revealRadius` is the aperture's radius in CSS pixels and
   `softness` is the fraction of it spent dissolving back into the screen, so the
   ramp is radius x softness x 1.6 wide — 10px either side of this aperture.
   64 here, 48 on a coarse pointer — 7% of the plate against 13%, so the same
   gesture reads the same at both sizes. The ball pitch is set in DitherPortrait
   as one ball per 1% of the plate's width (6-10 CSS px), so a ball is ~9px on
   desktop and ~6px on a phone and the shading has room to read as a sphere. */
const PORTRAIT_FIELD = {
  revealRadius: 64,
  revealRadiusCoarse: 48,
  softness: 0.1,
  linger: 0.2,
  pixelSize: 9,
  pattern: "floyd" as const,
  contrast: 1.05,
  rim: 0.05,
  ball: true,
};

/* The route's hue. The home owns cobalt blue — the fold's blue family and the
   moodboard's dominant colour — so the page, the ball portrait and the fold
   behind it are one colour. The identity accent stays violet for the primary
   action and focus rings. */
const pageHue = { "--page-hue": "var(--hue-home)" } as CSSProperties;

export default function HomePage() {
  return (
    <div className="thread-scope home-scope" style={pageHue}>
      {/* The scroll ball: a blue sphere that travels the right edge as the page
          scrolls. CSS scroll-driven, zero rAF; hidden without a scroll timeline
          and parked at the top under reduced motion. */}
      <div className="home-progress" aria-hidden="true">
        <span className="home-progress-ball" />
      </div>

      {/* The field is drawn from the live tokens, so the plate inverts with the
          theme instead of forcing the section dark. The portrait is the plate:
          the ball screen is dithered into the field and the brush resolves it
          back into the drawing. Its still copy is server-rendered underneath,
          so the hero is never an empty box before the canvas, or without it. */}
      <section className="home-hero relative isolate overflow-hidden border-b border-rule">
        <FoldGradientAmbient />
        <div className="hero-plate sw-depth -z-10">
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
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 hero-shade"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-32 hero-foot"
        />

        <div className="home-hero-inner mx-auto flex max-w-page flex-col justify-end px-4 pb-32 pt-32 md:justify-center md:px-8">
          {/* The ghost is twice the wordmark's line height and sits along the Z's
              diagonal, so the heading carries the space its ink needs instead of
              the mark being cut short: 1em keeps the copy below clear at every
              clamp size (measured, not guessed). */}
          <h1 className="display text-mega text-ink" style={{ marginBottom: "1em" }}>
            <LayeredWord opacity={ghostMark.opacity.hero} weight="drawn">
              RYZHE
            </LayeredWord>
          </h1>

          <p className="home-lede max-w-brief text-body text-ink md:text-title lg:text-heading">
            {homeModule.lede}
          </p>
        </div>
      </section>

      <Entrance />
      <Thinking />
      <TurningOver />
      <Contact />
    </div>
  );
}
