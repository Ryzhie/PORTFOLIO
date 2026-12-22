import { metadataFor } from "@/content/site";
import Link from "next/link";
import { aboutModule } from "@/content/about";
import { FadeIn } from "@/components/FadeIn";
import { AboutModule } from "@/components/about/AboutModule";
import { InterestsModule } from "@/components/about/InterestsModule";
import { NowModule } from "@/components/about/NowModule";
import { ContactDock } from "@/components/about/ContactDock";
import { Margin } from "@/components/bits/Margin";

export const metadata = metadataFor("/about");

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-page px-8 py-16 md:px-8 md:py-16">
      {/* fixed to the viewport, so its place in the tree is only a tab stop */}
      <Margin />
      {/* ── header ─────────────────────────────────────────── */}
      <header>
        <FadeIn>
          <p className="font-mono text-caption uppercase tracking-wide text-ink-muted">
            The wider identity · {aboutModule.pronunciation}
          </p>
        </FadeIn>
        <FadeIn delay={0.05}>
          <h1 className="display mt-4 text-mega text-ink">
            RYZHE
          </h1>
        </FadeIn>
        <FadeIn delay={0.1}>
          <div className="mt-8 grid gap-8 md:grid-cols-12">
            <p className="max-w-brief text-small text-ink-secondary md:col-span-7">
              This is the identity layer: what the name carries, how the person
              behind it thinks, and what is currently being chased. The grades
              and the experience sit on{" "}
              <Link href="/profile" className="link-dotted text-ink">
                the formal record
              </Link>
              .
            </p>
            <p className="font-mono text-caption text-ink-muted md:col-span-5 md:text-right">
              Two layers, one person —
              <br />
              RYZHE here, Rishi Patel there.
            </p>
          </div>
        </FadeIn>
        <div
          aria-hidden="true"
          className="dither-grid mt-16 h-14 w-full border-y border-rule text-rule-strong"
        />
      </header>

      <AboutModule />
      <InterestsModule />
      <NowModule />

      {/* ── closing ────────────────────────────────────────── */}
      <FadeIn>
        <footer className="mt-16 border-t border-rule pt-8">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <p className="font-mono text-caption uppercase tracking-wide text-ink-muted">
              RYZHE · living snapshot
            </p>
            <Link
              href="/profile"
              className="text-small text-ink-muted transition-colors hover:text-ink"
            >
              The formal record — Rishi Patel
            </Link>
          </div>
          <ContactDock />
        </footer>
      </FadeIn>
    </div>
  );
}
