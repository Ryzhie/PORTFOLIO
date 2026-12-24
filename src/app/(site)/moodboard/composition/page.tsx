import type { Metadata } from "next";
import { ViewportColumn } from "../components/ViewportColumn";
import { slot } from "@/content/skeleton";
import "../moodboard.css";

export const metadata: Metadata = {
  title: "Moodboard — composition",
  description: "The desktop-composition variant board: current grammar vs the law, at 1440.",
  robots: { index: false, follow: false },
};

/**
 * The composition board — the desktop question, side by side.
 *
 * Rishi's verdict, 24 December: the site reads well on a phone and loses it
 * on a laptop — the desktop composition feels thrown together. AESTHETE is
 * ruling a desktop-composition law. This board holds the two sides of that
 * ruling at 1440: the grammar as it ships today, and the slot the law's
 * variant lands in. Nothing on the variant side is invented — until the
 * ruling arrives the slot stays open and says so.
 */
export default function CompositionBoard() {
  return (
    <div className="mx-auto max-w-page px-4 py-16 md:px-8">
      <header>
        <p className="font-mono text-caption text-ink-muted">
          SKELETON: moodboard 05 — the composition board
        </p>
        <h1 className="display mt-4 text-display page-ink">Composition</h1>
        <p className="mt-4 max-w-measure text-body text-ink-secondary">
          {slot("composition lede — what this board decides")}. The verdict it
          answers: the site reads well on a phone and loses it on a laptop —
          the desktop composition feels thrown together. The left column is
          the grammar as it ships; the right column is the slot the
          desktop-composition law&rsquo;s variant lands in.
        </p>
      </header>

      <section aria-labelledby="law-heading" className="page-section mt-32 pt-8">
        <h2 id="law-heading" className="display text-heading text-ink">
          The law&rsquo;s slot
        </h2>
        <div className="mt-8 border border-dashed border-rule-strong p-8">
          <p className="text-title text-ink">
            {slot("open slot — the desktop-composition law, when AESTHETE rules it")}
          </p>
          <p className="mt-4 max-w-brief text-small text-ink-secondary">
            {slot(
              "law body — the ruling's text, the grammar it replaces, and the routes it touches",
            )}
          </p>
        </div>
      </section>

      <section aria-labelledby="home-heading" className="page-section mt-32 pt-8">
        <h2 id="home-heading" className="display text-heading text-ink">
          Home at 1440 — current grammar vs the law&rsquo;s variant
        </h2>
        <div className="mt-8 grid gap-8 md:grid-cols-2">
          <figure className="min-w-0">
            <figcaption className="font-mono text-caption text-ink">
              current grammar · 1440
            </figcaption>
            <ViewportColumn
              width={1440}
              src="/"
              label="current grammar"
              note="live viewport"
            />
          </figure>
          <figure className="min-w-0">
            <figcaption className="font-mono text-caption text-ink">
              law&rsquo;s variant · 1440
            </figcaption>
            <div
              className="bd-viewport mt-2 grid place-items-center"
              style={{ minHeight: 640 }}
            >
              <div className="border border-dashed border-rule-strong p-8 text-center">
                <p className="font-mono text-caption text-ink-muted">
                  {slot("variant slot — draws when the ruling lands")}
                </p>
              </div>
            </div>
          </figure>
        </div>
      </section>

      <section aria-labelledby="routes-heading" className="page-section mt-32 pt-8">
        <h2 id="routes-heading" className="display text-heading text-ink">
          The other routes, at 1440 — as they ship today
        </h2>
        <p className="mt-4 max-w-measure text-small text-ink-secondary">
          The grammar the law will be judged against, one viewport each: the
          gallery, the projects register and the journey record at 1440, as
          the skeleton ships them.
        </p>
        <div className="mt-8 grid gap-8 md:grid-cols-3">
          <ViewportColumn
            width={1440}
            src="/gallery"
            label="gallery · 1440"
            note="current grammar"
          />
          <ViewportColumn
            width={1440}
            src="/projects"
            label="projects · 1440"
            note="current grammar"
          />
          <ViewportColumn
            width={1440}
            src="/journey"
            label="journey · 1440"
            note="current grammar"
          />
        </div>
      </section>
    </div>
  );
}
