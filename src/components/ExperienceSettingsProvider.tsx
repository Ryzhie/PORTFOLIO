"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";

export type ThemeMode = "dark" | "paper";

interface ExperienceSettings {
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
  toggleTheme: () => void;
  soundEnabled: boolean;
  setSoundEnabled: (v: boolean) => void;
  effectsVolume: number;
  setEffectsVolume: (v: number) => void;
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
  const [effectsVolume, setEffectsVolumeState] = useState(() => {
    if (typeof window === "undefined") return 0.78;
    const saved = window.localStorage?.getItem("ryzhe-effects-volume");
    return saved !== null && Number.isFinite(Number(saved)) ? Number(saved) : 0.78;
  });
  const [clickSparks, setClickSparks] = useState<boolean>(true);
  const [spotlightCards, setSpotlightCards] = useState<boolean>(true);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const setEffectsVolume = useCallback((value: number) => {
    const next = Math.max(0, Math.min(1, value));
    setEffectsVolumeState(next);
    window.localStorage?.setItem("ryzhe-effects-volume", String(next));
  }, []);


  const setTheme = useCallback((mode: ThemeMode) => {
    setThemeState(mode);
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("data-theme", mode);
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "paper" : "dark");
  }, [theme, setTheme]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  const playTick = useCallback(
    (freq = 640, duration = 0.028) => {
      if (!soundEnabled || typeof window === "undefined") return;
      if ("vibrate" in navigator) navigator.vibrate?.(duration > 0.08 ? 14 : 6);
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtx) return;
        if (!audioCtxRef.current) {
          audioCtxRef.current = new AudioCtx();
        }
        const ctx = audioCtxRef.current;
        const play = () => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(freq, ctx.currentTime);
          osc.frequency.exponentialRampToValueAtTime(freq * 0.55, ctx.currentTime + duration);
          gain.gain.setValueAtTime(0.07 * effectsVolume, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + duration);
        };
        if (ctx.state === "suspended") {
          void ctx.resume().then(play);
        } else {
          play();
        }
      } catch {
        // Ignore audio context restriction errors silently
      }
    },
    [effectsVolume, soundEnabled]
  );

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
        playTick(540, 0.025);
        router.push(map[key]);
      } else if (key === "t") {
        playTick(720, 0.03);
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
        effectsVolume,
        setEffectsVolume,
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
