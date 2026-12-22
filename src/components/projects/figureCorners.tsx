/**
 * Shared figure-frame corner marks (see .figure-corner in globals.css).
 */
export function FigureCorners() {
  return (
    <>
      <span aria-hidden="true" className="figure-corner" data-pos="tl" />
      <span aria-hidden="true" className="figure-corner" data-pos="tr" />
      <span aria-hidden="true" className="figure-corner" data-pos="bl" />
      <span aria-hidden="true" className="figure-corner" data-pos="br" />
    </>
  );
}
