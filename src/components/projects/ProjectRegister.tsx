import Link from "next/link";
import type { ProjectEntry } from "@/content/projects";
import { firstSentence } from "@/lib/summary";
import { WarmTooltipGroup } from "./reactbits/WarmTooltip";
import { StatusLevel } from "./StatusLevel";
import { FigureCorners } from "./figureCorners";

function RegisterRow({ entry }: { entry: ProjectEntry }) {
  return (
    <li>
      <Link href={`/projects/${entry.slug}`} className="page-row group block py-8 md:py-8">
        <div className="flex flex-col gap-2 md:flex-row md:gap-x-8">
          <span className="md:flex-1">
            <span
              dir="auto"
              className="page-row-ink wrap-long block text-title font-medium text-ink transition-colors md:text-title"
            >
              {entry.title}
            </span>
            {/* The row carries the record's first sentence only: the rest of
                the summary speaks for the record page the row points into. */}
            <span dir="auto" className="wrap-long mt-2 block max-w-measure text-small text-ink-muted">
              {firstSentence(entry.summary)}
            </span>
            <span className="mt-4 block text-caption text-ink-muted md:hidden">
              {entry.status}
              {entry.category ? `, ${entry.category}` : ""}
              {entry.year ? ", " : ""}
              {entry.year && <time dateTime={entry.year}>{entry.year}</time>}
            </span>
          </span>
          <span className="hidden shrink-0 text-right md:block">
            <span className="flex justify-end">
              <StatusLevel status={entry.status} align="end" />
            </span>
            {entry.category && (
              <span className="mt-2 block font-mono text-caption tracking-wide text-ink-muted">
                {entry.category}
              </span>
            )}
            {entry.year && (
              <time dateTime={entry.year} className="mt-1 block font-mono text-caption text-ink-muted">
                {entry.year}
              </time>
            )}
          </span>
        </div>
      </Link>
    </li>
  );
}

/**
 * The register at zero. An empty register is a real state — the site is
 * allowed to file nothing — so it says so rather than padding itself.
 */
function EmptyRegister() {
  return (
    <div className="figure-frame relative mt-8">
      <FigureCorners />
      <div
        aria-hidden="true"
        className="dither-grid pointer-events-none absolute inset-0 text-ink-muted opacity-20"
      />
      <div className="relative space-y-4 px-8 py-16 text-center">
        <p className="page-ink font-mono text-caption uppercase tracking-wide">
          Nothing filed here yet
        </p>
        <p className="mx-auto max-w-brief text-small text-ink-secondary">
          An entry appears here once the work produces something worth
          recording — until then this page says so rather than padding itself.
        </p>
      </div>
    </div>
  );
}

/**
 * The register itself: a title, one sentence and how far the work got. There
 * are no filters, no numbering and no column headings, because they were the
 * apparatus of a filing system with one record in it.
 */
export function ProjectRegister({ entries }: { entries: ProjectEntry[] }) {
  return (
    <section>
      {entries.length === 0 ? (
        <EmptyRegister />
      ) : (
        <WarmTooltipGroup delay={450}>
          <ol className="page-section page-divide border-b page-rule divide-y">
            {entries.map((entry) => (
              <RegisterRow key={entry.slug} entry={entry} />
            ))}
          </ol>
        </WarmTooltipGroup>
      )}
    </section>
  );
}
