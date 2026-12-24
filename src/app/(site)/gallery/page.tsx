import Link from "next/link";
import { metadataFor } from "@/content/site";
import { writingEntries } from "@/content/writing";
import { books, libraryPage, sectionLabels, sectionOrder } from "@/content/library";
import { buildSearchRecords } from "@/lib/writing-search";
import { loadGalleryPhotographs } from "@/content/vault";
import { GallerySearchPanel } from "@/components/gallery/GallerySearchPanel";
import { LiminalCanvas } from "@/components/gallery/LiminalCanvas";
import { MarginalNote } from "@/components/bits/MarginalNote";
import { EmptyShelf } from "@/components/library/EmptyShelf";
import { MeshField } from "@/components/shell/MeshField";
import "@/components/gallery/gallery.css";
import { Revised } from "@/components/Revised";
import { routeRevised } from "@/lib/updated";

export const instant = false;

/**
 * The cabinet publishes its own record: title, description, canonical address
 * and the generated Gallery card. Without this export the route inherited the
 * root metadata — home's title, description, canonical and OG image.
 */
export const metadata = metadataFor("/gallery");

/**
 * The cabinet — the finding aid for the archive's public papers.
 *
 * One page holds the writing and the shelf it sits beside: the search covers
 * both, the writing rows filter by their own subjects, and the bookshelf is a
 * register of the same page rather than a second address. The panel below owns
 * the cabinet, the count and both registers from one committed query; this
 * page ships it the records the index was precomputed from, so a typed query
 * filters the browser's own copy and the server render answers the same query
 * the same way — which is what keeps `?q=` and `?tag=` working with JavaScript
 * off.
 *
 * The route is a list of doors: rows, no marks, no notes. The marginal layer
 * belongs to the piece a door opens onto.
 */

type GallerySearchParams = { q?: string | string[]; tag?: string | string[] };

function readableParam(params: GallerySearchParams, key: "q" | "tag"): string {
  const raw = params[key];
  const value = Array.isArray(raw) ? raw[0] : raw;
  return typeof value === "string" ? value : "";
}

/**
 * The search index, precomputed once per process at the same place the vault
 * is parsed once: a pure map over the archive, so the page, the server render
 * of the panel and the browser's filter all read one ready-made set of
 * records instead of each re-deriving them. The records carry exactly what the
 * pages print — title, excerpt, subject, and the body run of every piece —
 * and nothing is written into them beyond the archive's own words.
 */
const searchRecords = buildSearchRecords(writingEntries);

export default async function GalleryPage({
  searchParams,
}: {
  searchParams: Promise<GallerySearchParams>;
}) {
  const params = await searchParams;
  const query = readableParam(params, "q");
  const tag = readableParam(params, "tag");

  const photographs = loadGalleryPhotographs();
  const sections = sectionOrder.map((id) => ({ id, label: sectionLabels[id] }));

  return (
    <div data-page="gallery" className="mx-auto max-w-page px-4 py-16 md:px-8">
      <MeshField variant="gallery" />
      <header>
        <h1 className="display text-display page-ink">Gallery</h1>
        <p className="mt-4 max-w-measure text-heading text-ink-secondary">
          The writing and the shelf it sits beside, in one cabinet.
        </p>
        <div className="mt-4">
          <Revised iso={routeRevised("/gallery")} />
        </div>
      </header>

      {/* The key pins one panel instance to one served answer: a navigation
          that changes the query or the tag re-serves the page and remounts the
          panel on that answer, while the panel's own commits change the URL
          without a navigation and keep their state. */}
      <GallerySearchPanel
        key={`${query}|${tag}`}
        records={searchRecords}
        books={books}
        sections={sections}
        initialQuery={query}
        initialTag={tag}
        libraryLede={libraryPage.lede}
        shelfOrder={libraryPage.shelf.order}
        emptyShelf={<EmptyShelf />}
      />

      {/* The photographs: his picks, filed under vault/gallery/. The canvas
          and its drop-in are built and documented in vault/README.md, so the
          section renders the day a note lands there. Until then the register
          prints the shelf as an open slot rather than an empty album. Nothing
          is scraped, no stand-in image, no invented caption. */}
      {photographs.length > 0 ? (
        <section aria-labelledby="photographs-heading" className="mt-16">
          <div className="gal-register">
            <ol className="gal-list gal-list--rail">
              <li className="gal-row">
                <h2
                  id="photographs-heading"
                  className="display text-title text-ink"
                >
                  Photographs
                </h2>
                <p className="mt-2 max-w-measure text-small text-ink-secondary">
                  The liminal photographs he keeps picking out — the frame holds
                  a larger canvas, and the canvas pans.
                </p>
              </li>
            </ol>
          </div>
          <div className="mt-8">
            <LiminalCanvas photographs={photographs} />
          </div>
        </section>
      ) : (
        <section aria-label="Shelves in reserve" className="mt-16">
          <div className="gal-register">
            <ol className="gal-list gal-list--rail">
              <li className="gal-row gal-row--open">
                <MarginalNote
                  note={
                    <>
                      The photograph canvas is built and waits on{" "}
                      <span className="font-mono">vault/gallery/</span> — the
                      cabinet renders neither shelf as an empty album.
                    </>
                  }
                >
                  <div>
                    <h2 className="display text-title text-ink">Photographs</h2>
                    <p className="mt-2 max-w-measure text-small text-ink-muted">
                      Two more shelves — photographs and curations — appear when
                      there is something real to file.
                    </p>
                    <p className="mt-2 font-mono text-caption text-ink-muted">
                      not on file
                    </p>
                  </div>
                </MarginalNote>
              </li>
            </ol>
          </div>
        </section>
      )}

      <p className="mt-16 max-w-measure text-small text-ink-secondary">
        Reading as a habit sits with the cube, the guitar and the radio on the{" "}
        <Link href="/explorations" className="link-dotted page-link page-ink-hover text-ink">
          explorations
        </Link>{" "}
        page.
      </p>
    </div>
  );
}
