import Link from "next/link";
import type { ProjectEntry, ProjectStatus } from "@/content/projects";
import { projects, filedStatuses } from "@/content/projects";
import { WarmTooltipGroup } from "./reactbits/WarmTooltip";
import { StatusLevel } from "./StatusLevel";
import { FigureCorners } from "./figureCorners";

type FilterValue = "All" | ProjectStatus;

function filterHref(status: FilterValue) {
  return status === "All" ? "/projects" : `/projects/status/${status}`;
}

function StatusFilter({
  active,
  counts,
}: {
  active: FilterValue;
  counts: Record<FilterValue, number>;
}) {
  const statuses: FilterValue[] = ["All", ...filedStatuses];
  return (
    <nav aria-label="Filter records by status" className="border-t border-rule">
      <ul className="flex flex-wrap gap-x-4 gap-y-1 py-4">
        {statuses.map((status) => {
          const isActive = status === active;
          return (
            <li key={status}>
              <a
                href={filterHref(status)}
                aria-current={isActive ? "page" : undefined}
                className={`tap inline-flex items-baseline gap-2 border-b pb-1 font-mono text-caption uppercase tracking-wide transition-colors ${ isActive ? "border-accent text-accent" : "border-transparent text-ink-muted hover:text-ink" }`}
              >
                {status}
                <span
                  className={`font-mono text-caption tabular-nums ${ isActive ? "text-accent" : "text-ink-muted" }`}
                >
                  {String(counts[status]).padStart(2, "0")}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function RegisterRow({ entry }: { entry: ProjectEntry }) {
  return (
    <li>
      <Link
        href={`/projects/${entry.slug}`}
        className="group block py-8 md:py-8"
      >
        <div className="flex flex-col gap-2 md:flex-row md:gap-x-8">
          <span
            aria-hidden="true"
            className="pt-1 font-mono text-caption text-ink-muted transition-colors group-hover:text-accent md:w-12 md:shrink-0"
          >
            {entry.index}
          </span>
          <span className="md:flex-1">
            <span
              dir="auto"
              className="wrap-long block text-title font-medium text-ink transition-colors group-hover:text-accent md:text-title"
            >
              {entry.title}
            </span>
            <span dir="auto" className="wrap-long mt-2 block max-w-measure text-small text-ink-muted">
              {entry.summary}
            </span>
            <span className="mt-4 block text-caption text-ink-muted md:hidden">
              {entry.status}, {entry.category}, {entry.year}
            </span>
          </span>
          <span className="hidden shrink-0 text-right md:block">
            <span className="flex justify-end">
              <StatusLevel status={entry.status} align="end" />
            </span>
            <span className="mt-2 block font-mono text-caption tracking-wide text-ink-muted">
              {entry.category}
            </span>
            <span className="mt-1 block font-mono text-caption text-ink-muted">
              {entry.year}
            </span>
          </span>
        </div>
      </Link>
    </li>
  );
}

/**
 * The register at zero. `status` is undefined on the unfiltered route: there
 * is nothing filed at all, so there is no other heading to point at.
 */
function EmptyRegister({ status }: { status?: ProjectStatus }) {
  return (
    <div className="figure-frame relative mt-8">
      <FigureCorners />
      <div
        aria-hidden="true"
        className="dither-grid pointer-events-none absolute inset-0 text-ink-muted opacity-20"
      />
      <div className="relative space-y-4 px-8 py-16 text-center">
        <p className="font-mono text-caption uppercase tracking-wide text-accent">
          Nothing filed here yet
        </p>
        <p className="mx-auto max-w-brief text-small text-ink-secondary">
          {status
            ? `No entries carry the status ${status} at the moment. Everything on record sits under another heading.`
            : "The register is empty. An entry appears here once the work produces something worth recording — until then this page says so rather than padding itself."}
        </p>
        {status && (
          <a
            href="/projects"
            className="link-dotted inline-block font-mono text-caption uppercase tracking-wide text-ink"
          >
            Show all entries
          </a>
        )}
      </div>
    </div>
  );
}

/**
 * The register itself. Server-rendered from content, so filtering works
 * with and without JavaScript: each status is a plain anchor to a
 * statically generated route.
 *
 * Counts are computed from the same array the rows come from, and the filter
 * list is derived from the entries. Both used to be written by hand, and the
 * "All" total was overwritten by a loop that counted entries whose status was
 * the literal string "All" — never any — so the register advertised `All 00`
 * above five records.
 */
export function ProjectRegister({
  entries,
  active,
}: {
  entries: ProjectEntry[];
  active: FilterValue;
}) {
  const counts = { All: projects.length } as Record<FilterValue, number>;
  for (const status of filedStatuses) {
    counts[status] = projects.filter((p) => p.status === status).length;
  }

  return (
    <section>
      <StatusFilter active={active} counts={counts} />

      {entries.length === 0 ? (
        <EmptyRegister status={active === "All" ? undefined : active} />
      ) : (
        <>
          <p
            aria-hidden="true"
            className="hidden border-b border-rule pb-2 pt-4 font-mono text-caption uppercase tracking-wide text-ink-muted md:flex md:gap-x-8"
          >
            <span className="md:w-12 md:shrink-0">No.</span>
            <span className="md:flex-1">Record</span>
            <span className="shrink-0">Status, filed</span>
          </p>
          <WarmTooltipGroup delay={450}>
            <ol className="divide-y divide-rule border-b border-rule">
              {entries.map((entry) => (
                <RegisterRow key={entry.slug} entry={entry} />
              ))}
            </ol>
          </WarmTooltipGroup>
        </>
      )}
    </section>
  );
}
