import Link from "next/link";
import DitherVeil from "@/components/bits/DitherVeil";
import { FadeIn } from "@/components/FadeIn";
import { metadataFor, siteConfig } from "@/content/site";
import VariableProximity from "@/components/home/VariableProximity";
import { Findings } from "@/components/home/Findings";
import { Measured } from "@/components/home/Measured";
import { Contents } from "@/components/home/Contents";
import { Contact } from "@/components/home/Contact";

export const metadata = metadataFor("/");

export default function HomePage() {
  return (
    <div>
      {/* The field is a dark plate on either theme, so the hero pins its own
          palette instead of inheriting the paper one. */}
      <section
        data-theme="dark"
        className="relative isolate overflow-hidden border-b border-rule"
      >
        <div className="absolute inset-0 -z-10">
          <DitherVeil
            src="/hero-field.png"
            pattern="floyd"
            pixelSize={2}
            inkColor="#07070A"
            paperColor="#8A7CD8"
            contrast={1.25}
            brightness={0.04}
            revealRadius={170}
            softness={0.88}
            linger={1.0}
            rimColor="#4BA3C3"
            rim={0}
            clickBurst
            className="h-full w-full"
          />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(100deg,var(--bg-canvas)_6%,rgba(7,7,10,0.86)_38%,rgba(7,7,10,0.18)_68%,transparent_88%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-40 bg-[linear-gradient(to_top,var(--bg-canvas),transparent)]"
        />

        <div className="mx-auto flex min-h-[86svh] max-w-[1180px] flex-col justify-end px-6 pb-14 pt-28 md:px-10 md:pb-20">
          <FadeIn delay={0.06}>
            <h1 className="display text-[clamp(4.5rem,15vw,12rem)] text-ink">
              RYZHE
            </h1>
          </FadeIn>

          <FadeIn delay={0.12}>
            <p className="mt-2 max-w-[46ch] text-[15px] leading-relaxed sm:text-base">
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

          <FadeIn delay={0.18}>
            <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-3">
              <Link
                href="/projects"
                className="border-b border-ink pb-1 text-sm text-ink transition-colors hover:border-accent hover:text-accent"
              >
                Field notes
              </Link>
              <Link
                href="/profile"
                className="border-b border-rule pb-1 text-sm text-ink-secondary transition-colors hover:border-ink hover:text-ink"
              >
                The record
              </Link>
              <a
                href={`mailto:${siteConfig.links[0].value}`}
                className="border-b border-rule pb-1 text-sm text-ink-secondary transition-colors hover:border-ink hover:text-ink"
              >
                Write to me
              </a>
            </div>
          </FadeIn>
        </div>

        <p className="pointer-events-none absolute bottom-6 right-6 hidden max-w-[20ch] text-right text-[11px] leading-relaxed text-ink-muted/70 md:block">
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
