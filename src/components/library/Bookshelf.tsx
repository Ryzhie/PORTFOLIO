"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Book, BookSection } from "@/content/library";
import { HalftoneScan } from "@/components/certificate/HalftoneScan";
import { spineShape } from "./shelf";

/** How many books fit on one shelf before a new shelf is added under it. */
const PER_SHELF = 6;

/**
 * What the page is without scripting: every review in full, in order, with the
 * shelf and its controls gone. The closed books are hidden by a stylesheet rule
 * rather than the `hidden` attribute, because a `hidden` attribute is the one
 * thing a later stylesheet cannot reliably reopen; this block is read by the
 * parser only when scripting is off, and it puts the whole list back.
 */
const NO_SCRIPT_CSS = `
.lib-case, .lib-book__top { display: none !important; }
.lib-plates { margin-top: 0 !important; perspective: none !important; }
.lib-plates article[data-out="false"] { display: block !important; }
.lib-plates article[data-out="false"] + article[data-out="false"] { margin-top: 16px; }
`;

function shelvesOf(books: Book[]): Book[][] {
  const shelves: Book[][] = [];
  for (let index = 0; index < books.length; index += PER_SHELF) {
    shelves.push(books.slice(index, index + PER_SHELF));
  }
  return shelves;
}

export type ShelfSection = { id: BookSection; label: string };

/**
 * The shelf, and the book that comes off it.
 *
 * The shelf is filed under the sections the page hands in, in their order;
 * a section with no books takes no space. A book is a real button: it carries
 * the title as its name, it answers the keyboard, and the 3D is presentation
 * only. The reviews are in the server HTML in full, each one inside its own
 * article, so with JavaScript off the page is a readable list of books and
 * reviews instead of a shelf that never arrives. An entry whose review has not
 * been written says so in its plate, in the same open slot the empty shelf uses.
 *
 * Only one book is out at a time. Opening one pulls its spine forward, and the
 * spread lands under the shelf with focus on the review.
 */
