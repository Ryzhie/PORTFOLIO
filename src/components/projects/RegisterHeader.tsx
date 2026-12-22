import { formatDay } from "@/lib/dates";
import { projectsRevised } from "@/lib/updated";

/**
 * Shared header for the project register and its filtered status routes.
 */
export function RegisterHeader() {
  return (
    /* The register opens on its own stock: the masthead is the page's one
       substantial surface, so it takes the hue in the paper. */
    <header className="page-plate space-y-4 px-4 py-8 md:px-8">
      <h1 className="display text-display page-ink md:text-mega">Projects</h1>
      <p className="max-w-measure text-small text-ink-secondary md:text-body">
        Things I&rsquo;m building. Each row says how far the work actually got, and the
        record behind it says what exists to look at &mdash; a repository, a
        file, a photograph &mdash; or that nothing does yet.
      </p>
      {/* A record's own date is its year, printed on its row. This is the day
          the register itself last changed, which is a different fact. */}
      {projectsRevised && (
        <p className="text-caption text-ink-muted">
          Register last revised{" "}
          <time dateTime={projectsRevised}>{formatDay(projectsRevised)}</time>.
        </p>
      )}
    </header>
  );
}
