import type { ReactNode } from "react";
import Link from "next/link";
import type { WritingBlock } from "@/content/writing";

export function headingId(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Renders `[label](href)` links. The vault loader turns `[[note]]` wikilinks
 * into this form after checking the target exists, so a link in the body is
 * always a resolved route or an explicit URL the author typed.
 */
function renderLinks(text: string, keyPrefix: string): ReactNode {
  return text.split(/(\[[^\]]+\]\([^)]+\))/g).map((part, i) => {
    const match = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    if (!match) return part;
    const [, label, href] = match;
    const className =
      "underline decoration-rule-strong underline-offset-4 transition-colors hover:text-accent hover:decoration-accent";
    if (href.startsWith("/")) {
      return (
        <Link key={`${keyPrefix}-link-${i}`} href={href} className={className}>
          {label}
        </Link>
      );
    }
    return (
      <a
        key={`${keyPrefix}-link-${i}`}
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

/**
 * Renders `[^n]` as a superscript link to the matching endnote. The first
 * reference to a note carries the anchor the note links back to.
 */
function renderInline(text: string, seen: Set<number>): ReactNode {
  return text.split(/(\[\^\d+\])/g).map((part, i) => {
    const match = /^\[\^(\d+)\]$/.exec(part);
    if (!match) return renderLinks(part, `text-${i}`);

    const id = Number(match[1]);
    const isFirst = !seen.has(id);
    if (isFirst) seen.add(id);

    return (
      <sup key={`note-ref-${id}-${i}`} className="align-super">
        <a
          href={`#note-${id}`}
          id={isFirst ? `ref-${id}` : undefined}
          aria-label={`Note ${id}`}
          className="page-ink ml-1 scroll-mt-28 font-mono text-caption no-underline hover:underline"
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
    <div className="max-w-measure text-body text-ink-secondary">
      {blocks.map((block, i) => {
        switch (block.type) {
          case "paragraph": {
            const isLede = paragraph === 0;
            paragraph += 1;
            return (
              <p
                key={i}
                dir="auto"
                className={isLede ? "lede wrap-long text-title text-ink" : "mt-6 wrap-long"}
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
                className="mt-16 mb-4 flex scroll-mt-24 items-baseline gap-4"
              >
                <span
                  aria-hidden="true"
                  className="text-caption tabular-nums text-ink-secondary"
                >
                  {String(section).padStart(2, "0")}
                </span>
                <span dir="auto" className="display wrap-long text-heading text-ink">
                  {block.text}
                </span>
              </h2>
            );
          }

          case "quote":
            return (
              /* The pull-quote: the one line worth lifting out of the measure,
                 set in the display face on the page's tinted stock, and on a
                 wide page it breaks the measure into the margin — the way a
                 quote slip is mounted proud of the text block. */
              <blockquote
                key={i}
                className="page-plate my-8 border-y border-rule py-8 pl-8 pr-8 lg:-ml-16 lg:pl-16"
              >
                <p dir="auto" className="display wrap-long text-heading text-ink">
                  {block.text}
                </p>
                {block.attribution && (
                  <footer dir="auto" className="mt-4 text-caption text-ink-secondary">
                    {block.attribution}
                  </footer>
                )}
              </blockquote>
            );

          case "aside":
            return (
              <aside
                key={i}
                dir="auto"
                className="my-8 border-l border-rule-strong pl-4 text-small text-ink-secondary wrap-long"
              >
                {renderInline(block.text, seen)}
              </aside>
            );

          case "list":
            return (
              <ul key={i} className="my-8 space-y-4">
                {block.items.map((item, j) => (
                  <li key={j} className="flex gap-4">
                    <span
                      aria-hidden="true"
                      className="mt-4 h-px w-3.5 shrink-0 bg-rule-strong"
                    />
                    <span dir="auto" className="wrap-long">
                      {renderInline(item, seen)}
                    </span>
                  </li>
                ))}
              </ul>
            );

          case "image":
            return (
              <figure key={i} className="my-8">
                <img
                  src={block.src}
                  alt={block.alt}
                  loading="lazy"
                  decoding="async"
                  className="block h-auto w-full rounded-card border border-rule"
                />
                {block.alt ? (
                  <figcaption
                    dir="auto"
                    className="mt-2 wrap-long text-caption text-ink-muted"
                  >
                    {block.alt}
                  </figcaption>
                ) : null}
              </figure>
            );

          default:
            return null;
        }
      })}
    </div>
  );
}
