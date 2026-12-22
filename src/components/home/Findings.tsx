import Link from "next/link";
import { findings } from "./findings";

export function Findings() {
  return (
    <section aria-labelledby="findings-heading" className="border-b border-rule">
      <div className="mx-auto max-w-[1180px] px-6 py-16 md:px-10 md:py-24">
        <h2
          id="findings-heading"
          className="display max-w-[24ch] text-[clamp(1.9rem,3.6vw,3rem)] text-ink"
        >
          Nothing here belongs to one subject.
        </h2>
        <p className="mt-5 max-w-[58ch] text-[15px] leading-relaxed text-ink-secondary">
          Every entry in the archive leaves one sentence behind, and none of
          them fits inside a single field. These are the ones I keep coming back
          to, each next to the note it came out of.
        </p>

        <ul className="mt-12 border-t border-rule">
          {findings.map((f) => (
            <li key={f.slug} className="border-b border-rule">
              <Link
                href={`/projects/${f.slug}`}
                className="group grid gap-y-2.5 py-7 md:grid-cols-[minmax(0,1fr)_auto] md:items-baseline md:gap-x-12"
              >
                <span className="max-w-[54ch] text-[18px] leading-[1.5] text-ink-secondary transition-colors group-hover:text-ink md:text-[20px] md:leading-[1.45]">
                  {f.claim}
                </span>
                <span className="text-[13px] text-ink-muted transition-colors group-hover:text-accent md:text-right">
                  {f.source}
                </span>
              </Link>
            </li>
          ))}
        </ul>

        <p className="mt-10 max-w-[52ch] text-[15px] leading-relaxed text-ink-muted">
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
