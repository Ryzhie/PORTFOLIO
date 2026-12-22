"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { pageKeyFor, siteConfig } from "@/content/site";
import { ghostMark } from "@/content/mark";
import { LayeredWord } from "./LayeredWord";
import { useExperienceSettings } from "./ExperienceSettingsProvider";
import { SquishSwitch } from "./interaction/SquishSwitch";
import { SoundToggle } from "./interaction/SoundToggle";
import { GlassSurface } from "./shell/GlassSurface";
import { Magnet } from "./shell/Magnet";
import { BorderGlow } from "./shell/BorderGlow";

const NAV_LINKS = siteConfig.navLinks;

export function SiteHeader() {
  const pathname = usePathname();
  const { theme, setTheme } = useExperienceSettings();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  /* Sibling routes are prefetched, but not from the viewport: a first-time
     visitor was paying to parse the next route's chunk — and /profile's carries
     a whole animation library — before reading a word. Armed after `load`, the
     prefetch costs nothing and a navigation is still instant. */
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /* The hue the page is drawn in. It normally belongs on the route's own
     wrapper, which is below this header, so the shell also declares it on the
     document element: the header's active rule, and every component on a route
     that has not carried `data-page` itself yet, then reads one property. */
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.page = pageKeyFor(pathname);
  }, [pathname]);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      menuButton.current?.focus();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => {
    const arm = () => setSettled(true);
    if (document.readyState === "complete") arm();
    else window.addEventListener("load", arm, { once: true });
    return () => window.removeEventListener("load", arm);
  }, []);

  const isActive = (href: string) => pathname.startsWith(href);

  return (
    <header className="shell-header">
      <GlassSurface className="shell-header__plate" settled={scrolled}>
        <div className="shell-header__bar">
          {/* The pronunciation sits beside the wordmark rather than inside it.
              WCAG 2.5.3 wants the accessible name to contain the link's visible
              text, and "/rise/" is visible; keeping it outside the anchor means
              the name can stay plain speech instead of a phonetic spelling. */}
          <div className="group flex items-center gap-2">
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
              className="text-caption text-ink-muted transition-colors group-hover:text-ink"
            >
              /rise/
            </span>
          </div>

          {/* One identity, one row. Every page keeps its place on the same
              line, in the same type, with no group captions or dividers. */}
          <nav aria-label="Primary" className="hidden items-baseline gap-2 lg:flex xl:gap-4">
            <ul className="flex items-baseline gap-2 xl:gap-4">
              {NAV_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    prefetch={settled ? undefined : false}
                    aria-current={isActive(item.href) ? "page" : undefined}
                    className={`tap relative whitespace-nowrap text-small transition-colors ${
                      isActive(item.href) ? "text-ink" : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    {item.label}
                    <span
                      aria-hidden="true"
                      className={`page-underline hw-slot absolute -bottom-1 left-0 w-full origin-left transition-transform duration-300 ${isActive(item.href) ? "scale-x-100" : "scale-x-0"}`}
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex items-center gap-4">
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
            <Magnet className="shell-action">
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
            <button
              ref={menuButton}
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="site-menu"
              aria-label={open ? "Close menu" : "Open menu"}
              data-open={open ? "true" : "false"}
              className="shell-header__menu-button hw-key lg:hidden"
            >
              <span className="shell-header__menu-glyph" aria-hidden="true">
                <span className="shell-header__menu-bar" />
                <span className="shell-header__menu-bar" />
              </span>
            </button>
          </div>
        </div>

        {open && (
          <nav
            id="site-menu"
            className="shell-header__menu pb-4 pt-2 lg:hidden"
            aria-label="Mobile"
          >
            <ul className="flex flex-col">
              {NAV_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={isActive(item.href) ? "page" : undefined}
                    className={`block py-2 text-small ${
                      isActive(item.href) ? "text-ink" : "text-ink-muted"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </GlassSurface>
    </header>
  );
}
