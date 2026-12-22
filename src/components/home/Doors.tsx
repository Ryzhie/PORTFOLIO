import Link from "next/link";
import { homeModule } from "@/content/home";

/**
 * Three doors and one line about the record. Not a site map: the header
 * already carries the full index, and the footer carries it again.
 */
export function Doors() {
  return (
    <section aria-labelledby="doors-heading">
      <div className="mx-auto max-w-page px-4 py-16 md:px-8 md:py-32">
        <div className="thread-mark">
          <h2
            id="doors-heading"
            className="display max-w-brief text-display text-ink"
          >
            Where to go next
          </h2>
        </div>

        <ul className="mt-16 border-t border-rule">
          {homeModule.doors.map((door) => (
            <li key={door.href} className="border-b border-rule">
              <Link
                href={door.href}
                className="group grid gap-2 py-8 md:grid-cols-12 md:items-baseline md:gap-16"
              >
                <span className="display text-title text-ink transition-colors duration-150 group-hover:text-accent md:col-span-3">
                  {door.title}
                </span>
                <span className="max-w-measure text-body text-ink-secondary md:col-span-9">
                  {door.description}
                </span>
              </Link>
            </li>
          ))}
        </ul>

        <p className="mt-8 max-w-measure text-small text-ink-muted">
          {homeModule.recordLine}{" "}
          <Link
            href="/profile"
            className="link-dotted text-ink-secondary transition-colors hover:text-accent"
          >
            The formal record
          </Link>
          .
        </p>
      </div>
    </section>
  );
}
