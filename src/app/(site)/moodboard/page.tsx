import type { Metadata } from "next";
import Link from "next/link";
import { slot } from "@/content/skeleton";

export const metadata: Metadata = {
  title: "Moodboard",
  description: "The design-testing boards: tokens, components, motion, dither.",
  robots: { index: false, follow: false },
};

/**
 * The moodboard index — the four boards this build exists for.
 *
 * The skeleton routes carry the labelled structure; these boards carry the
 * decisions. Rishi flips through them and the template gets picked here:
 * what the tokens are, how every piece behaves at every width, what each
 * motion primitive does, and how the dither field draws.
 */

const BOARDS = [
  {
    href: "/moodboard/tokens",
    name: "Tokens",
    line: "The closed value set, both themes, printed from globals.css: type, space, shape, colour, hues, motion.",
    label: "SKELETON: board 01 — tokens",
  },
  {
    href: "/moodboard/components",
    name: "Components",
    line: "Every skeleton piece in a gallery at 390, 768, 1440 and 1920 — real components, real widths, live viewports.",
    label: "SKELETON: board 02 — components",
  },
  {
    href: "/moodboard/motion",
    name: "Motion",
    line: "Each motion primitive in a controlled loop: rail draw, reveal, stagger, hover, transition, settle, the boot, the marginalia draw.",
    label: "SKELETON: board 03 — motion",
  },
  {
    href: "/moodboard/dither",
    name: "Dither",
    line: "The field's vocabulary: glyph variants including the dotBall, cell sizes, and the edge-fade bands the plate wears.",
    label: "SKELETON: board 04 — dither",
  },
  {
    href: "/moodboard/composition",
    name: "Composition",
    line: "The desktop question, side by side at 1440: the grammar as it ships, and the slot the desktop-composition law's variant lands in.",
    label: "SKELETON: board 05 — composition",
  },
] as const;

export default function MoodboardIndex() {
  return (
    <div className="mx-auto max-w-page px-4 py-16 md:px-8">
      <header>
        <p className="font-mono text-caption text-ink-muted">
          SKELETON: moodboard index — the boards this build exists for
        </p>
        <h1 className="display mt-4 text-display page-ink">Moodboard</h1>
        <p className="mt-4 max-w-measure text-body text-ink-secondary">
          The design-testing site carries no record content — every route is
          labelled slots on the real structure. These four boards are where the
          decisions get made: the token set, the components at every width, the
          motion system, and the dither field. Nothing here is invented; the
          boards read the same tokens and components the routes render.
        </p>
      </header>

      <ol className="mt-16 border-t-4" style={{ borderTopColor: "var(--page-hue)" }}>
        {BOARDS.map((board, index) => (
          <li key={board.href} className="border-b border-rule">
            <Link
              href={board.href}
              className="page-row group flex flex-col gap-2 py-8 md:flex-row md:items-baseline md:gap-16"
            >
              <span className="font-mono text-caption text-ink-muted md:w-32 md:shrink-0">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className="min-w-0">
                <span className="page-row-ink block text-title font-medium text-ink">
                  {board.name}
                </span>
                <span className="mt-1 block max-w-measure text-small text-ink-secondary">
                  {board.line}
                </span>
                <span className="mt-2 block font-mono text-caption text-ink-muted">
                  {board.label}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ol>

      <section className="page-section mt-32 pt-8">
        <h2 className="display text-heading text-ink">Sources</h2>
        <p className="mt-4 max-w-measure text-small text-ink-secondary">
          The rules the boards print: the design system&rsquo;s own document at
          docs/design-system.md, the decisions under docs/decisions/, and the
          council&rsquo;s direction folders — marginalia, instrument, presswork — in
          the design work folder. {slot("sources note — anything the boards add beyond these")}.
        </p>
      </section>
    </div>
  );
}
