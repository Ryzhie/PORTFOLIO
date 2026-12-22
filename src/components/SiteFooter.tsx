import Link from "next/link";
import { siteConfig } from "@/content/site";
import { formatDay } from "@/lib/dates";
import { siteUpdated } from "@/lib/updated";
import { MotionToggle } from "./interaction/MotionToggle";
import { Presence } from "./Presence";
import { RyzheMark } from "./RyzheMark";
import { ShortcutsToggle } from "./interaction/ShortcutsToggle";
import { SoundsToggle } from "./interaction/SoundsToggle";

const PAGES = siteConfig.allPages.filter((p) => p.href !== "/");

export function SiteFooter() {
  return (
    <footer className="site-footer border-t border-rule">
      <div className="mx-auto max-w-page px-4 py-16 md:px-8">
        <div className="flex flex-col gap-16 md:flex-row md:justify-between">
          <div className="max-w-brief">
            <RyzheMark className="h-10 w-auto text-ink" />
            <p className="mt-2 text-small text-ink-muted">
              A running record kept by Rishi Patel in Harrow, London. Built to
              stay useful after the applications are over.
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

        <div className="mt-8 flex flex-col gap-2 border-t border-rule pt-4 text-caption text-ink-muted sm:flex-row sm:justify-between">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:gap-4">
            <p>© 2026 Rishi Patel, RYZHE</p>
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
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
            <ShortcutsToggle />
            <MotionToggle />
            <SoundsToggle />
          </div>
        </div>
        {/* The line only ever arrives after the first heartbeat, at the foot
            of the footer, so with it or without it nothing above moves. */}
        <Presence />
      </div>
    </footer>
  );
}
