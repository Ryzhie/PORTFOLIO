import type { WritingNote } from "@/content/writing";

export function ArticleNotes({ notes }: { notes: WritingNote[] }) {
  if (notes.length === 0) return null;

  return (
    <section
      id="notes"
      aria-labelledby="notes-heading"
      className="mt-16 max-w-[64ch] scroll-mt-24 border-t border-rule pt-8"
    >
      <h2 id="notes-heading" className="text-[15px] text-ink">
        Notes
      </h2>

      <ol className="mt-6 space-y-6">
        {notes.map((note) => (
          <li
            key={note.id}
            id={`note-${note.id}`}
            className="grid scroll-mt-24 grid-cols-[1.75rem_1fr] gap-1 text-[15px] leading-[1.7] text-ink-secondary"
          >
            <span className="pt-[0.1em] font-mono text-[12px] text-accent">
              {note.id}
            </span>
            <div>
              <p>{note.text}</p>
              <a
                href={`#ref-${note.id}`}
                className="mt-2 inline-block text-[12px] text-ink-secondary underline decoration-rule-strong underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
              >
                Return to the text
              </a>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
