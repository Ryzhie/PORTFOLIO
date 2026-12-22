import CountUp from "./CountUp";
import { StickerPeel } from "./StickerPeel";

export function Measured() {
  return (
    <section
      aria-labelledby="measured-caption"
      className="border-b border-rule"
    >
      <div className="mx-auto max-w-[1180px] px-6 py-16 md:px-10 md:py-20">
        <div className="grid gap-x-12 gap-y-10 md:grid-cols-[minmax(0,1fr)_auto] md:items-start">
          <div>
            <p className="display flex items-baseline text-[clamp(3.6rem,10vw,7rem)] leading-none text-ink">
              <CountUp
                to={15.876}
                from={0}
                decimals={3}
                duration={1.6}
                className="tabular-nums"
              />
              <span
                aria-hidden="true"
                className="ml-1 text-[0.4em] text-ink-muted"
              >
                s
              </span>
              <span className="sr-only"> seconds</span>
            </p>
            <p
              id="measured-caption"
              className="mt-5 max-w-[44ch] text-[15px] leading-relaxed text-ink-secondary"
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
