import Link from "next/link";
import { siteConfig } from "@/content/site";
import { MotionToggle } from "./interaction/MotionToggle";
import { RyzheMark } from "./RyzheMark";
import { ShortcutsToggle } from "./interaction/ShortcutsToggle";

const PAGES = siteConfig.allPages.filter((p) => p.href !== "/");

export function SiteFooter() {
  return (
    <footer className="border-t border-rule">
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
          {/* Two names, one line: the alias is the layer and the person is
              the credit. No middle dot — it is a meta string, and the comma
              says the same thing in prose. */}
          <p>© 2026 Rishi Patel, RYZHE</p>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
            <ShortcutsToggle />
            <MotionToggle />
          </div>
        </div>
      </div>
    </footer>
  );
}
