"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { pageKeyFor, siteConfig } from "@/content/site";
import { useExperienceSettings } from "./ExperienceSettingsProvider";
import { SquishSwitch } from "./interaction/SquishSwitch";
import { RyzheMark } from "./RyzheMark";
import { Magnet } from "./shell/Magnet";
import { BorderGlow } from "./shell/BorderGlow";

const LINKS = siteConfig.navLinks;

/**
 * The spine.
 *
 * A wide screen gets a fixed rail down the left of the page: the mark centred
 * at its head, the five routes read down its length as an index, and "Write to
 * me" at its foot. The list is `siteConfig.navLinks`, rendered once; there is
 * no second copy to drift out of step.
 *
 * Below 1200px there is no spine at all. The navigation there is the Top Seam
 * — one line at the top of the screen, aligned to the hardware — and this
 * component simply is not drawn. It used to fold itself into a slim top bar
 * with a drawer behind a menu key; both are gone, because one seam opens
 * everything the bar and the drawer did.
 *
 * The card route draws no header at all — that is a route-level rule, enforced
 * by the route group, not a check inside this component.
 */
export function SiteHeader() {
  const pathname = usePathname();
  const { theme, setTheme } = useExperienceSettings();
  const rail = useRef<HTMLElement>(null);
  /* Sibling routes are prefetched, but not from the viewport: a first-time
     visitor was paying to parse the next route's chunk before reading a word.
     Armed after `load`, the prefetch costs nothing and a navigation is still
     instant. */
  const [settled, setSettled] = useState(false);

  /* The hue the page is drawn in. It normally belongs on the route's own
     wrapper, which is below this header, so the shell also declares it on the
     document element: the spine's current-route tick reads one property. */
  useEffect(() => {
    document.documentElement.dataset.page = pageKeyFor(pathname);
  }, [pathname]);

  useEffect(() => {
    const arm = () => setSettled(true);
    if (document.readyState === "complete") arm();
    else window.addEventListener("load", arm, { once: true });
    return () => window.removeEventListener("load", arm);
  }, []);

  const isActive = (href: string) => pathname.startsWith(href);

  return (
    /* The chrome is a header even though nothing about it is a bar any more:
       the rail on a wide screen, the seam on a narrow one. Removing the old bar
       removed the banner landmark with it, and a page without one is a page a
       screen reader cannot orient in. `display: contents` keeps the region
       without adding a box the layout does not have. */
    <header className="site-chrome">
      <aside ref={rail} id="site-index" className="rail">
      {/* The mast is the mark alone: the name is on every title, the footer
          and the hero already, so the head of the rail carries the glyph and
          not the word again. "/rise/" sits under it as the phonetic key, and
          the accessible name keeps the plain-speech hint. */}
      <div className="rail__brand">
        <Link
          href="/"
          aria-label="RYZHE, said like rise — home"
          data-cursor-target=""
          className="rail__word"
        >
          <RyzheMark className="h-16 w-auto text-ink" />
        </Link>
        <span aria-hidden="true" className="text-caption text-ink-muted">
          /rise/
        </span>
      </div>

      <nav aria-label="Primary" className="rail__nav">
        <ul>
          {LINKS.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                prefetch={settled ? undefined : false}
                aria-current={isActive(item.href) ? "page" : undefined}
                className="rail__link text-small"
              >
                <span aria-hidden="true" className="rail__tick" />
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="rail__foot">
        <div className="rail__theme">
          <span className="text-caption text-ink-muted">Theme</span>
          <SquishSwitch
            checked={theme === "paper"}
            onChange={(paper) => setTheme(paper ? "paper" : "dark")}
            label="Paper theme"
          />
        </div>
        <Magnet className="rail__action">
          <BorderGlow>
            <a
              href={`mailto:${siteConfig.links[0].value}`}
              data-cursor-target=""
              className="hw-key inline-flex min-h-11 items-center rounded-card border border-rule px-4 py-2 text-small text-ink-secondary transition-colors hover:border-rule-strong hover:text-ink"
            >
              Write to me
            </a>
          </BorderGlow>
        </Magnet>
      </div>
      </aside>
    </header>
  );
}
