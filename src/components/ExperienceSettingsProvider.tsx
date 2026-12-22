"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { cue } from "./interaction/sound";
import { usePrefs } from "./interaction/prefs";
import themeColor from "../../theme-color.json";

export type ThemeMode = "dark" | "paper";

const THEME_KEY = "ryzhe:theme";

interface ExperienceSettings {
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
  toggleTheme: () => void;
  soundEnabled: boolean;
  setSoundEnabled: (v: boolean) => void;
  clickSparks: boolean;
  setClickSparks: (v: boolean) => void;
  spotlightCards: boolean;
  setSpotlightCards: (v: boolean) => void;
  playTick: (freq?: number, duration?: number) => void;
}

const ExperienceContext = createContext<ExperienceSettings | null>(null);

export function ExperienceSettingsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const prefs = usePrefs();
  const [theme, setThemeState] = useState<ThemeMode>("dark");
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [clickSparks, setClickSparks] = useState<boolean>(true);
  const [spotlightCards, setSpotlightCards] = useState<boolean>(true);

  const persist = useCallback((mode: ThemeMode) => {
    try {
      window.localStorage.setItem(THEME_KEY, mode);
    } catch {
      // private mode: the theme simply does not survive the reload
    }
  }, []);

  const setTheme = useCallback((mode: ThemeMode) => {
    if (typeof document === "undefined") {
      setThemeState(mode);
      return;
    }
    persist(mode);
    const apply = () => {
      document.documentElement.setAttribute("data-theme", mode);
      setThemeState(mode);
    };
    // Cross-fade the whole surface when the platform offers view transitions.
    // Interruptible, and skipped entirely under reduced motion.
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { finished: Promise<void> };
    };
    if (!reduce && typeof doc.startViewTransition === "function") {
      doc.startViewTransition(apply);
    } else {
      apply();
    }
  }, [persist]);

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "paper" : "dark");
  }, [theme, setTheme]);

  // The head script has already painted the stored theme; this only brings the
  // React state in line with what is on screen.
  useEffect(() => {
    const current = document.documentElement.getAttribute("data-theme");
    if (current === "paper" || current === "dark") setThemeState(current);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.style.colorScheme = theme === "paper" ? "light" : "dark";
    // The status bar is painted from this tag, not from the page, so a phone
    // in paper keeps a dark bar until the tag follows the theme.
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", theme === "paper" ? themeColor.paper : themeColor.dark);
  }, [theme]);

  // Every tick in the app routes through the one interaction engine, so the
  // header's mute switch is authoritative instead of one of several.
  const playTick = useCallback((_freq?: number, _duration?: number) => {
    cue("press");
  }, []);

  // Single-key keyboard shortcuts inspired by matthewtrent.me. They can be
  // switched off in the footer, which is what WCAG 2.1.4 asks of a bare letter.
  useEffect(() => {
    if (!prefs.keys) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      const key = e.key.toLowerCase();
      const map: Record<string, string> = {
        h: "/",
        p: "/projects",
        w: "/writing",
        r: "/profile",
        a: "/about",
      };

      if (map[key]) {
        playTick();
        router.push(map[key]);
      } else if (key === "t") {
        playTick();
        toggleTheme();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router, playTick, toggleTheme, prefs.keys]);

  return (
    <ExperienceContext.Provider
      value={{
        theme,
        setTheme,
        toggleTheme,
        soundEnabled,
        setSoundEnabled,
        clickSparks,
        setClickSparks,
        spotlightCards,
        setSpotlightCards,
        playTick,
      }}
    >
      {children}
    </ExperienceContext.Provider>
  );
}

export function useExperienceSettings() {
  const ctx = useContext(ExperienceContext);
  if (!ctx) {
    throw new Error(
      "useExperienceSettings must be used inside ExperienceSettingsProvider"
    );
  }
  return ctx;
}
