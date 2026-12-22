import { StickerPeel } from "./StickerPeel";

export function Measured() {
  return (
    <section aria-labelledby="measured-caption">
      <div className="mx-auto max-w-page px-4 py-16 md:px-8">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between md:gap-x-16">
          <div>
            <p className="display flex items-baseline text-mega text-ink">
              <span className="tabular-nums">15.876</span>
              <span
                aria-hidden="true"
                className="ml-1 text-caption text-ink-muted"
              >
                s
              </span>
              <span className="sr-only"> seconds</span>
            </p>
            <p
              id="measured-caption"
              className="mt-4 max-w-brief text-small text-ink-secondary"
            >
              Best single solve, timed to the millisecond. It is the only figure
              here I measured rather than was handed.
            </p>
          </div>

          <StickerPeel className="shrink-0 md:justify-self-end" />
        </div>
      </div>
    </section>
  );
}
