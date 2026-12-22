import Link from "next/link";
import type { ProjectEntry, ProjectStatus } from "@/content/projects";
import { projects, projectStatuses } from "@/content/projects";
import { WarmTooltipGroup } from "./reactbits/WarmTooltip";
import { StatusLevel } from "./StatusLevel";
import { FadeIn } from "@/components/FadeIn";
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
  const statuses: FilterValue[] = ["All", ...projectStatuses.filter((s) => s !== "All")];
  return (
    <nav aria-label="Filter records by status" className="border-t border-rule">
      <ul className="flex flex-wrap gap-x-5 gap-y-1 py-3">
        {statuses.map((status) => {
          const isActive = status === active;
          return (
            <li key={status}>
              <a
                href={filterHref(status)}
                aria-current={isActive ? "true" : undefined}
                className={`inline-flex items-baseline gap-1.5 border-b pb-0.5 font-mono text-[10px] uppercase tracking-[0.14em] transition-colors ${
                  isActive
                    ? "border-accent text-accent"
                    : "border-transparent text-ink-muted hover:text-ink"
                }`}
              >
                {status}
                <span
                  className={`font-mono text-[9px] tabular-nums ${
                    isActive ? "text-accent" : "text-ink-muted"
                  }`}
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
      <FadeIn>
        <Link
          href={`/projects/${entry.slug}`}
          className="group block py-6 md:py-7"
        >
          <div className="grid gap-x-6 gap-y-2 md:grid-cols-[3rem_1fr_auto]">
            <span
              aria-hidden="true"
              className="pt-1 font-mono text-[11px] leading-none text-ink-muted transition-colors group-hover:text-accent"
            >
              {entry.index}
            </span>
            <span>
              <span className="block text-xl font-medium leading-snug text-ink transition-colors group-hover:text-accent md:text-[1.35rem]">
                {entry.title}
              </span>
              <span className="mt-1.5 block max-w-[62ch] text-sm leading-relaxed text-ink-muted">
                {entry.summary}
              </span>
              <span className="mt-3 block font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted md:hidden">
                {entry.status} · {entry.category} · {entry.year}
              </span>
            </span>
            <span className="hidden text-right md:block">
              <span className="flex justify-end">
                <StatusLevel status={entry.status} />
              </span>
              <span className="mt-1.5 block font-mono text-[10px] tracking-[0.04em] text-ink-muted">
                {entry.category}
              </span>
              <span className="mt-0.5 block font-mono text-[10px] text-ink-muted">
                {entry.year}
              </span>
            </span>
          </div>
        </Link>
      </FadeIn>
    </li>
  );
}

function EmptyRegister({ status }: { status: ProjectStatus }) {
  return (
    <FadeIn>
      <div className="figure-frame relative mt-10">
        <FigureCorners />
        <div
          aria-hidden="true"
          className="dither-grid pointer-events-none absolute inset-0 text-ink-muted opacity-20"
        />
        <div className="relative space-y-3 px-6 py-12 text-center">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-accent">
            Nothing filed here yet
          </p>
          <p className="mx-auto max-w-[40ch] text-sm leading-relaxed text-ink-secondary">
            No entries carry the status {status} at the moment. Everything on
            record sits under another heading.
          </p>
          <a
            href="/projects"
            className="link-dotted inline-block font-mono text-[11px] uppercase tracking-[0.14em] text-ink"
          >
            Show all entries
          </a>
        </div>
      </div>
    </FadeIn>
  );
}

/**
 * The register itself. Server-rendered from content, so filtering works
 * with and without JavaScript: each status is a plain anchor to a
 * statically generated route.
 */
export function ProjectRegister({
  entries,
  active,
}: {
  entries: ProjectEntry[];
  active: FilterValue;
}) {
  const counts = {
    All: projects.length,
  } as Record<FilterValue, number>;
  for (const s of projectStatuses) {
    counts[s] = projects.filter((p) => p.status === s).length;
  }

  return (
    <section>
      <StatusFilter active={active} counts={counts} />

      {entries.length === 0 ? (
        active !== "All" && <EmptyRegister status={active} />
      ) : (
        <>
          <p
            aria-hidden="true"
            className="hidden border-b border-rule pb-2 pt-4 font-mono text-[9px] uppercase tracking-[0.18em] text-ink-muted md:grid md:grid-cols-[3rem_1fr_auto] md:gap-x-6"
          >
            <span>No.</span>
            <span>Record</span>
            <span>Status — filed</span>
          </p>
          <WarmTooltipGroup delay={450}>
            <ol className="divide-y divide-rule border-b border-rule">
              {entries.map((entry) => (
                <RegisterRow key={entry.slug} entry={entry} />
              ))}
            </ol>
          </WarmTooltipGroup>
          <p className="pt-4 text-right font-mono text-[9px] uppercase tracking-[0.18em] text-ink-muted">
            End of register — {String(entries.length).padStart(2, "0")}{" "}
            {entries.length === 1 ? "record" : "records"}
          </p>
        </>
      )}
    </section>
  );
}
