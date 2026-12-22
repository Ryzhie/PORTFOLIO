"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, Moon, Sun, X } from "lucide-react";
import { siteConfig } from "@/content/site";
import { ghostMark } from "@/content/mark";
import { LayeredWord } from "./LayeredWord";
import { useExperienceSettings } from "./ExperienceSettingsProvider";
import { SquishSwitch } from "./interaction/SquishSwitch";
import { SoundToggle } from "./interaction/SoundToggle";

const NAV_ITEMS = siteConfig.nav;

export function SiteHeader() {
  const pathname = usePathname();
  const { theme, setTheme } = useExperienceSettings();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const isActive = (href: string) => pathname.startsWith(href);

  return (
    <header
      className={`sticky top-0 z-50 transition-colors duration-300 ${ scrolled ? "border-b border-rule bg-canvas" : "border-b border-transparent" }`}
    >
      <div className="mx-auto flex h-16 max-w-page items-center justify-between px-4 md:px-8">
        <Link
          href="/"
          aria-label="RYZHE, said like rise — home"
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
              aria-current={isActive(item.href) ? "page" : undefined}
              className={`relative text-small transition-colors ${ isActive(item.href) ? "text-ink" : "text-ink-muted hover:text-ink" }`}
            >
              {item.label}
              <span
                aria-hidden="true"
                className={`absolute -bottom-1 left-0 h-px w-full origin-left bg-ink transition-transform duration-300 ${ isActive(item.href) ? "scale-x-100" : "scale-x-0" }`}
              />
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-4">
          <span className="flex items-center gap-2">
            <span className="text-ink-muted" aria-hidden="true">
              {theme === "dark" ? <Sun size={13} /> : <Moon size={13} />}
            </span>
            <SquishSwitch
              checked={theme === "paper"}
              onChange={(paper) => setTheme(paper ? "paper" : "dark")}
              label={`${theme === "dark" ? "Dark" : "Paper"} theme — switch to ${theme === "dark" ? "paper" : "dark"}`}
            />
          </span>
          <SoundToggle />
          <a
            href={`mailto:${siteConfig.links[0].value}`}
            className="hidden border-b border-rule pb-1 text-small text-ink-secondary transition-colors hover:border-ink hover:text-ink sm:inline"
          >
            Write to me
          </a>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label="Menu"
            className="text-ink md:hidden"
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {open && (
        <nav
          className="border-t border-rule bg-canvas px-4 py-2 md:hidden"
          aria-label="Mobile"
        >
          <ul className="flex flex-col">
            {siteConfig.allPages.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={`block py-2 text-small ${ pathname === item.href ? "text-ink" : "text-ink-muted" }`}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
