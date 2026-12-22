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
          className={`absolute bottom-0 block w-px ${
            tick % 5 === 0 ? "h-2 bg-rule-strong" : "h-1 bg-rule"
          }`}
          style={{ left: `${(tick / ceiling) * 100}%` }}
        />
      ))}

      <span aria-hidden="true" className="absolute bottom-0 left-0 h-px w-full bg-rule-strong" />

      <span
        aria-hidden="true"
        className="absolute bottom-0 h-8 bg-accent"
        style={{ left: `${position}%`, width: 2 }}
      />
      <span
        aria-hidden="true"
        className="absolute bottom-8 -translate-x-1/2 whitespace-nowrap font-mono text-caption text-accent"
        style={{ left: `${position}%` }}
      >
        {best.toFixed(3)} s
      </span>

      <span aria-hidden="true" className="absolute bottom-0 right-0 h-8 w-px bg-rule-strong" />
      <span
        aria-hidden="true"
        className="absolute bottom-8 right-0 whitespace-nowrap font-mono text-caption text-ink-muted"
      >
        {ceiling} s
      </span>
    </div>
  );
}
