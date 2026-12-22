export function Measured() {
  return (
    <section aria-labelledby="measured-caption" className="border-y border-rule">
      <div className="mx-auto max-w-page px-4 py-32 md:px-8">
        <p className="display flex items-baseline text-mega text-ink">
          <span className="tabular-nums">15.876</span>
          <span aria-hidden="true" className="ml-2 text-title text-ink-muted">
            s
          </span>
          <span className="sr-only"> seconds</span>
        </p>
        <h2
          id="measured-caption"
          className="mt-4 max-w-brief text-small font-normal text-ink-secondary"
        >
          Best single solve, timed to the millisecond. It is the only figure
          here I measured rather than was handed.
        </h2>
      </div>
    </section>
  );
}
