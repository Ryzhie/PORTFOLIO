/**
 * Shared header for the project register and its filtered status routes.
 */
export function RegisterHeader() {
  return (
    <header className="space-y-4 pb-8 md:pb-16">
      <p className="eyebrow">The project register</p>
      <h1 className="display text-display text-ink md:text-mega">Projects</h1>
      <p className="max-w-measure text-small text-ink-secondary md:text-body">
        Practical work, each entry filed with how far it actually got.
        Completed means finished and observed. Ongoing means in daily use.
        Experimental means the direction is under test. Nothing here claims a
        result it hasn&rsquo;t produced.
      </p>
    </header>
  );
}
