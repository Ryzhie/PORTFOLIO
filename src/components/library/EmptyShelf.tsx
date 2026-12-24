import { libraryPage } from "@/content/library";

/**
 * The shelf before there is anything on it: one open slot on the register,
 * stating what the first entry will be rather than filling the shelf with
 * spines that do not exist.
 */
export function EmptyShelf() {
  return (
    <div className="gal-register">
      <ol className="gal-list">
        <li className="gal-row gal-row--open">
          <p className="display text-title text-ink">{libraryPage.shelf.heading}</p>
          <p className="mt-4 max-w-brief text-small text-ink-secondary">
            {libraryPage.shelf.body}
          </p>
          <p className="mt-2 font-mono text-caption text-ink-muted">
            {libraryPage.shelf.waiting}
          </p>
        </li>
      </ol>
    </div>
  );
}
