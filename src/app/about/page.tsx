import { metadataFor } from "@/content/site";
import Link from "next/link";
import { aboutModule } from "@/content/about";
import { FadeIn } from "@/components/FadeIn";
import { AboutModule } from "@/components/about/AboutModule";
import { InterestsModule } from "@/components/about/InterestsModule";
import { NowModule } from "@/components/about/NowModule";
import { ContactDock } from "@/components/about/ContactDock";
import { ProfileCard } from "@/components/about/ProfileCard";
import { Margin } from "@/components/bits/Margin";

export const metadata = metadataFor("/about");

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-page px-8 py-16 md:px-8 md:py-16">
      {/* fixed to the viewport, so its place in the tree is only a tab stop */}
      <Margin />
      {/* ── header ─────────────────────────────────────────── */}
      <header className="grid gap-8 md:grid-cols-12 md:items-end md:gap-16">
        <div className="md:col-span-7">
          <FadeIn>
            <h1 className="display text-mega text-ink">RYZHE</h1>
            <p className="mt-2 text-small text-ink-muted">
              {aboutModule.pronunciation}
            </p>
          </FadeIn>
          <FadeIn delay={0.05}>
            <p className="mt-8 max-w-measure text-body text-ink-secondary">
              This is the identity layer: what the name carries, how the person
              behind it thinks, and what is currently being chased. The grades
              and the experience sit on{" "}
              <Link href="/profile" className="link-dotted text-ink">
                the formal record
              </Link>
              .
            </p>
          </FadeIn>
        </div>
        <div className="md:col-span-5 md:pb-2">
          <FadeIn delay={0.1}>
            <ProfileCard
              src="/portrait/halftone-800.webp"
              srcSet="/portrait/halftone-800.webp 800w, /portrait/halftone-1600.webp 1600w"
              alt="Illustrated portrait of Rishi, screened as a halftone plate in one ink."
            />
          </FadeIn>
        </div>
      </header>

      <AboutModule />
      <InterestsModule />
      <NowModule />

      <FadeIn>
        <footer className="mt-16 border-t border-rule pt-8">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <p className="text-small text-ink-muted">A living snapshot.</p>
            <Link
              href="/profile"
              className="link-dotted text-small text-ink-secondary"
            >
              The formal record: Rishi Patel
            </Link>
          </div>
          <ContactDock />
        </footer>
      </FadeIn>
    </div>
  );
}
