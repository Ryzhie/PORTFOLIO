import { libraryPage } from "@/content/library";

/**
 * The shelf before there is anything on it.
 *
 * The same case and the same board as a full shelf, with the space the first
 * book will take outlined on it and the honest line beside that space. A blank
 * slot standing on a real board reads as deliberate; a row of invented spines
 * would be a lie with a gradient on it.
 */
export function EmptyShelf() {
  return (
    <div className="lib-case lib-case--waiting">
      <div className="lib-row lib-row--waiting">
        <span className="lib-board" aria-hidden="true" />
        <span className="lib-empty__slot" aria-hidden="true" />
        <div className="lib-empty__copy">
          <p className="text-title text-ink">{libraryPage.shelf.heading}</p>
          <p className="mt-4 max-w-brief text-small text-ink-secondary">
            {libraryPage.shelf.body}
          </p>
        </div>
      </div>
    </div>
  );
}
