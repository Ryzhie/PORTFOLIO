import type { Metadata } from "next";
import { ViewportColumn } from "./ViewportColumn";
import { slot } from "@/content/skeleton";
import "../moodboard.css";

export const metadata: Metadata = {
  title: "Moodboard — components",
  description: "Every skeleton piece at 390, 768, 1440 and 1920.",
  robots: { index: false, follow: false },
};

/**
 * The component board — every skeleton piece, at every width.
 *
 * Two rows of four live viewports: the shell as a route draws it (the rail,
 * the seam, the footer, the fields), and the specimen strip's isolated
 * pieces. The iframes are real viewports, not pictures — the media queries
 * answer, the fields run, the motion answers. Scroll inside a column to walk
 * the piece through its whole height.
 */

const WIDTHS = [
  { width: 390, label: "390", note: "phone" },
  { width: 768, label: "768", note: "tablet" },
  { width: 1440, label: "1440", note: "desktop" },
  { width: 1920, label: "1920", note: "wide" },
] as const;

export default function ComponentsBoard() {
  return (
    <div className="mx-auto max-w-page px-4 py-16 md:px-8">
      <header>
        <p className="font-mono text-caption text-ink-muted">
          SKELETON: moodboard 02 — the component board
        </p>
        <h1 className="display mt-4 text-display page-ink">Components</h1>
        <p className="mt-4 max-w-measure text-body text-ink-secondary">
          {slot("components lede — what this board decides")}. Each column is a
          live viewport at the width it names: the route&rsquo;s shell and the
          specimen strip&rsquo;s pieces, rendered by the same components the skeleton
          routes render. Scroll inside a column to walk its full height.
        </p>
      </header>

      <section aria-labelledby="shell-heading" className="page-section mt-32 pt-8">
        <h2 id="shell-heading" className="display text-heading text-ink">
          The shell, as a route draws it
        </h2>
        <p className="mt-4 max-w-measure text-small text-ink-secondary">
          The home route — rail, seam, hero field, thread, footer, colophon —
          at each width.
        </p>
        <div className="mt-8 grid gap-8 md:grid-cols-2 xl:grid-cols-4">
          {WIDTHS.map((column) => (
            <ViewportColumn
              key={column.width}
              width={column.width}
              src="/"
              label={column.label}
              note={column.note}
            />
          ))}
        </div>
      </section>

      <section aria-labelledby="pieces-heading" className="page-section mt-32 pt-8">
        <h2 id="pieces-heading" className="display text-heading text-ink">
          The pieces, isolated — the home family and the shared pieces
        </h2>
        <p className="mt-4 max-w-measure text-small text-ink-secondary">
          The specimen strip — wordmark, lede, doors, thread rows, turning
          panel, marginal notes, card, panel, instrument faces, theme control,
          colophon — at each width.
        </p>
        <div className="mt-8 grid gap-8 md:grid-cols-2 xl:grid-cols-4">
          {WIDTHS.map((column) => (
            <ViewportColumn
              key={column.width}
              width={column.width}
              src="/specimen"
              label={column.label}
              note={column.note}
            />
          ))}
        </div>
      </section>

      <section aria-labelledby="record-heading" className="page-section mt-32 pt-8">
        <h2 id="record-heading" className="display text-heading text-ink">
          The pieces, isolated — the record family
        </h2>
        <p className="mt-4 max-w-measure text-small text-ink-secondary">
          The record strip — register masthead, register rows, record plate and
          its thread with the folio, progress band, holding block — at each
          width.
        </p>
        <div className="mt-8 grid gap-8 md:grid-cols-2 xl:grid-cols-4">
          {WIDTHS.map((column) => (
            <ViewportColumn
              key={column.width}
              width={column.width}
              src="/specimen/record"
              label={column.label}
              note={column.note}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
