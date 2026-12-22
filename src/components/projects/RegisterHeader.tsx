/**
 * Shared header for the project register and its filtered status routes.
 */
export function RegisterHeader() {
  return (
    <header className="space-y-4 pb-10 md:pb-14">
      <p className="eyebrow">The project register</p>
      <h1 className="display text-5xl text-ink md:text-7xl">Projects</h1>
      <p className="max-w-[62ch] text-sm leading-relaxed text-ink-secondary md:text-base">
        Practical work, each entry filed with how far it actually got.
        Completed means finished and observed. Ongoing means in daily use.
        Experimental means the direction is under test. Nothing here claims a
        result it hasn&rsquo;t produced.
      </p>
    </header>
  );
}
