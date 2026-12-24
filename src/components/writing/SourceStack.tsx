import Link from "next/link";
import "./SourceStack.css";

function renderNoteText(text: string) {
  return text.split(/(\[[^\]]+\]\([^)]+\))/g).map((part, i) => {
    const match = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    if (!match) return part;
    const [, label, href] = match;
    const className = "link-dotted";
    return href.startsWith("/") ? (
      <Link key={`note-link-${i}`} href={href} className={className}>
        {label}
      </Link>
    ) : (
      <a
        key={`note-link-${i}`}
        href={href}
        rel="noreferrer"
        target="_blank"
        className={className}
      >
        {label}
      </a>
    );
  });
}

export interface SourceItem {
  /** Position in the set. The label is a count, so it is a real sequence. */
  id: number;
  /** The note or citation itself. Always rendered; never truncated in markup. */
  text: string;
  /** Where the claim came from, when there is somewhere to point at. */
  source?: {
    label: string;
    /** Absent means there is no address to open: render the label as text. */
    href?: string;
  };
}

/**
 * The endnotes, printed complete.
 *
 * Every note is in the server HTML and open at rest — no collapse, no state,
 * nothing hidden behind a control. Each note links back to its first
 * reference in the body.
 */
export function SourceStack({
  items,
  title = "Notes",
}: {
  items: SourceItem[];
  title?: string;
}) {
  if (items.length === 0) return null;

  return (
    <section aria-labelledby="notes-heading" className="gal-notes">
      <h2 id="notes-heading" className="display text-title text-ink">
        {title}
      </h2>
      <ol className="mt-4">
        {items.map((item) => (
          <li key={item.id} id={`note-${item.id}`} className="gal-note scroll-mt-24">
            <span className="font-mono text-caption text-ink-secondary" aria-hidden="true">
              {item.id}
            </span>
            <div>
              <p dir="auto" className="wrap-long text-small text-ink-secondary">
                {renderNoteText(item.text)}
              </p>

              {item.source &&
                (item.source.href ? (
                  <a
                    className="tap gal-note-link text-caption"
                    href={item.source.href}
                    rel="noreferrer"
                    target="_blank"
                  >
                    {item.source.label}
                  </a>
                ) : (
                  <p className="gal-note-link text-caption">{item.source.label}</p>
                ))}

              <a className="tap gal-note-link text-caption" href={`#ref-${item.id}`}>
                Return to the text
              </a>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
