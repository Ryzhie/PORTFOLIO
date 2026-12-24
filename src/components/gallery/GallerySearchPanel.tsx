"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { foldText, searchWriting, type SearchRecord } from "@/lib/search-text";
import { filterBooks } from "@/lib/gallery-search";
import type { Book } from "@/content/library";
import type { ShelfSection } from "@/components/library/Bookshelf";
import { Bookshelf } from "@/components/library/Bookshelf";
import { CompleteShelfLandingPage } from "@/components/library/CompleteShelfLandingPage";
import { GalleryCards } from "@/components/gallery/GalleryCards";
import type { ReactNode } from "react";
import "@/components/writing/WritingSearch.css";
import "@/components/gallery/gallery.css";

/**
 * The gallery's one search panel: the cabinet, the count, the writing
 * register and the shelf — all from one state.
 *
 * The index itself is not computed here. The page ships the records it
 * precomputed from the vault (one parse per process, the same records the
 * server's own render filters), so a commit filters the browser's copy and
 * paints without a round trip. The server render of this panel answers the
 * same query the same way, which is what keeps `?q=` and `?tag=` working with
 * JavaScript off — a shared link or a no-script form submit reads the
 * identical results, computed from the identical records.
 *
 * The browser therefore holds the searchable text of the pieces — the body
 * runs and the reviews — which is exactly what the record pages print. Nothing
 * is invented for the index: it is the archive's own words, folded the way the
 * search folds them.
 *
 * The commit rules are the ones the audit verified and this panel keeps:
 * one commit per final value — 160ms of quiet, and a value superseded inside
 * the window never commits — and the results ride a transition, so the
 * last-started render is the one that lands and stale results are cancelled
 * rather than painted in order. The URL still carries the query and the tag
 * (a filtered view survives a shared link); it is updated where the results
 * commit, without a navigation.
 */
const COMMIT_DELAY = 160;

