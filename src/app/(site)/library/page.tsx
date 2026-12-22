import Link from "next/link";
import type { Metadata } from "next";
import { metadataFor } from "@/content/site";
import { books, libraryPage, sectionLabels, sectionOrder } from "@/content/library";
import { Bookshelf } from "@/components/library/Bookshelf";
import { EmptyShelf } from "@/components/library/EmptyShelf";
import "@/components/library/bookshelf.css";
import { MeshField } from "@/components/shell/MeshField";

export const metadata: Metadata = metadataFor("/library");

export default function LibraryPage() {
  const count = books.length;
  const sections = sectionOrder.map((id) => ({ id, label: sectionLabels[id] }));

  return (
    <div data-page="library" className="mx-auto max-w-page px-4 py-16 md:px-8">
      <MeshField variant="library" />
      <header>
        <h1 className="display text-mega page-ink">Library</h1>
        <p className="mt-4 max-w-measure text-body text-ink-secondary">
          {libraryPage.lede}
        </p>
      </header>

      <section aria-labelledby="shelf-heading" className="mt-16">
        <h2 id="shelf-heading" className="sr-only">
          The shelf
        </h2>

        {count > 0 ? (
          <Bookshelf books={books} sections={sections} />
        ) : (
          <EmptyShelf />
        )}

        <p className="mt-4 flex flex-wrap items-baseline justify-between gap-4 border-t border-rule pt-2 text-caption text-ink-muted">
          <span>{count > 0 ? libraryPage.shelf.order : libraryPage.shelf.waiting}</span>
          <span className="font-mono tabular-nums">
            {count} {count === 1 ? "book" : "books"}
          </span>
        </p>
      </section>

      <p className="mt-16 border-t border-rule pt-8 text-small text-ink-secondary">
        Reading as a habit sits with the cube, the guitar and the radio on the{" "}
        <Link href="/hobbies" className="link-dotted page-link page-ink-hover tap text-ink">
          hobbies
        </Link>{" "}
        page.
      </p>
    </div>
  );
}
