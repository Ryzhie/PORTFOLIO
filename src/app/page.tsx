import Link from "next/link";
import DitherVeil from "@/components/bits/DitherVeil";
import { FadeIn } from "@/components/FadeIn";
import { metadataFor, siteConfig } from "@/content/site";
import VariableProximity from "@/components/home/VariableProximity";
import { LayeredWord } from "@/components/LayeredWord";
import { ghostMark } from "@/content/mark";
import { Findings } from "@/components/home/Findings";
import { Measured } from "@/components/home/Measured";
import { Contents } from "@/components/home/Contents";
import { Contact } from "@/components/home/Contact";

export const metadata = metadataFor("/");

export default function HomePage() {
  return (
    <div>
      {/* The field is drawn from the live tokens, so the plate inverts with the
          theme instead of forcing the section dark. */}
      <section className="relative isolate overflow-hidden border-b border-rule">
        <div className="absolute inset-0 -z-10">
          <DitherVeil
            src="/hero-field.png"
            pattern="floyd"
            pixelSize={2}
            contrast={1.25}
            brightness={0.04}
            revealRadius={170}
            softness={0.88}
            linger={1.0}
            rim={0}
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

        <div className="mx-auto flex min-h-svh max-w-page flex-col justify-end px-4 pb-16 pt-32 md:px-8 md:pb-32">
          <FadeIn delay={0.06}>
            {/* The ghost is twice the wordmark's line height and now sits lower,
                so the heading carries the space its ink needs instead of the
                mark being cut short: 1em keeps the copy below clear at every
                clamp size (measured, not guessed). */}
            <h1
              className="display text-mega text-ink"
              style={{ marginBottom: "1em" }}
            >
              <LayeredWord
                opacity={ghostMark.opacity.hero}
                weight="drawn"
              >
                RYZHE
              </LayeredWord>
            </h1>
          </FadeIn>

          <FadeIn delay={0.12}>
            <p className="mt-4 max-w-measure text-body text-ink-secondary">
              <span className="text-ink">Rishi Patel</span>{" "}
              <VariableProximity
                label="— Year 12 in Harrow, London. I study maths and physics, wire things that probably shouldn’t work, and write down what I find."
                radius={110}
                falloff="gaussian"
                smoothing={0.24}
                fromFontVariationSettings="'wght' 400"
                toFontVariationSettings="'wght' 570"
                fromColor="var(--text-secondary)"
                toColor="var(--text-ink)"
              />
            </p>
          </FadeIn>

          <FadeIn delay={0.12}>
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
          </FadeIn>
        </div>

        <p className="pointer-events-none absolute bottom-4 right-4 hidden max-w-brief text-right text-caption text-ink-muted md:block">
          The field resolves under the cursor.
        </p>
      </section>

      <Findings />
      <Measured />
      <Contents />
      <Contact />
    </div>
  );
}
