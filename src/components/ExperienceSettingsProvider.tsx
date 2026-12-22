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

export type ThemeMode = "dark" | "paper";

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
  const [theme, setThemeState] = useState<ThemeMode>("dark");
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [clickSparks, setClickSparks] = useState<boolean>(true);
  const [spotlightCards, setSpotlightCards] = useState<boolean>(true);

  const setTheme = useCallback((mode: ThemeMode) => {
    if (typeof document === "undefined") {
      setThemeState(mode);
      return;
    }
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
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "paper" : "dark");
  }, [theme, setTheme]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  // Every tick in the app routes through the one interaction engine, so the
  // header's mute switch is authoritative instead of one of several.
  const playTick = useCallback((_freq?: number, _duration?: number) => {
    cue("press");
  }, []);

  // Single-key keyboard shortcuts inspired by matthewtrent.me
  useEffect(() => {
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
  }, [router, playTick, toggleTheme]);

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
