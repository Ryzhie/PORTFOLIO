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
    <footer className="mt-12 border-t border-rule pt-5 md:mt-16">
      <p className="text-center font-mono text-[9px] uppercase tracking-[0.18em] text-ink-muted">
        — End of record {entry.index} —
      </p>
      <nav
        aria-label="Other records"
        className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
      >
        {prev ? (
          <Link
            href={`/projects/${prev.slug}`}
            className="link-dotted font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted transition-colors hover:text-ink"
          >
            ← {prev.index} {prev.title}
          </Link>
        ) : (
          <span aria-hidden="true" />
        )}
        <Link
          href="/projects"
          className="link-dotted font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted transition-colors hover:text-ink"
        >
          Register index
        </Link>
        {next ? (
          <Link
            href={`/projects/${next.slug}`}
            className="link-dotted font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted transition-colors hover:text-ink"
          >
            {next.index} {next.title} →
          </Link>
        ) : (
          <span aria-hidden="true" />
        )}
      </nav>
    </footer>
  );
}
