"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronDown, Menu, X } from "lucide-react";
import { siteConfig } from "@/content/site";
import { useExperienceSettings } from "./ExperienceSettingsProvider";

const NAV_ITEMS = [
  { href: "/", label: "Home", keycap: "h" },
  { href: "/projects", label: "Projects", keycap: "p" },
  { href: "/writing", label: "Writing", keycap: "w" },
  { href: "/profile", label: "Profile", keycap: "r" },
  { href: "/about", label: "About", keycap: "a" },
  { href: "/certificates", label: "Certificates", keycap: "c" },
] as const;

function ToggleSwitch({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-4 py-1.5 text-xs text-ink-secondary hover:text-ink transition-colors"
    >
      <span>{label}</span>
      <span
        className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors ${
          checked ? "bg-accent" : "bg-surface-hover border border-rule-strong"
        }`}
      >
        <span
          className={`inline-block h-3 w-3 rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-3.5" : "translate-x-0.5"
          }`}
        />
      </span>
    </button>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [popover, setPopover] = useState<"socials" | "misc" | null>(null);
  const navRef = useRef<HTMLDivElement>(null);

  const {
    theme,
    toggleTheme,
    soundEnabled,
    setSoundEnabled,
    effectsVolume,
    setEffectsVolume,
    clickSparks,
    setClickSparks,
    spotlightCards,
    setSpotlightCards,
    playTick,
  } = useExperienceSettings();

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setPopover(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPopover(null);
        setMobileOpen(false);
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)
      ) {
        return;
      }
      if (e.key.toLowerCase() === "s") {
        playTick(600, 0.02);
        setPopover((p) => (p === "socials" ? null : "socials"));
      } else if (e.key.toLowerCase() === "m") {
        playTick(600, 0.02);
        setPopover((p) => (p === "misc" ? null : "misc"));
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClickOutside);
      window.removeEventListener("keydown", onKey);
    };
  }, [playTick]);

  return (
    <header className="sticky top-0 z-40">
      {/* Subtle top-left signal peel accent reminiscent of editorial zines */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-40 h-9 w-9 overflow-hidden hidden sm:block"
      >
        <div
          className="h-full w-full"
          style={{
            background:
              "linear-gradient(135deg, var(--color-signal) 0%, var(--color-signal) 48%, transparent 50%)",
            opacity: 0.9,
          }}
        />
      </div>

      <div
        ref={navRef}
        className="mx-auto flex max-w-[820px] items-center justify-between px-4 pt-3.5 pb-2 md:justify-center"
      >
        {/* Mobile brand + hamburger */}
        <Link
          href="/"
          className="glass-pill inline-flex items-baseline gap-2 rounded-full px-3.5 py-1.5 text-ink md:hidden"
        >
          <span className="font-serif text-lg leading-none">
            {siteConfig.name}
          </span>
          <span className="font-mono text-[10px] text-ink-muted">
            /{siteConfig.pronunciation}/
          </span>
        </Link>

        <button
          type="button"
          onClick={() => {
            playTick(560, 0.02);
            setMobileOpen((v) => !v);
          }}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-ink md:hidden"
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          <span>Menu</span>
        </button>

        {/* Desktop floating frosted glass pill navbar */}
        <nav
          aria-label="Site navigation"
          className="glass-pill relative hidden items-center gap-0.5 rounded-full px-2 py-1.5 md:flex"
        >
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => {
                  playTick(580, 0.022);
                  setPopover(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs transition-colors ${
                  isActive
                    ? "bg-surface-elevated text-ink font-medium"
                    : "text-ink-secondary hover:bg-surface-hover/60 hover:text-ink"
                }`}
              >
                <span>{item.label}</span>
                <kbd className="kbd-cap">{item.keycap}</kbd>
              </Link>
            );
          })}

          <span className="mx-1 h-4 w-px bg-rule" aria-hidden="true" />

          {/* Socials Popover Trigger */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                playTick(620, 0.022);
                setPopover((p) => (p === "socials" ? null : "socials"));
              }}
              aria-expanded={popover === "socials"}
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs transition-colors ${
                popover === "socials"
                  ? "bg-surface-elevated text-ink"
                  : "text-ink-secondary hover:bg-surface-hover/60 hover:text-ink"
              }`}
            >
              <span>Socials</span>
              <kbd className="kbd-cap">s</kbd>
              <ChevronDown className="h-3 w-3 text-ink-muted" />
            </button>

            {popover === "socials" && (
              <div className="glass-pill absolute right-0 top-11 w-60 rounded-xl p-2 text-xs">
                <div className="px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted border-b border-rule mb-1">
                  Verified Links
                </div>
                <ul className="space-y-0.5">
                  {siteConfig.links.map((link) => (
                    <li key={link.label}>
                      <div className="flex items-center justify-between rounded-lg px-2.5 py-2 hover:bg-surface-hover/70 transition-colors">
                        <div>
                          <p className="text-ink font-medium">{link.label}</p>
                          <p className="font-mono text-[10px] text-ink-muted">
                            {link.value}
                          </p>
                        </div>
                        <ArrowRight className="h-3.5 w-3.5 text-ink-muted" />
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Misc. Settings Popover Trigger */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                playTick(640, 0.022);
                setPopover((p) => (p === "misc" ? null : "misc"));
              }}
              aria-expanded={popover === "misc"}
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs transition-colors ${
                popover === "misc"
                  ? "bg-surface-elevated text-ink"
                  : "text-ink-secondary hover:bg-surface-hover/60 hover:text-ink"
              }`}
            >
              <span>Misc.</span>
              <kbd className="kbd-cap">m</kbd>
            </button>

            {popover === "misc" && (
              <div className="glass-pill absolute right-0 top-11 w-60 rounded-xl p-3 space-y-1">
                <div className="pb-1.5 mb-1 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted border-b border-rule flex items-center justify-between">
                  <span>Preferences</span>
                  <kbd className="kbd-cap">t</kbd>
                </div>
                <ToggleSwitch
                  label={theme === "paper" ? "Paper Mode (Light)" : "Editorial Dark"}
                  checked={theme === "paper"}
                  onChange={() => {
                    playTick(720, 0.025);
                    toggleTheme();
                  }}
                />
                <ToggleSwitch
                  label="Sound Effects"
                  checked={soundEnabled}
                  onChange={(v) => {
                    setSoundEnabled(v);
                    if (v) playTick(760, 0.025);
                  }}
                />
                <label className="mt-1 block border-t border-rule pt-2 text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                  <span className="flex items-center justify-between"><span>Effects volume</span><span>{Math.round(effectsVolume * 100)}%</span></span>
                  <input aria-label="Effects volume" type="range" min="0" max="100" value={Math.round(effectsVolume * 100)} onChange={(event) => setEffectsVolume(Number(event.target.value) / 100)} className="elastic-slider mt-2" />
                </label>
                <ToggleSwitch
                  label="Click Sparks"
                  checked={clickSparks}
                  onChange={(v) => {
                    playTick(620, 0.02);
                    setClickSparks(v);
                  }}
                />
                <ToggleSwitch
                  label="Spotlight Cards"
                  checked={spotlightCards}
                  onChange={(v) => {
                    playTick(620, 0.02);
                    setSpotlightCards(v);
                  }}
                />
              </div>
            )}
          </div>
        </nav>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="glass-pill mx-4 mt-1 rounded-2xl p-3 md:hidden"
        >
          <ul className="divide-y divide-rule">
            {NAV_ITEMS.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => {
                      playTick(560, 0.02);
                      setMobileOpen(false);
                    }}
                    className={`flex items-center justify-between px-2 py-2.5 text-sm ${
                      isActive ? "text-accent font-medium" : "text-ink"
                    }`}
                  >
                    <span>{item.label}</span>
                    <kbd className="kbd-cap">{item.keycap}</kbd>
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="mt-2 pt-2 rule-t px-2 space-y-1">
            <ToggleSwitch
              label={theme === "paper" ? "Paper Mode (Light)" : "Editorial Dark"}
              checked={theme === "paper"}
              onChange={() => toggleTheme()}
            />
            <ToggleSwitch
              label="Sound Effects"
              checked={soundEnabled}
              onChange={setSoundEnabled}
            />
            <ToggleSwitch
              label="Click Sparks"
              checked={clickSparks}
              onChange={setClickSparks}
            />
          </div>
        </nav>
      )}
    </header>
  );
}
