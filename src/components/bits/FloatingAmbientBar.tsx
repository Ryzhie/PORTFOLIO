"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, Pause, Play, Radio } from "lucide-react";
import { useExperienceSettings } from "../ExperienceSettingsProvider";

/**
 * Floating bottom-center glass pill inspired by matthewtrent.me's Radio bar.
 * Generates a gentle, subtle Web Audio ambient focus tone (zero external audio files).
 */
export function FloatingAmbientBar() {
  const { playTick, theme, toggleTheme } = useExperienceSettings();
  const [playing, setPlaying] = useState(false);
  const [showTop, setShowTop] = useState(false);
  const audioRef = useRef<{
    ctx: AudioContext;
    gain: GainNode;
    oscA: OscillatorNode;
    oscB: OscillatorNode;
  } | null>(null);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 420);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        try {
          audioRef.current.oscA.stop();
          audioRef.current.oscB.stop();
          void audioRef.current.ctx.close();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const toggleAmbient = () => {
    playTick(playing ? 400 : 620, 0.03);
    if (playing) {
      if (audioRef.current) {
        audioRef.current.gain.gain.setTargetAtTime(
          0.0001,
          audioRef.current.ctx.currentTime,
          0.12
        );
      }
      setPlaying(false);
      return;
    }

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!audioRef.current) {
        const ctx = new AudioCtx();
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, ctx.currentTime);
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 260;

        const oscA = ctx.createOscillator();
        oscA.type = "sine";
        oscA.frequency.value = 110;

        const oscB = ctx.createOscillator();
        oscB.type = "triangle";
        oscB.frequency.value = 164.81;

        oscA.connect(filter);
        oscB.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        oscA.start();
        oscB.start();
        audioRef.current = { ctx, gain, oscA, oscB };
      } else if (audioRef.current.ctx.state === "suspended") {
        void audioRef.current.ctx.resume();
      }
      audioRef.current.gain.gain.setTargetAtTime(
        0.04,
        audioRef.current.ctx.currentTime,
        0.35
      );
      setPlaying(true);
    } catch {
      // ignore if browser blocks audio
    }
  };

  return (
    <div className="fixed bottom-4 left-1/2 z-40 -translate-x-1/2">
      <div className="glass-pill flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs">
        <button
          type="button"
          onClick={toggleAmbient}
          className="inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-ink transition-colors hover:bg-surface-hover/70"
          aria-pressed={playing}
          aria-label={playing ? "Pause ambient hum" : "Play ambient focus hum"}
        >
          <Radio className={`h-3.5 w-3.5 ${playing ? "text-accent" : "text-ink-muted"}`} />
          <span className="font-mono text-[11px] uppercase tracking-[0.12em]">
            {playing ? "Focus On" : "Focus"}
          </span>
          {playing ? (
            <Pause className="h-3 w-3 text-accent" />
          ) : (
            <Play className="h-3 w-3 text-ink-muted" />
          )}
        </button>

        <span className="h-3.5 w-px bg-rule" aria-hidden="true" />

        <button
          type="button"
          onClick={() => {
            playTick(700, 0.025);
            toggleTheme();
          }}
          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted transition-colors hover:bg-surface-hover/70 hover:text-ink"
          aria-label="Toggle dark or archival paper theme"
        >
          <span
            className={`h-2 w-2 rounded-full border border-rule-strong ${
              theme === "dark" ? "bg-[#0D0E10]" : "bg-[#FBFBF9]"
            }`}
          />
          <span>{theme === "dark" ? "Dark" : "Paper"}</span>
        </button>

        {showTop && (
          <>
            <span className="h-3.5 w-px bg-rule" aria-hidden="true" />
            <button
              type="button"
              onClick={() => {
                playTick(600, 0.02);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              aria-label="Scroll back to top"
              className="flex h-6 w-6 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-surface-hover/70 hover:text-ink"
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
