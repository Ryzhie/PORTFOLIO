import type { ShelfEntry } from "@/content/hobbies";
import { reading } from "@/content/hobbies";

/**
 * The shelf. With entries it is a list of what was read and what it left
 * behind; with none it is an honest empty state rather than a row of blank
 * spines, because a shelf of invented titles would be worse than a bare one.
 */
export function ReadingShelf({ entries }: { entries: ShelfEntry[] }) {
  if (entries.length === 0) {
    return (
      <div className="ticket-card flex flex-col justify-between gap-16 p-8">
        <div>
          <p className="text-title text-ink">{reading.shelf.heading}</p>
          <p className="mt-4 max-w-measure text-small text-ink-secondary">
            {reading.shelf.body}
          </p>
        </div>
        <div>
          <div className="h-px w-full bg-rule-strong" />
          <div className="mt-2 flex items-baseline justify-between gap-4 text-caption text-ink-muted">
            <span>{reading.shelf.waiting}</span>
            <span className="font-mono tabular-nums">0 titles</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="ticket-card">
      <ol>
        {entries.map((entry) => (
          <li key={entry.title} className="border-b border-rule p-4 last:border-b-0">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-title text-ink">{entry.title}</p>
              <p className="font-mono text-caption text-ink-muted">{entry.finished}</p>
            </div>
            <p className="mt-2 text-caption text-ink-secondary">{entry.author}</p>
            <p className="mt-2 max-w-measure text-small text-ink-secondary">{entry.note}</p>
          </li>
        ))}
      </ol>
      <div className="h-px w-full bg-rule-strong" />
    </div>
  );
}