export function Bookshelf({
  books,
  sections,
}: {
  books: Book[];
  sections: ShelfSection[];
}) {
  const [open, setOpen] = useState<string | null>(null);
  const spineNodes = useRef(new Map<string, HTMLButtonElement>());
  const plateNodes = useRef(new Map<string, HTMLElement>());
  const caseNodes = useRef(new Map<BookSection, HTMLDivElement>());

  const closeBook = useCallback((slug: string) => {
    setOpen(null);
    spineNodes.current.get(slug)?.focus();
  }, []);

  const openBook = (slug: string, section: BookSection) => {
    setOpen(slug);
    window.requestAnimationFrame(() => {
      // Focus lands in the review. On a wide screen the page comes back to the
      // shelf, so the book is seen leaving it; on a phone the shelf is a tall
      // stack and the book itself is what the reader asked for.
      const plate = plateNodes.current.get(slug);
      plate?.focus({ preventScroll: true });
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const stacked = window.matchMedia("(max-width: 759px)").matches;
      const target = stacked ? plate : caseNodes.current.get(section);
      target?.scrollIntoView({ block: "start", behavior: reduced ? "auto" : "smooth" });
    });
  };

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeBook(open);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, closeBook]);

  /* A link can name a book directly — an essay's wikilink resolves to
     `/gallery#book-<slug>`, the shelf's own address before the restructure.
     On arrival the plate opens and comes into view, so the link lands on the
     book it named rather than on a closed shelf. */
  useEffect(() => {
    const slug = window.location.hash.replace(/^#book-/, "");
    if (!slug) return;
    const book = books.find((entry) => entry.slug === slug);
    if (book) openBook(slug, book.section);
    // The shelf is mounted once per page view; the hash is read on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const groups = sections
    .map((section) => ({
      ...section,
      books: books.filter((book) => book.section === section.id),
    }))
    .filter((group) => group.books.length > 0);

  return (
    <div className="lib">
      <noscript dangerouslySetInnerHTML={{ __html: `<style>${NO_SCRIPT_CSS}</style>` }} />
      {groups.map((group) => (
        <section key={group.id} className="lib-section" aria-labelledby={`shelf-${group.id}`}>
          <h2 id={`shelf-${group.id}`} className="lib-section__heading text-title text-ink">
            {group.label}
          </h2>
          <div
            className="lib-case"
            ref={(node) => {
              if (node) caseNodes.current.set(group.id, node);
              else caseNodes.current.delete(group.id);
            }}
          >
            {shelvesOf(group.books).map((shelf, shelfIndex) => (
              <div key={shelfIndex} className="lib-row" data-out={open ? "true" : "false"}>
                <span className="lib-board hw-panel" aria-hidden="true" />
                {shelf.map((book) => {
                  const isOpen = open === book.slug;
                  const shape = spineShape(book);
                  return (
                    <button
                      key={book.slug}
                      ref={(node) => {
                        if (node) spineNodes.current.set(book.slug, node);
                        else spineNodes.current.delete(book.slug);
                      }}
                      type="button"
                      className="lib-spine"
                      data-out={isOpen ? "true" : "false"}
                      aria-expanded={isOpen}
                      aria-controls={`book-${book.slug}`}
                      onClick={() =>
                        isOpen ? closeBook(book.slug) : openBook(book.slug, book.section)
                      }
                      style={
                        {
                          "--spine-w": `${shape.width}px`,
                          "--spine-h": `${shape.height}px`,
                          "--spine-colour": book.cover?.colour,
                        } as React.CSSProperties
                      }
                    >
                      {book.cover?.colour ? (
                        <span className="lib-spine__band" aria-hidden="true" />
                      ) : null}
                      <span className="lib-spine__text">
                        <span className="lib-spine__title text-small" dir="auto">
                          {book.title}
                        </span>
                        <span className="lib-spine__author text-caption" dir="auto">
                          {book.author}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>

          <div className="lib-plates">
            {group.books.map((book) => {
              const isOpen = open === book.slug;
              return (
                <article
                  key={book.slug}
                  id={`book-${book.slug}`}
                  ref={(node) => {
                    if (node) plateNodes.current.set(book.slug, node);
                    else plateNodes.current.delete(book.slug);
                  }}
                  className="lib-book"
                  data-out={isOpen ? "true" : "false"}
                  tabIndex={-1}
                  aria-labelledby={`book-${book.slug}-title`}
                >
                  <div className="lib-book__top">
                    <button
                      type="button"
                      className="tap link-dotted text-caption text-ink-secondary"
                      onClick={() => closeBook(book.slug)}
                    >
                      Back to the shelf
                    </button>
                  </div>

                  <div className="lib-book__spread">
                    <div className="lib-book__cover">
                      {book.cover ? (
                        // A cover fetched from Open Library, printed through the
                        // same halftone plate the certificate scans use. The
                        // image is in the server HTML, so without scripting the
                        // cover is still there. Decorative: the entry's name is
                        // the title, so the plate prints with an empty alt.
                        <HalftoneScan
                          src={book.cover.src}
                          alt=""
                          aspect="2/3"
                          className="lib-book__plate"
                        />
                      ) : null}
                      <h3
                        id={`book-${book.slug}-title`}
                        dir="auto"
                        className="display wrap-long text-heading text-ink"
                      >
                        {book.title}
                      </h3>
                      <div>
                        <p dir="auto" className="wrap-long text-small text-ink-secondary">
                          {book.author}
                        </p>
                        {book.read ? (
                          <p className="mt-2 font-mono text-caption text-ink-muted">{book.read}</p>
                        ) : null}
                        {book.about ? (
                          <p
                            dir="auto"
                            className="wrap-long mt-4 text-small text-ink-muted"
                          >
                            {book.about}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="lib-book__page">
                      {book.review ? (
                        book.review.map((paragraph, index) => (
                          <p
                            key={index}
                            dir="auto"
                            className="wrap-long text-body text-ink-secondary"
                          >
                            {paragraph}
                          </p>
                        ))
                      ) : (
                        <div className="lib-book__slot">
                          <p className="font-mono text-caption tracking-wide text-ink-muted">
                            Review not on file
                          </p>
                          <p dir="auto" className="wrap-long text-body text-ink-secondary">
                            Why it&rsquo;s on the shelf and what I took from it — the review
                            lands here when it&rsquo;s written.
                          </p>
                        </div>
                      )}

                      {book.links && book.links.length > 0 ? (
                        <ul className="lib-book__links">
                          {book.links.map((link) => (
                            <li key={link.href}>
                              {link.href.startsWith("/") ? (
                                <Link
                                  href={link.href}
                                  className="link-dotted wrap-long text-small text-ink"
                                >
                                  {link.label}
                                </Link>
                              ) : (
                                <a
                                  href={link.href}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="link-dotted wrap-long text-small text-ink"
                                >
                                  {link.label}
                                </a>
                              )}
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
