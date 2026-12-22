/**
 * The curations slots — the taste ledger: channels he follows, films he
 * likes. The lists are his to supply, and none exist yet, so /gallery does
 * not render this component: it carries one archive note instead of two
 * empty albums.
 *
 * To bring the ledger back: give each list a home in the vault (the way
 * `vault/gallery/` feeds the photograph canvas), then render this component
 * on /gallery after the writing and library grid, above the archive note.
 * Until a source exists this stays parked — the markup is kept, type-checked,
 * and never shipped empty.
 */
export function GalleryCurations() {
  return (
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
  );
}
