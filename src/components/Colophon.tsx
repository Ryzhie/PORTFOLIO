import "./Colophon.css";

/**
 * PRESSWORK's colophon — the production-facts unit in the footer.
 * Record paper in both themes: in the paper theme the ground equals the canvas,
 * so the panel reads as a hairline frame; in dark it carries its own paper.
 */
export function Colophon() {
  return (
    <aside className="colophon" aria-label="Colophon">
      <p className="colophon__text text-small">
        SKELETON: colophon text — the production facts, stated once: the faces,
        the closed token set, the framework, the source.
      </p>
      <p className="colophon__line text-caption font-mono">
        SKELETON: colophon line — place and year, in the mono face.
      </p>
    </aside>
  );
}
