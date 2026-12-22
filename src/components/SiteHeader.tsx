"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { pageKeyFor, siteConfig } from "@/content/site";
import { ghostMark } from "@/content/mark";
import { LayeredWord } from "./LayeredWord";
import { useExperienceSettings } from "./ExperienceSettingsProvider";
import { SquishSwitch } from "./interaction/SquishSwitch";
import { SoundToggle } from "./interaction/SoundToggle";
import { Magnet } from "./shell/Magnet";
import { BorderGlow } from "./shell/BorderGlow";

const LINKS = siteConfig.navLinks;

/**
 * The spine.
 *
 * A wide screen gets a fixed rail down the left of the page: the wordmark at
 * its head, the eight routes read down its length as an index, and the theme,
 * sound and "Write to me" controls at its foot. Below 1200px the same rail
 * folds into a slim top bar and draws in from the edge on demand. The list is
 * `siteConfig.navLinks`, rendered once; there is no desktop copy and mobile
 * copy to drift apart.
 *
 * The card route draws no header at all — that is a route-level rule, enforced
 * by the `(site)` layout group, not a check inside this component.
 */
export function SiteHeader() {
  const pathname = usePathname();
  const { theme, setTheme } = useExperienceSettings();
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const rail = useRef<HTMLElement>(null);
  /* Sibling routes are prefetched, but not from the viewport: a first-time
     visitor was paying to parse the next route's chunk — and /profile's carries
     a whole animation library — before reading a word. Armed after `load`, the
     prefetch costs nothing and a navigation is still instant. */
  const [settled, setSettled] = useState(false);

  /* The hue the page is drawn in. It normally belongs on the route's own
     wrapper, which is below this header, so the shell also declares it on the
     document element: the spine's current-route tick reads one property. */
  useEffect(() => {
    document.documentElement.dataset.page = pageKeyFor(pathname);
  }, [pathname]);

  /* A navigation closes the drawer; the route already changed under it. */
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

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
    <>
      <header className="site-bar">
        <div className="site-bar__brand">
          <Link
            href="/"
            aria-label="RYZHE, said like rise — home"
            data-cursor-target=""
            className="flex items-center"
          >
            <LayeredWord
              className="font-display text-title font-medium text-ink"
              opacity={ghostMark.opacity.header}
            >
              RYZHE
            </LayeredWord>
          </Link>
          <span
            aria-hidden="true"
            className="text-caption text-ink-muted"
          >
            /rise/
          </span>
        </div>
        <button
          ref={menuButton}
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="site-index"
          aria-label={open ? "Close menu" : "Open menu"}
          data-open={open ? "true" : "false"}
          className="site-bar__menu"
        >
          <span className="site-bar__glyph" aria-hidden="true">
            <span className="site-bar__bar" />
            <span className="site-bar__bar" />
          </span>
        </button>
      </header>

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
        {/* The wordmark links home and keeps a plain-speech name; "/rise/" sits
            beside it rather than inside it, so the accessible name can carry a
            hint without becoming a phonetic spelling. */}
        <div className="rail__brand">
          <Link
            href="/"
            aria-label="RYZHE, said like rise — home"
            data-cursor-target=""
            className="rail__word"
          >
            <LayeredWord
              className="font-display text-title font-medium text-ink"
              opacity={ghostMark.opacity.header}
            >
              RYZHE
            </LayeredWord>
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
          <div className="rail__switches">
            <span className="flex items-center gap-2 py-1">
              <span className="text-ink-muted" aria-hidden="true">
                {theme === "dark" ? <Sun size={13} /> : <Moon size={13} />}
              </span>
              {/* A switch keeps one name for its whole life; the checked state
                  is what changes, so the icon can flip without renaming it. */}
              <SquishSwitch
                checked={theme === "paper"}
                onChange={(paper) => setTheme(paper ? "paper" : "dark")}
                label="Paper theme"
              />
            </span>
            <SoundToggle />
          </div>
          <Magnet className="rail__action">
            <BorderGlow>
              <a
                href={`mailto:${siteConfig.links[0].value}`}
                data-cursor-target=""
                className="hw-key border border-rule rounded-card px-4 py-2 text-small text-ink-secondary transition-colors hover:border-rule-strong hover:text-ink"
              >
                Write to me
              </a>
            </BorderGlow>
          </Magnet>
        </div>
      </aside>
    </>
  );
}
