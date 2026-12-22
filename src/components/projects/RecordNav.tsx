import Link from "next/link";
import type { ProjectEntry } from "@/content/projects";

export function RecordNav({
  entry,
  siblings,
}: {
  entry: ProjectEntry;
  siblings: ProjectEntry[];
}) {
  const position = siblings.findIndex((p) => p.slug === entry.slug);
  const prev = position > 0 ? siblings[position - 1] : undefined;
  const next =
    position >= 0 && position < siblings.length - 1
      ? siblings[position + 1]
      : undefined;

  return (
    <footer className="mt-16 border-t border-rule pt-8 md:mt-16">
      <nav
        aria-label="Other records"
        className="flex flex-col gap-8 sm:flex-row sm:items-baseline sm:justify-between"
      >
        {prev ? (
          <Link
            href={`/projects/${prev.slug}`}
            className="group max-w-brief text-small text-ink-secondary transition-colors hover:text-accent"
          >
            <span className="block text-caption text-ink-muted">Previous record</span>
            <span dir="auto" className="mt-1 block wrap-long text-ink transition-colors group-hover:text-accent">
              {prev.index} {prev.title}
            </span>
          </Link>
        ) : (
          <span aria-hidden="true" />
        )}

        <Link
          href="/projects"
          className="tap link-dotted text-caption text-ink-muted transition-colors hover:text-ink"
        >
          Register index
        </Link>

        {next ? (
          <Link
            href={`/projects/${next.slug}`}
            className="group max-w-brief text-small text-ink-secondary transition-colors hover:text-accent sm:text-right"
          >
            <span className="block text-caption text-ink-muted">Next record</span>
            <span dir="auto" className="mt-1 block wrap-long text-ink transition-colors group-hover:text-accent">
              {next.index} {next.title}
            </span>
          </Link>
        ) : (
          <span aria-hidden="true" />
        )}
      </nav>
    </footer>
  );
}
