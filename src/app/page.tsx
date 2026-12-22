import Link from "next/link";
import DitherVeil from "@/components/bits/DitherVeil";
import { AnimatedContent } from "@/components/bits/AnimatedContent";
import { DecryptedText } from "@/components/bits/DecryptedText";
import { FadeIn } from "@/components/FadeIn";
import { metadataFor, siteConfig } from "@/content/site";
import VariableProximity from "@/components/home/VariableProximity";
import { StickerPeel } from "@/components/home/StickerPeel";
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
};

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
            alt="Illustrated portrait of Rishi Patel, shaded in halftone with a rim light traced along the silhouette."
            pixelSize={2}
            contrast={2.5}
            brightness={0.5}
            blur={1.5}
            revealRadius={190}
            softness={0.6}
            linger={1.15}
            rim={0.035}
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

        <div className="mx-auto flex min-h-svh max-w-page flex-col justify-end px-4 pb-16 pt-32 md:px-8 md:pb-32">
          <FadeIn delay={0.06}>
            <h1 className="display text-mega text-ink">RYZHE</h1>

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
          </FadeIn>
        </div>
      </section>

      <AnimatedContent>
        <Findings />
      </AnimatedContent>
      <AnimatedContent>
        <Measured />
      </AnimatedContent>
      <AnimatedContent>
        <Contents />
      </AnimatedContent>
      <AnimatedContent>
        <Contact />
      </AnimatedContent>
    </div>
  );
}
