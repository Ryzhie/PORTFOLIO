const TICKS = Array.from({ length: 31 }, (_, index) => index);

/**
 * Two marks on one scale: the 15.876s personal best and the thirty seconds he
 * claims as his ceiling. The one-second ticks are the scale, not decoration, so
 * the distance between the two marks can be read instead of taken on trust.
 */
export function SolveGauge({ best, ceiling }: { best: number; ceiling: number }) {
  const position = Math.min(100, Math.max(0, (best / ceiling) * 100));

  return (
    <div
      role="meter"
      aria-label="Personal best solve against the thirty second claim"
      aria-valuemin={0}
      aria-valuemax={ceiling}
      aria-valuenow={best}
      aria-valuetext={`${best} seconds, against a ${ceiling} second ceiling`}
      className="relative h-16"
    >
      {TICKS.map((tick) => (
        <span
          key={tick}
          aria-hidden="true"
          className={`hw-tick ${tick % 5 === 0 ? "hw-tick--major" : ""}`}
          style={{ left: `${(tick / ceiling) * 100}%` }}
        />
      ))}

      <div aria-hidden="true" className="absolute inset-x-0 bottom-0">
        <div className="hw-scale" />
      </div>

      <span
        aria-hidden="true"
        className="hw-needle"
        style={{ left: `${position}%` }}
      />
      <span
        aria-hidden="true"
        className="hw-readout absolute bottom-8 -translate-x-1/2 text-caption"
        style={{ left: `${position}%`, color: "var(--text-ink)" }}
      >
        {best.toFixed(3)} s
      </span>

      <span aria-hidden="true" className="hw-tick hw-tick--major right-0" />
      <span
        aria-hidden="true"
        className="absolute bottom-8 right-0 whitespace-nowrap font-mono text-caption text-ink-muted"
      >
        {ceiling} s
      </span>
    </div>
  );
}
