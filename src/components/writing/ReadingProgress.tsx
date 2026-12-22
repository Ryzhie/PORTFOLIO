/**
 * A hairline that reports how far through the piece you are.
 *
 * It used to keep the fraction in React state, so every scroll event re-rendered
 * the route's client boundary to move a 2px line. The fraction is a position,
 * not a decision, and the scroll position is already known to the compositor:
 * `.sw-progress` scrubs `scale` from a `scroll(root)` timeline, which is the
 * same line with no handler, no state and no frames at rest. A browser without
 * scroll timelines draws nothing rather than an empty rule that would claim a
 * position the page has not reached.
 */
export function ReadingProgress() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-55 h-0.5"
    >
      <div className="page-mark sw-progress h-full" />
    </div>
  );
}
