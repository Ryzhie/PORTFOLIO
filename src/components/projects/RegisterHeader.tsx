/**
 * Shared header for the project register and its filtered status routes.
 */
export function RegisterHeader() {
  return (
    <header className="space-y-4 pb-8 md:pb-16">
      <h1 className="display text-display text-ink md:text-mega">Projects</h1>
      <p className="max-w-measure text-small text-ink-secondary md:text-body">
        Things I built. Each row says how far the work actually got, and the
        record behind it says what exists to look at &mdash; a repository, a
        file, a photograph &mdash; or that nothing does yet.
      </p>
    </header>
  );
}