export function GallerySearchPanel({
  records,
  books,
  sections,
  initialQuery,
  initialTag,
  libraryLede,
  shelfOrder,
  emptyShelf,
}: {
  records: SearchRecord[];
  books: Book[];
  sections: ShelfSection[];
  initialQuery: string;
  initialTag: string;
  libraryLede: string;
  shelfOrder: string;
  emptyShelf: ReactNode;
}) {
  const [value, setValue] = useState(initialQuery);
  const [query, setQuery] = useState(initialQuery);
  const [, startTransition] = useTransition();
  const timer = useRef<number | null>(null);
  const requested = useRef(initialQuery);
  const inputRef = useRef<HTMLInputElement>(null);
  const fieldId = useId();
  const hintId = `${fieldId}-hint`;
  const tag = initialTag;

  const searching = query.trim().length > 0;

  /* The results are a pure function of the committed query and the tag, over
     the shipped records and the shelf: the same call the server render makes,
     so the painted answer cannot disagree with the served one. */
  const hits = useMemo(() => {
    const found = searchWriting(records, query);
    return tag ? found.filter((hit) => foldText(hit.record.topic) === foldText(tag)) : found;
  }, [records, query, tag]);
  const shelfBooks = useMemo(() => filterBooks(books, query), [books, query]);
  const tags = useMemo(
    () => Array.from(new Set(records.map((record) => record.topic))),
    [records]
  );

  const go = useCallback(
    (term: string) => {
      if (timer.current) {
        window.clearTimeout(timer.current);
        timer.current = null;
      }
      if (term === requested.current) return;
      requested.current = term;
      startTransition(() => {
        setQuery(term);
        const params = new URLSearchParams();
        if (term) params.set("q", term);
        if (tag) params.set("tag", tag);
        const qs = params.toString();
        window.history.replaceState(null, "", qs ? `/gallery?${qs}` : "/gallery");
      });
    },
    [tag]
  );

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    []
  );

  function clear() {
    if (timer.current) window.clearTimeout(timer.current);
    setValue("");
    go("");
    inputRef.current?.focus();
  }

  return (
    <>
      <section
        aria-label="Search the gallery"
        className="page-plate page-section mt-16 p-4 md:p-8"
      >
        <form
          role="search"
          action="/gallery"
          method="get"
          onSubmit={(event) => {
            event.preventDefault();
            go(value.trim());
          }}
        >
          <label htmlFor={fieldId} className="block text-small text-ink">
            Search the gallery
          </label>

          <div className="relative mt-2">
            <input
              ref={inputRef}
              id={fieldId}
              name="q"
              type="search"
              value={value}
              onChange={(event) => {
                const next = event.target.value;
                setValue(next);
                if (timer.current) window.clearTimeout(timer.current);
                timer.current = window.setTimeout(() => go(next.trim()), COMMIT_DELAY);
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape" && value) {
                  event.preventDefault();
                  clear();
                }
              }}
              autoComplete="off"
              spellCheck={false}
              enterKeyHint="search"
              aria-describedby={hintId}
              placeholder="Try “Feynman” or “Arch”"
              className="gal-field text-body"
            />

            {searching && (
              <a
                href="/gallery"
                onClick={(event) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                  event.preventDefault();
                  clear();
                }}
                className="page-ink-hover absolute inset-y-2 right-2 flex items-center rounded-card px-2 text-caption text-ink underline decoration-rule-strong underline-offset-4 transition-colors"
              >
                Clear
              </a>
            )}
          </div>
          <p id={hintId} className="sr-only">
            One search covers the writing and the books on the shelf.
          </p>
        </form>

        {tags.length > 0 && (
          <nav aria-label="Filter by subject" className="mt-4 flex flex-wrap gap-2">
            {tags.map((topic) => {
              const active = tag ? foldText(tag) === foldText(topic) : false;
              const params = new URLSearchParams();
              if (query) params.set("q", query);
              if (!active) params.set("tag", topic);
              const qs = params.toString();
              return (
                <Link
                  key={topic}
                  href={qs ? `/gallery?${qs}` : "/gallery"}
                  prefetch={false}
                  aria-current={active ? "true" : undefined}
                  className={`tap min-h-11 rounded-card border px-4 py-2 text-small transition-colors ${
                    active
                      ? "page-edge border-2 bg-surface text-ink"
                      : "border-rule bg-surface text-ink-secondary hover:border-rule-strong hover:text-ink"
                  }`}
                >
                  {topic}
                </Link>
              );
            })}
          </nav>
        )}

        <p className="mt-4 flex flex-wrap items-baseline justify-between gap-4 text-caption text-ink-muted">
          <span>
            {query.trim()
              ? `${hits.length} of ${records.length} ${records.length === 1 ? "entry" : "entries"} match.`
              : `${records.length} ${records.length === 1 ? "entry" : "entries"} in the cabinet.`}
          </span>
          {tag && <span>Tagged {tag}.</span>}
        </p>
      </section>

      <section aria-label="Writing" className="mt-16">
        <h2 className="sr-only">Writing</h2>
        <GalleryCards
          hits={hits}
          total={records.length}
          filtered={searching || tag.trim().length > 0}
        />
      </section>

      {/* The Library, as the second register of this page — its rows keep the
          shelf's sections and open review slots, and the search narrows it
          with everything else. */}
      <section
        aria-labelledby="library-heading"
        id="library"
        className="mt-16 scroll-mt-24"
      >
        <h2 id="library-heading" className="display text-heading page-ink">
          Library
        </h2>
        <p className="mt-2 max-w-measure text-small text-ink-secondary">
          {libraryLede}
        </p>

        {/* The Working Volumes shelf: the section's one 3D anchor. Its seven
            volumes are the piece's own authored study — the reading register
            below stays his, with its open review slots — so the plate carries
            the study's own name and nothing is filed in his name. */}
        <div className="mt-8">
          <h3 className="display text-title text-ink">Working Volumes</h3>
          <p className="mt-2 max-w-brief text-small text-ink-secondary">
            Seven field guides for making, kept as the interactive study they
            were drawn as — beside the reading register, not on it.
          </p>
          <div className="lib-shelf-plate mt-4">
            <CompleteShelfLandingPage
              className="lib-shelf-frame"
              style={{ width: "100%", height: "100%" }}
            />
          </div>
          <p className="mt-4 flex flex-wrap items-baseline justify-between gap-4 text-caption text-ink-muted">
            <span>Interactive shelf · runs while it is in view</span>
            <span className="font-mono tabular-nums">Seven volumes</span>
          </p>
        </div>

        <div className="mt-8">
          {shelfBooks.length > 0 ? (
            <Bookshelf books={shelfBooks} sections={sections} />
          ) : books.length > 0 ? (
            <p className="text-small text-ink-secondary">
              No book on the shelf mentions that. The shelf holds{" "}
              {books.length} {books.length === 1 ? "book" : "books"};{" "}
              <Link href="/gallery" className="link-dotted page-link text-ink">
                clear the search
              </Link>{" "}
              to see all of it.
            </p>
          ) : (
            emptyShelf
          )}
        </div>

        <p className="mt-4 flex flex-wrap items-baseline justify-between gap-4 border-t border-rule pt-2 text-caption text-ink-muted">
          <span>{shelfOrder}</span>
          <span className="font-mono tabular-nums">
            {shelfBooks.length} {shelfBooks.length === 1 ? "book" : "books"}
          </span>
        </p>
      </section>
    </>
  );
}
