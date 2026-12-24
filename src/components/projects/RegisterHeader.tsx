import { formatDay } from "@/lib/dates";
import { projectsRevised } from "@/lib/updated";
import "./records.css";

/**
 * The register's masthead — the page's one mass: the plate's own tinted
 * ground, the display title in the route's ink, the 26px lede, and the day
 * the register itself last changed (a different fact from a record's year).
 */
export function RegisterHeader() {
  return (
    <header className="page-plate relative rule-all p-8">
      <h1 className="display text-display page-ink">Projects</h1>
      <p className="mt-4 max-w-brief text-heading text-ink-secondary">
        SKELETON: register lede — the line the plate opens on.
      </p>
      {projectsRevised && (
        <p className="mt-4 text-caption text-ink-muted">
          Register last revised{" "}
          <time dateTime={projectsRevised}>{formatDay(projectsRevised)}</time>.
        </p>
      )}
    </header>
  );
}
