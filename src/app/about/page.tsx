import type { Metadata } from "next";
import Link from "next/link";
import { aboutModule } from "@/content/about";
import { FadeIn } from "@/components/FadeIn";
import { AboutModule } from "@/components/about/AboutModule";
import { InterestsModule } from "@/components/about/InterestsModule";
import { NowModule } from "@/components/about/NowModule";
import { ContactDock } from "@/components/about/ContactDock";

export const metadata: Metadata = {
  title: "About",
  description:
    "RYZHE — the wider identity behind the record: curiosity across disciplines, how Rishi thinks, and what he is chasing now.",
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-[1080px] px-6 py-12 md:px-10 md:py-20">
      {/* ── header ─────────────────────────────────────────── */}
      <header>
        <FadeIn>
          <p className="font-mono text-[10px] uppercase tracking-[0.13em] text-ink-muted">
            The wider identity · {aboutModule.pronunciation}
          </p>
        </FadeIn>
        <FadeIn delay={0.05}>
          <h1 className="display mt-4 text-[clamp(3.5rem,12vw,8.5rem)] text-ink">
            RYZHE
          </h1>
        </FadeIn>
        <FadeIn delay={0.1}>
          <div className="mt-8 grid gap-6 md:grid-cols-12">
            <p className="max-w-[54ch] text-[15px] leading-relaxed text-ink-secondary md:col-span-7">
              This is the identity layer: what the name carries, how the person
              behind it thinks, and what is currently being chased. The grades
              and the experience sit on{" "}
              <Link href="/profile" className="link-dotted text-ink">
                the formal record
              </Link>
              .
            </p>
            <p className="font-mono text-[11px] leading-relaxed text-ink-muted md:col-span-5 md:text-right">
              Two layers, one person —
              <br />
              RYZHE here, Rishi Patel there.
            </p>
          </div>
        </FadeIn>
        <div
          aria-hidden="true"
          className="dither-grid mt-12 h-14 w-full border-y border-rule text-ink-muted/40"
        />
      </header>

      <AboutModule />
      <InterestsModule />
      <NowModule />

      {/* ── closing ────────────────────────────────────────── */}
      <FadeIn>
        <footer className="mt-16 border-t border-rule pt-8">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.13em] text-ink-muted">
              RYZHE · living snapshot
            </p>
            <Link
              href="/profile"
              className="text-sm text-ink-muted transition-colors hover:text-ink"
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
