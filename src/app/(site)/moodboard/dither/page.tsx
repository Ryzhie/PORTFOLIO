import type { Metadata } from "next";
import DitherPortrait from "@/components/bits/DitherPortrait";
import { slot } from "@/content/skeleton";
import "../moodboard.css";

export const metadata: Metadata = {
  title: "Moodboard — dither",
  description: "The dither field's vocabulary: glyphs, cells, edge fades.",
  robots: { index: false, follow: false },
};

/**
 * The dither board — the field's vocabulary.
 *
 * Glyph variants (the five dither patterns the veil can run, including the
 * AESTHETE-ruled dotBall), the cell sizes the pitch can take, and the
 * edge-fade bands the plate wears. Every tile is the real component with the
 * real portrait: the live field runs where WebGL2 and motion are allowed, and
 * the still underneath is the ball poster the site itself ships as the
 * field's fallback.
 */

const PORTRAIT = {
  src: "/portrait/head-1600.webp",
  poster: "/portrait/balls-1600.webp",
  posterPaper: "/portrait/balls-paper-1600.webp",
  tone: "luminance" as const,
  softness: 0.5,
  contrast: 1.05,
  rim: 0.05,
};

const PATTERNS = [
  { pattern: "floyd", note: "the shipped plate" },
  { pattern: "atkinson", note: "the alternative screen" },
  { pattern: "bayer", note: "ordered, visible matrix" },
  { pattern: "noise", note: "unstructured grain" },
  { pattern: "lines", note: "ruled lines" },
] as const;

const CELLS = [
  { pixelSize: 3, note: "the phone's step — the face keeps its features" },
  { pixelSize: 5, note: "the desktop cell the home plate ships" },
  { pixelSize: 8, note: "a coarse cell — the Mass reads as blocks" },
] as const;

const BANDS = [
  { cls: "bd-band--sides", note: "sides at 12% — the shipped horizontal feather" },
  { cls: "bd-band--foot", note: "foot at 15% — the shipped floor feather" },
  { cls: "bd-band--both", note: "both at once — the shipped mask, intersected" },
  { cls: "bd-band--wide", note: "a wider band — 30% a side" },
  { cls: "bd-band--tight", note: "a tighter band — 4% a side" },
] as const;

function Tile({
  label,
  note,
  children,
}: {
  label: string;
  note: string;
  children: React.ReactNode;
}) {
  return (
    <li className="bd-tile">
      <div className="bd-stage h-56">{children}</div>
      <div className="border-t border-rule p-4">
        <p className="font-mono text-caption text-ink">{label}</p>
        <p className="mt-1 text-caption text-ink-muted">{note}</p>
      </div>
    </li>
  );
}

export default function DitherBoard() {
  return (
    <div className="mx-auto max-w-page px-4 py-16 md:px-8">
      <header>
        <p className="font-mono text-caption text-ink-muted">
          SKELETON: moodboard 04 — the dither board
        </p>
        <h1 className="display mt-4 text-display page-ink">Dither</h1>
        <p className="mt-4 max-w-measure text-body text-ink-secondary">
          The field is the one canvas the site keeps running, and it is the
          piece the plates are drawn out of. This board mounts the real field
          over the real portrait so the vocabulary can be read side by side:
          the five glyph patterns the veil runs, the dotBall the AESTHETE ruled
          (the blue-ball plate the home ships), the cell sizes the pitch steps
          through, and the edge-fade bands that let the plate dissolve into the
          page instead of ending on a box.
        </p>
        <p className="mt-4 max-w-brief text-caption text-ink-muted">
          A tile draws its live field where WebGL2 and motion are allowed;
          where they are not, the still poster shows — the same fallback the
          hero ships.
        </p>
      </header>

      <section aria-labelledby="glyphs-heading" className="page-section mt-32 pt-8">
        <h2 id="glyphs-heading" className="display text-heading text-ink">
          Glyphs — the five patterns, then the ball
        </h2>
        <ul className="mt-8 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {PATTERNS.map((variant) => (
            <Tile
              key={variant.pattern}
              label={`pattern: ${variant.pattern} · cell 4px`}
              note={variant.note}
            >
              <DitherPortrait
                {...PORTRAIT}
                pattern={variant.pattern}
                pixelSize={4}
                ball={false}
                revealRadius={48}
                alt={slot("dither tile — the portrait under the field")}
                className="h-full w-full"
              />
            </Tile>
          ))}
          <Tile
            label="ball: on — the dotBall · cell 5px"
            note="the AESTHETE-ruled dotBall: one shaded sphere a cell, the plate the home ships"
          >
            <DitherPortrait
              {...PORTRAIT}
              pattern="floyd"
              pixelSize={5}
              ball
              revealRadius={48}
              alt={slot("dither tile — the dotBall plate")}
              className="h-full w-full"
            />
          </Tile>
        </ul>
      </section>

      <section aria-labelledby="cells-heading" className="page-section mt-32 pt-8">
        <h2 id="cells-heading" className="display text-heading text-ink">
          Cells — the pitch
        </h2>
        <ul className="mt-8 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {CELLS.map((cell) => (
            <Tile
              key={cell.pixelSize}
              label={`ball · cell ${String(cell.pixelSize).padStart(2, "0")}px`}
              note={cell.note}
            >
              <DitherPortrait
                {...PORTRAIT}
                pattern="floyd"
                pixelSize={cell.pixelSize}
                ball
                revealRadius={48}
                alt={slot("dither tile — the cell-size specimen")}
                className="h-full w-full"
              />
            </Tile>
          ))}
        </ul>
      </section>

      <section aria-labelledby="fades-heading" className="page-section mt-32 pt-8">
        <h2 id="fades-heading" className="display text-heading text-ink">
          Edge fades — the bands the plate wears
        </h2>
        <p className="mt-4 max-w-measure text-small text-ink-secondary">
          The plate dissolves into the ground instead of ending on a box edge.
          The first three bands are the shipped mask: 12% a side, 15% at the
          foot, the two intersected. The last two are the band width the board
          puts next to them so the choice is visible.
        </p>
        <ul className="mt-8 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {BANDS.map((band) => (
            <li key={band.cls} className="bd-tile">
              <div className="bd-stage relative h-56 bg-canvas">
                <span className={`bd-band absolute inset-8 ${band.cls}`} />
              </div>
              <div className="border-t border-rule p-4">
                <p className="font-mono text-caption text-ink">{band.cls}</p>
                <p className="mt-1 text-caption text-ink-muted">{band.note}</p>
              </div>
            </li>
          ))}
          <li className="bd-tile">
            <div className="bd-stage relative h-56 bg-canvas">
              <span className="dither-grid absolute inset-8 text-ink-muted" />
            </div>
            <div className="border-t border-rule p-4">
              <p className="font-mono text-caption text-ink">.dither-grid</p>
              <p className="mt-1 text-caption text-ink-muted">
                the 3px dot grid the empty states carry
              </p>
            </div>
          </li>
        </ul>
      </section>
    </div>
  );
}
