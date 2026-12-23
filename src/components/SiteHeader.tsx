"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { pageKeyFor, siteConfig } from "@/content/site";
import { RyzheMark } from "./RyzheMark";
import { Magnet } from "./shell/Magnet";
import { BorderGlow } from "./shell/BorderGlow";

const LINKS = siteConfig.navLinks;

/**
 * The spine.
 *
 * A wide screen gets a fixed rail down the left of the page: the mark
 * centred at its head, the five routes read down its length as an index, and
 * the theme and "Write to me" controls at its foot. Below 1200px the same
 * rail docks out of sight and draws in from the edge on demand. The list is
 * `siteConfig.navLinks`, rendered once; there is no desktop copy and mobile
 * copy to drift apart.
 *
 * A narrow screen gets no header at all — not a bar across the page and a
 * button inside it, just one key in the corner. The page begins at its own
 * top edge; the mark and the phonetic key live in the drawer with the routes.
 * The key sits by `env()` safe-area insets, so it clears the notch and the
 * rounded corner on a phone that has them.
 *
 * The card route draws no spine at all — that is a route-level rule, enforced
 * by the `(site)` layout group, not a check inside this component.
 */
export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const rail = useRef<HTMLElement>(null);
  /* Sibling routes are prefetched, but not from the viewport: a first-time
     visitor was paying to parse the next route's chunk — and /profile's carries
     a whole animation library — before reading a word. Armed after `load`, the
     prefetch costs nothing and a navigation is still instant. */
  const [settled, setSettled] = useState(false);

  /* The hue the page is drawn in. It normally belongs on the route's own
     wrapper, which is below the shell, so the shell also declares it on the
     document element: the spine's current-route tick reads one property. */
  useEffect(() => {
    document.documentElement.dataset.page = pageKeyFor(pathname);
  }, [pathname]);

  /* A navigation closes the drawer; the route already changed under it. */
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  /* While the drawer is out it is the only thing a keyboard visitor can reach:
     the page behind the scrim — the bar's own brand link, the skip link and
     the floating music pill included — leaves the tab order and assistive
     tech both, via `inert`, instead of a hand-rolled Tab interceptor. The
     menu button stays live: it is the way back (Escape answers to it and
     focus returns to it on close). */
  useEffect(() => {
    if (!open) return undefined;
    const held = document.querySelectorAll<HTMLElement>(
      "main#main-content, footer.site-footer, .site-bar__brand a, .skip-link, .radio-dock"
    );
    held.forEach((el) => (el.inert = true));
    return () => held.forEach((el) => (el.inert = false));
  }, [open]);

  const close = useCallback(() => {
    setOpen(false);
    menuButton.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      close();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, close]);

  /* On open the drawer takes focus at its first route, so a keyboard visitor
     lands inside it rather than behind it; `visibility` has already made the
     links focusable by the time this runs. */
  useEffect(() => {
    if (!open) return;
    const first = rail.current?.querySelector<HTMLAnchorElement>(".rail__link");
    first?.focus();
  }, [open]);

  useEffect(() => {
    const arm = () => setSettled(true);
    if (document.readyState === "complete") arm();
    else window.addEventListener("load", arm, { once: true });
    return () => window.removeEventListener("load", arm);
  }, []);

  const isActive = (href: string) => pathname.startsWith(href);

  return (
    /* The shell's chrome is a `header`: the rail on a wide screen, the one key
       and the drawer on a narrow one. Removing the phone bar removed the
       banner landmark with it, so the region is declared here instead of being
       implied by whichever bar happened to be on screen. */
    <header className="site-chrome">
      <button
        ref={menuButton}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="site-index"
        aria-label={open ? "Close menu" : "Open menu"}
        data-open={open ? "true" : "false"}
        className="menu-key hw-key"
      >
        <span className="menu-key__glyph" aria-hidden="true">
          <span className="menu-key__bar" />
          <span className="menu-key__bar" />
        </span>
      </button>

      {open && (
        <button
          type="button"
          aria-label="Close menu"
          tabIndex={-1}
          className="rail-scrim"
          onClick={close}
        />
      )}

      <aside
        ref={rail}
        id="site-index"
        className="rail"
        data-open={open ? "true" : "false"}
      >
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
                  <span
                    aria-hidden="true"
                    className="rail__tick"
                  />
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="rail__foot">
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
