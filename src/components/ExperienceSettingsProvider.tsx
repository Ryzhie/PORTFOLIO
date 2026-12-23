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
    /* Apply synchronously. A `startViewTransition` cross-fade was measured at
       2.5 s on the canvas-heavy home route — it snapshots the whole page before
       the callback runs, so the very change the switch is asking for waited on
       the snapshot. The switch keeps its own immediate thumb response, and the
       surface reconciles on the same commit instead of behind a screenshot. */
    document.documentElement.setAttribute("data-theme", mode);
    setThemeState(mode);
  }, [persist]);

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "paper" : "dark");
  }, [theme, setTheme]);

  /* The head script has already painted the theme — the stored choice, or the
     system's when nothing is stored — so state starts blind and is brought in
     line here. Until it is, the applier below must not run: writing the
     initial "dark" over a paper system would be the flash the boot script
     exists to prevent. */
  const [synced, setSynced] = useState(false);
  useEffect(() => {
    const current = document.documentElement.getAttribute("data-theme");
    setThemeState(current === "paper" ? "paper" : "dark");
    setSynced(true);
  }, []);

  useEffect(() => {
    if (!synced) return;
    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.style.colorScheme = theme === "paper" ? "light" : "dark";
    // The status bar is painted from this tag, not from the page, so a phone
    // in paper keeps a dark bar until the tag follows the theme.
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", theme === "paper" ? themeColor.paper : themeColor.dark);
  }, [theme, synced]);

  // Every tick in the app routes through the one interaction engine, so the
  // dock panel's Sounds switch is the one authority over whether anything
  // sounds at all.
  const playTick = useCallback((_freq?: number, _duration?: number) => {
    cue("press");
  }, []);

  // Single-key keyboard shortcuts inspired by matthewtrent.me. They can be
  // switched off in the dock panel, which is what WCAG 2.1.4 asks of a bare
  // letter.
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
        a: "/about",
        e: "/explorations",
        g: "/gallery",
        j: "/journey",
        s: "/socials",
        p: "/projects",
      };

      if (map[key]) {
        playTick();
        router.push(map[key]);
      } else if (key === "t") {
        /* The theme switch by keyboard answers its own direction, as the
           panel's switch does: to paper is on, back to dark is off. */
        cue(theme === "dark" ? "toggle-on" : "toggle-off");
        toggleTheme();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router, playTick, toggleTheme, prefs.keys, theme]);

  return (
    <ExperienceContext.Provider
      value={{
        theme,
        setTheme,
        toggleTheme,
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
