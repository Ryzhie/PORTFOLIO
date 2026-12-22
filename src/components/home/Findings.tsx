import Link from "next/link";
import { findings } from "./findings";

export function Findings() {
  return (
    <section aria-labelledby="findings-heading" className="border-b border-rule">
      <div className="mx-auto max-w-page px-8 py-16 md:px-8 md:py-32">
        <h2
          id="findings-heading"
          className="display max-w-brief text-display text-ink"
        >
          Nothing here belongs to one subject.
        </h2>
        <p className="mt-4 max-w-measure text-small text-ink-secondary">
          Every entry in the archive leaves one sentence behind, and none of
          them fits inside a single field. These are the ones I keep coming back
          to, each next to the note it came out of.
        </p>

        <ul className="mt-16 border-t border-rule">
          {findings.map((f) => (
            <li key={f.slug} className="border-b border-rule">
              <Link
                href={`/projects/${f.slug}`}
                className="group flex flex-col gap-2 py-8 md:flex-row md:items-baseline md:justify-between md:gap-x-16"
              >
                <span className="max-w-brief text-body text-ink-secondary transition-colors group-hover:text-ink md:text-title">
                  {f.claim}
                </span>
                <span className="text-small text-ink-muted transition-colors group-hover:text-accent md:text-right">
                  {f.source}
                </span>
              </Link>
            </li>
          ))}
        </ul>

        <p className="mt-8 max-w-brief text-small text-ink-muted">
          The reasoning behind these directions rather than others is on{" "}
          <Link
            href="/about"
            className="link-dotted text-ink-secondary transition-colors hover:text-accent"
          >
            the about page
          </Link>
          .
        </p>
      </div>
    </section>
  );
}
