import Link from "next/link";
import { siteConfig } from "@/content/site";
import { formatDay } from "@/lib/dates";
import { siteUpdated } from "@/lib/updated";
import { Colophon } from "./Colophon";
import { Presence } from "./Presence";
import { RyzheMark } from "./RyzheMark";

const PAGES = siteConfig.allPages.filter((p) => p.href !== "/");

export function SiteFooter() {
  return (
    <footer className="site-footer border-t border-rule">
      <div className="mx-auto max-w-page px-4 py-16 md:px-8">
        <div className="flex flex-col gap-16 md:flex-row md:justify-between">
          <div className="max-w-brief">
            <RyzheMark className="h-10 w-auto text-ink" />
            <p className="mt-2 text-small text-ink-muted">
              SKELETON: footer mast line — what the site is, in one sentence.
            </p>
          </div>

          <div className="flex gap-8">
            <div>
              <h2 className="text-caption font-normal text-ink-muted">Pages</h2>
              <ul className="mt-2 space-y-2">
                {PAGES.map((c) => (
                  <li key={c.href}>
                    <Link
                      href={c.href}
                      className="tap text-small text-ink-secondary transition-colors hover:text-ink"
                    >
                      {c.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="text-caption font-normal text-ink-muted">Elsewhere</h2>
              <ul className="mt-2 space-y-2">
                {siteConfig.links.map((l) => (
                  <li key={l.label}>
                    <a
                      href={l.href}
                      target={l.href.startsWith("http") ? "_blank" : undefined}
                      rel={l.href.startsWith("http") ? "noreferrer" : undefined}
                      className="tap text-small text-ink-secondary transition-colors hover:text-ink"
                    >
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* The record. Preferences live in the dock's panel, so this row is
            the site's own facts and nothing else. */}
        <div className="mt-8 flex flex-col gap-2 border-t border-rule pt-4 text-caption text-ink-muted">
          <p>SKELETON: record line — the copyright line the site prints.</p>
          {/* The newest day any page's copy changed, read from git rather
              than typed here — see src/lib/updated.ts. */}
          {siteUpdated && (
            <p>
              Last updated{" "}
              <time dateTime={siteUpdated}>{formatDay(siteUpdated)}</time>.{" "}
              <Link
                href={siteConfig.feed.path}
                className="tap underline decoration-rule-strong underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
              >
                {siteConfig.feed.label}
              </Link>
            </p>
          )}
        </div>
        {/* PRESSWORK's colophon: the production facts, stated once, after the
            page index and the record row. Record paper in both themes. */}
        <Colophon />
        {/* The skeleton's one added affordance: the boards this build exists
            for. It is labelled chrome, not a route in the index. */}
        <p className="mt-4 text-caption text-ink-muted">
          SKELETON: this build is a design testing skeleton — the boards live
          at{" "}
          <Link
            href="/moodboard"
            className="tap link-dotted page-link text-small text-ink-secondary"
          >
            /moodboard
          </Link>
          .
        </p>
        {/* The line only ever arrives after the first heartbeat, at the foot
            of the footer, so with it or without it nothing above moves. */}
        <Presence />
      </div>
    </footer>
  );
}
