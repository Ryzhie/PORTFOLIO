import { formatDay } from "@/lib/dates";
import { projectsRevised } from "@/lib/updated";

/**
 * Shared header for the project register and its filtered status routes.
 */
export function RegisterHeader() {
  return (
    <header className="space-y-4 pb-8 md:pb-16">
      <h1 className="display text-display text-ink md:text-mega">Projects</h1>
      <p className="max-w-measure text-small text-ink-secondary md:text-body">
        Practical work, each entry filed with how far it actually got.
        Completed means finished and observed. Ongoing means in daily use.
        Experimental means the direction is under test. Nothing here claims a
        result it hasn&rsquo;t produced.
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
