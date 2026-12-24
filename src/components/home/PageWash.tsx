/**
 * The wash below the hero. A fixed, static layer in the route's own hue — no
 * filter, no canvas, no frame loop: it is a background image that the
 * compositor paints once. The hero covers it with its own opaque ground, so the
 * accent field and the route field never meet in one viewport.
 */
export function PageWash() {
  return <div className="page-wash" aria-hidden="true" />;
}
