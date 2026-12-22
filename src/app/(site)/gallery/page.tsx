import Link from "next/link";
import { metadataFor } from "@/content/site";
import { writingEntries } from "@/content/writing";
import { books, libraryPage, sectionLabels, sectionOrder } from "@/content/library";
import { buildSearchRecords, searchWriting } from "@/lib/writing-search";
import { filterBooks } from "@/lib/gallery-search";
import { loadGalleryPhotographs } from "@/content/vault";
import { GallerySearch } from "@/components/gallery/GallerySearch";
import { GalleryCards } from "@/components/gallery/GalleryCards";
import { LiminalCanvas } from "@/components/gallery/LiminalCanvas";
import { Bookshelf } from "@/components/library/Bookshelf";
import { EmptyShelf } from "@/components/library/EmptyShelf";
import { MeshField } from "@/components/shell/MeshField";
import { siteConfig } from "@/content/site";
import { foldText } from "@/lib/writing-search";
import "@/components/library/bookshelf.css";
import { Revised } from "@/components/Revised";
import { routeRevised } from "@/lib/updated";

export const instant = false;

/**
 * The cabinet.
 *
 * One page holds the writing and the shelf it sits beside: the search covers
 * both, the writing cards filter by their own subjects, and the bookshelf is
 * a panel of the same page rather than a second address. The filter runs on
 * the server so `?q=` and `?tag=` work with JavaScript off, exactly as the
 * writing index did.
 */

type GallerySearchParams = { q?: string | string[]; tag?: string | string[] };

function readableParam(params: GallerySearchParams, key: "q" | "tag"): string {
  const raw = params[key];
  const value = Array.isArray(raw) ? raw[0] : raw;
  return typeof value === "string" ? value : "";
}

export default async function GalleryPage({
  searchParams,
}: {
  searchParams: Promise<GallerySearchParams>;
}) {
  const params = await searchParams;
  const query = readableParam(params, "q");
  const tag = readableParam(params, "tag");

  const records = buildSearchRecords(writingEntries);
  // The tag is one of the writing entries' own subjects; a book has no tags
  // and gets none, so the tag filter scopes the cards and the shelf keeps its
  // two sections as its native division.
  const tagHits = searchWriting(records, query).filter((hit) =>
    tag ? foldText(hit.record.topic) === foldText(tag) : true,
  );
  const shelfBooks = filterBooks(books, query);
  const tags = Array.from(new Set(writingEntries.map((entry) => entry.topic)));
  const photographs = loadGalleryPhotographs();
  const instagram = siteConfig.links.find((link) => link.label === "Instagram");

  return (
    <div data-page="gallery" className="mx-auto max-w-page px-4 py-16 md:px-8">
      <MeshField variant="gallery" />
      <header>
        <h1 className="display text-mega page-ink">Gallery</h1>
        <p className="mt-4 max-w-measure text-body text-ink-secondary">
          The writing and the shelf it sits beside, in one cabinet. A piece
          appears when it is finished; a book stands on the shelf with an open
          slot for its review.
        </p>
      </header>

      <div className="page-plate mt-8 p-4 md:p-8">
        <GallerySearch query={query} tag={tag} />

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
              ? `${tagHits.length} of ${records.length} ${records.length === 1 ? "entry" : "entries"} match.`
              : `${records.length} ${records.length === 1 ? "entry" : "entries"} in the cabinet.`}
          </span>
          {tag && <span>Tagged {tag}.</span>}
        </p>
      </div>

      <div className="mt-16 grid gap-16 lg:grid-cols-12">
        <section aria-label="Writing" className="lg:col-span-7">
          <h2 className="sr-only">Writing</h2>
          <GalleryCards hits={tagHits} />
        </section>

        {/* The Library, as a panel of this page — the shelf keeps its case,
            its sections and its open review slots, and the search narrows it
            with everything else. */}
        <section
          aria-labelledby="library-heading"
          id="library"
          className="page-plate scroll-mt-24 border border-rule p-4 md:p-8 lg:col-span-5"
        >
          <h2 id="library-heading" className="display text-heading page-ink">
            Library
          </h2>
          <p className="mt-4 max-w-measure text-small text-ink-secondary">
            {libraryPage.lede}
          </p>

          <div className="mt-8">
            {shelfBooks.length > 0 ? (
              <Bookshelf books={shelfBooks} sections={sectionOrder.map((id) => ({ id, label: sectionLabels[id] }))} />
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
              <EmptyShelf />
            )}
          </div>

          <p className="mt-4 flex flex-wrap items-baseline justify-between gap-4 border-t border-rule pt-2 text-caption text-ink-muted">
            <span>{libraryPage.shelf.order}</span>
            <span className="font-mono tabular-nums">
              {shelfBooks.length} {shelfBooks.length === 1 ? "book" : "books"}
            </span>
          </p>
        </section>
      </div>

      {/* The photographs: his picks, filed under vault/gallery/. Until they
          arrive the frame says so — nothing scraped from anywhere, no stand-in
          image, no invented caption. */}
      <section aria-labelledby="photographs-heading" className="page-section mt-16 pt-8">
        <h2 id="photographs-heading" className="display sw-arrive text-heading text-ink scroll-mt-24">
          Photographs
        </h2>
        <p className="mt-4 max-w-measure text-small text-ink-secondary">
          The liminal photographs he keeps picking out — the frame holds a
          larger canvas, and the canvas pans.
        </p>
        {photographs.length > 0 ? (
          <div className="mt-8">
            <LiminalCanvas photographs={photographs} />
          </div>
        ) : (
          <div className="mt-8 border border-dashed border-rule-strong p-8">
            <p className="max-w-brief text-small text-ink-secondary">
              The photographs arrive when the picks are made.
            </p>
            {instagram && (
              <a
                href={instagram.href}
                target="_blank"
                rel="noreferrer"
                className="link-dotted page-link tap mt-4 inline-block break-all text-small text-ink underline decoration-rule-strong underline-offset-4 transition-colors"
              >
                <bdi>{instagram.value}</bdi>
              </a>
            )}
          </div>
        )}
      </section>

      {/* Curations — the taste ledger: channels he follows, films he likes.
          The lists are his to supply; the slots say so. */}
      <section aria-labelledby="curations-heading" className="page-section mt-16 pt-8">
        <h2 id="curations-heading" className="display sw-arrive text-heading text-ink">
          Curations
        </h2>
        <div className="mt-8 grid gap-8 md:grid-cols-2">
          <div className="border border-dashed border-rule-strong p-8">
            <p className="text-title text-ink">Channels I follow</p>
            <p className="mt-4 max-w-brief text-small text-ink-secondary">
              The list lands here when it is written.
            </p>
          </div>
          <div className="border border-dashed border-rule-strong p-8">
            <p className="text-title text-ink">Films I like</p>
            <p className="mt-4 max-w-brief text-small text-ink-secondary">
              The list lands here when it is written.
            </p>
          </div>
        </div>
      </section>

      <p className="page-rule mt-16 border-t pt-8 text-small text-ink-secondary">
        Reading as a habit sits with the cube, the guitar and the radio on the{" "}
        <Link href="/explorations" className="link-dotted page-link page-ink-hover tap text-ink">
          explorations
        </Link>{" "}
        page.
      </p>

      <div className="mt-4">
        <Revised iso={routeRevised("/gallery")} />
      </div>
    </div>
  );
}
