import type { ReactNode } from "react";
import Link from "next/link";
import type { WritingBlock } from "@/content/writing";
import { Annotated, MarginalNote } from "@/components/bits/MarginalNote";
import type { ArticleAnnotations, SectionMarks } from "./annotations";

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
    const className = "link-dotted";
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

/**
 * A paragraph's text with the author's marks: the ring around a value the
 * piece measured, the underline under the sentence it stands behind. Each
 * phrase is used once, at its first occurrence; the text between marks keeps
 * its links and its endnote references.
 */
function renderMarked(
  text: string,
  marks: SectionMarks | undefined,
  seen: Set<number>,
): ReactNode {
  const targets: Array<{ phrase: string; kind: "ring" | "underline" }> = [
    ...(marks?.rings ?? []).map((phrase) => ({ phrase, kind: "ring" as const })),
    ...(marks?.underlines ?? []).map((phrase) => ({ phrase, kind: "underline" as const })),
  ].filter((target) => text.includes(target.phrase));

  if (targets.length === 0) return renderInline(text, seen);

  const out: ReactNode[] = [];
  let rest = text;
  let counter = 0;
  while (rest.length > 0) {
    let earliest = -1;
    let hit: { phrase: string; kind: "ring" | "underline" } | null = null;
    for (const target of targets) {
      const at = rest.indexOf(target.phrase);
      if (at >= 0 && (earliest < 0 || at < earliest)) {
        earliest = at;
        hit = target;
      }
    }
    if (!hit || earliest < 0) {
      out.push(renderInline(rest, seen));
      break;
    }
    if (earliest > 0) out.push(renderInline(rest.slice(0, earliest), seen));
    out.push(
      <Annotated key={`mark-${counter}`} mark={hit.kind}>
        {hit.phrase}
      </Annotated>,
    );
    counter += 1;
    rest = rest.slice(earliest + hit.phrase.length);
  }
  return out;
}

type Group = {
  key: string;
  heading?: string;
  id?: string;
  blocks: WritingBlock[];
};

function groupBlocks(blocks: WritingBlock[]): Group[] {
  const groups: Group[] = [{ key: "_lede", blocks: [] }];
  for (const block of blocks) {
    if (block.type === "heading") {
      groups.push({
        key: headingId(block.text),
        heading: block.text,
        id: headingId(block.text),
        blocks: [],
      });
    } else {
      groups[groups.length - 1].blocks.push(block);
    }
  }
  return groups;
}

export function ArticleBody({
  blocks,
  annotations,
}: {
  blocks: WritingBlock[];
  annotations?: ArticleAnnotations;
}) {
  const seen = new Set<number>();
  const groups = groupBlocks(blocks);
  let sectionNo = 0;

  return (
    <div className="gal-register">
      {groups.map((group) => {
        const marks = annotations?.marks?.[group.key];
        const aside = group.blocks.find((block) => block.type === "aside");
        const note =
          annotations?.notes?.[group.key] ??
          (aside && aside.type === "aside" ? renderInline(aside.text, seen) : undefined);
        const headingNo = group.heading ? ++sectionNo : 0;

        const content = (
          <div className="gal-prose text-body text-ink-secondary">
            {group.heading && (
              <h2
                id={group.id}
                className="mt-16 mb-4 flex scroll-mt-24 items-baseline gap-4"
              >
                <span
                  aria-hidden="true"
                  className="text-caption tabular-nums text-ink-secondary"
                >
                  {String(headingNo).padStart(2, "0")}
                </span>
                <span dir="auto" className="display wrap-long text-heading text-ink">
                  {group.heading}
                </span>
              </h2>
            )}
            {group.blocks.map((block, i) => {
              switch (block.type) {
                case "paragraph": {
                  const isLede =
                    group.key === "_lede" &&
                    !group.blocks.slice(0, i).some((entry) => entry.type === "paragraph");
                  return (
                    <p
                      key={i}
                      dir="auto"
                      className={isLede ? "lede wrap-long text-title text-ink" : "wrap-long"}
                    >
                      {renderMarked(block.text, marks, seen)}
                    </p>
                  );
                }

                case "heading":
                  return null;

                case "quote":
                  return (
                    <blockquote
                      key={i}
                      className="page-plate my-8 border-y border-rule py-8 pl-8 pr-8"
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
                  return note ? null : (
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
                      {/* eslint-disable-next-line @next/next/no-img-element */}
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

        return (
          <section
            key={group.key}
            className="gal-section"
            aria-labelledby={group.id}
          >
            {note ? <MarginalNote note={note}>{content}</MarginalNote> : content}
          </section>
        );
      })}
    </div>
  );
}
