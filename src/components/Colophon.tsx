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
        Set in Bricolage Grotesque and JetBrains Mono. Both faces self-hosted.
        The token set is closed: five type sizes, six spacing steps, one radius.
        Built with Next.js. The source is public.
      </p>
      <p className="colophon__line text-caption font-mono">
        RYZHE. Harrow, London. 2026.
      </p>
    </aside>
  );
}
