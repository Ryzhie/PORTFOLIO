import Link from "next/link";
import type { Book, BookSection } from "@/content/library";
import "@/components/gallery/gallery.css";

export type ShelfSection = { id: BookSection; label: string };

/**
 * The shelf as rows.
 *
 * Each book is a record on the register: its cover is a small plate pinned to
 * the row, never a gallery, and the review stands where it will be read —
 * printed in full when it exists, and as the honest open slot when it does
 * not. Every row is in the server HTML, so without scripting the shelf is the
 * same list it is with scripting.
 */
export function Bookshelf({
  books,
  sections,
}: {
  books: Book[];
  sections: ShelfSection[];
}) {
  const groups = sections
    .map((section) => ({
      ...section,
      books: books.filter((book) => book.section === section.id),
    }))
    .filter((group) => group.books.length > 0);

  return (
    <div className="lib">
      {groups.map((group) => (
        <section key={group.id} className="lib-section" aria-labelledby={`shelf-${group.id}`}>
          <h3 id={`shelf-${group.id}`} className="display text-title text-ink">
            {group.label}
          </h3>
          <ol className="gal-list gal-list--rail mt-4">
            {group.books.map((book) => (
              <li key={book.slug} id={`book-${book.slug}`} className="gal-row scroll-mt-24">
                <div className="gal-book">
                  <div className="gal-book-head">
                    <span className="gal-cover">
                      {book.cover ? (
                        // The committed Open Library cover, a plate on the row.
                        // Decorative: the entry's name is the title, so the
                        // plate prints with an empty alt.
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={book.cover.src}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          width={96}
                          height={144}
                        />
                      ) : null}
                    </span>
                    <div className="min-w-0">
                      <h4 dir="auto" className="gal-row-title display wrap-long text-title">
                        {book.title}
                      </h4>
                      <p dir="auto" className="mt-1 text-small text-ink-secondary">
                        {book.author}
                      </p>
                      {book.about ? (
                        <p dir="auto" className="mt-2 wrap-long text-small text-ink-muted">
                          {book.about}
                        </p>
                      ) : null}
                      {book.read ? (
                        <p className="mt-2 font-mono text-caption text-ink-muted">{book.read}</p>
                      ) : null}
                      {book.review ? (
                        <div className="mt-4 space-y-4">
                          {book.review.map((paragraph, index) => (
                            <p
                              key={index}
                              dir="auto"
                              className="wrap-long text-small text-ink-secondary"
                            >
                              {paragraph}
                            </p>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-2 font-mono text-caption text-ink-muted">
                          Review not on file
                        </p>
                      )}
                      {book.links && book.links.length > 0 ? (
                        <ul className="mt-4 flex flex-wrap gap-4">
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
                      <p className="gal-book-meta-line mt-2 text-caption text-ink-muted">
                        {book.review ? "reviewed" : "review not on file"}
                        {book.isbn ? `, ${book.isbn}` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="gal-book-meta">
                    <span className="gal-field-label text-caption">
                      {book.review ? "reviewed" : "review not on file"}
                    </span>
                    {book.isbn ? (
                      <span className="gal-field-label text-caption">{book.isbn}</span>
                    ) : null}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
