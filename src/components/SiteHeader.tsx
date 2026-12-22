"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Menu, Moon, Sun, X } from "lucide-react";
import { siteConfig } from "@/content/site";
import { ghostMark } from "@/content/mark";
import { LayeredWord } from "./LayeredWord";
import { useExperienceSettings } from "./ExperienceSettingsProvider";
import { SquishSwitch } from "./interaction/SquishSwitch";
import { SoundToggle } from "./interaction/SoundToggle";
import { GlassSurface } from "./shell/GlassSurface";
import { Magnet } from "./shell/Magnet";
import { BorderGlow } from "./shell/BorderGlow";

const NAV_ITEMS = siteConfig.nav;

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
          <Link
            href="/"
            aria-label="RYZHE, said like rise — home"
            data-cursor-target=""
            className="group flex items-center gap-2"
          >
            <LayeredWord
              className="font-display text-title font-medium text-ink"
              opacity={ghostMark.opacity.header}
            >
              RYZHE
            </LayeredWord>
            <span
              aria-hidden="true"
              className="text-caption text-ink-muted transition-colors group-hover:text-ink"
            >
              /rise/
            </span>
          </Link>

          <nav className="hidden items-center gap-8 md:flex" aria-label="Primary">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                prefetch={settled ? undefined : false}
                aria-current={isActive(item.href) ? "page" : undefined}
                className={`relative text-small transition-colors ${isActive(item.href) ? "text-ink" : "text-ink-muted hover:text-ink"}`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute -bottom-1 left-0 h-px w-full origin-left bg-ink transition-transform duration-300 ${isActive(item.href) ? "scale-x-100" : "scale-x-0"}`}
                />
              </Link>
            ))}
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
                  className="border border-rule px-2 py-1 text-small text-ink-secondary transition-colors hover:border-rule-strong hover:text-ink"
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
              className="p-1 text-ink md:hidden"
            >
              {open ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {open && (
          <nav
<<<<<<< HEAD
            id="site-menu"
=======
>>>>>>> dfde41d (Polish pass: one gutter, header on the page's vertical, article leading, a band for the measurement, and two loops that park)
            className="shell-header__menu pb-4 pt-2 md:hidden"
            aria-label="Mobile"
          >
            <ul className="flex flex-col">
              {siteConfig.allPages.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={pathname === item.href ? "page" : undefined}
                    className={`block py-2 text-small ${pathname === item.href ? "text-ink" : "text-ink-muted"}`}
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
