import type { ReactNode } from "react";
import type { WritingBlock } from "@/content/writing";

export function headingId(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Renders `[^n]` as a superscript link to the matching endnote. The first
 * reference to a note carries the anchor the note links back to.
 */
function renderInline(text: string, seen: Set<number>): ReactNode {
  return text.split(/(\[\^\d+\])/g).map((part, i) => {
    const match = /^\[\^(\d+)\]$/.exec(part);
    if (!match) return part;

    const id = Number(match[1]);
    const isFirst = !seen.has(id);
    if (isFirst) seen.add(id);

    return (
      <sup key={`note-ref-${id}-${i}`} className="align-super">
        <a
          href={`#note-${id}`}
          id={isFirst ? `ref-${id}` : undefined}
          aria-label={`Note ${id}`}
          className="ml-0.5 scroll-mt-28 font-mono text-[0.62em] text-accent no-underline hover:underline"
        >
          {id}
        </a>
      </sup>
    );
  });
}

export function ArticleBody({ blocks }: { blocks: WritingBlock[] }) {
  const seen = new Set<number>();
  let section = 0;
  let paragraph = 0;

  return (
    <div className="max-w-[64ch] text-[18px] leading-[1.72] text-ink-secondary">
      {blocks.map((block, i) => {
        switch (block.type) {
          case "paragraph": {
            const isLede = paragraph === 0;
            paragraph += 1;
            return (
              <p
                key={i}
                className={
                  isLede
                    ? "text-[20px] leading-[1.62] text-ink md:first-letter:float-left md:first-letter:mr-0 md:first-letter:mt-1 md:first-letter:font-display md:first-letter:text-[3.1em] md:first-letter:font-medium md:first-letter:leading-[0.78] md:first-letter:text-ink"
                    : "mt-6"
                }
              >
                {renderInline(block.text, seen)}
              </p>
            );
          }

          case "heading": {
            section += 1;
            return (
              <h2
                key={i}
                id={headingId(block.text)}
                className="mt-14 mb-5 flex scroll-mt-24 items-baseline gap-3"
              >
                <span
                  aria-hidden="true"
                  className="text-[12px] tabular-nums text-ink-secondary"
                >
                  {String(section).padStart(2, "0")}
                </span>
                <span className="display text-[26px] text-ink">
                  {block.text}
                </span>
              </h2>
            );
          }

          case "quote":
            return (
              <blockquote key={i} className="my-11 border-y border-rule py-7">
                <p className="display text-[26px] leading-[1.3] text-ink">
                  {block.text}
                </p>
                {block.attribution && (
                  <footer className="mt-3 text-[12px] text-ink-secondary">
                    {block.attribution}
                  </footer>
                )}
              </blockquote>
            );

          case "aside":
            return (
              <aside
                key={i}
                className="my-9 border-l border-rule-strong pl-5 text-[15px] leading-[1.7] text-ink-secondary"
              >
                {renderInline(block.text, seen)}
              </aside>
            );

          case "list":
            return (
              <ul key={i} className="my-6 space-y-3">
                {block.items.map((item, j) => (
                  <li key={j} className="flex gap-3.5">
                    <span
                      aria-hidden="true"
                      className="mt-[0.85em] h-px w-3.5 shrink-0 bg-rule-strong"
                    />
                    <span>{renderInline(item, seen)}</span>
                  </li>
                ))}
              </ul>
            );

          default:
            return null;
        }
      })}
    </div>
  );
}
