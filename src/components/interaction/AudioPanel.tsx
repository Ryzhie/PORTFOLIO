"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  CUE_NAMES,
  analyser,
  audioReport,
  cue,
  setEnabled,
  startMeter,
  unlock,
  type AudioReport,
  type CueName,
} from "./sound";
import { setPrefs, usePrefs } from "./prefs";
import "./AudioDebug.css";

/**
 * The phone diagnosis. Every line here is read from the engine; nothing is
 * inferred. Three states have to be told apart, because they look identical
 * from the outside — no engine at all, an engine that exists but never started,
 * and an engine running with signal going into the device.
 */
export function AudioPanel() {
  const prefs = usePrefs();
  const [report, setReport] = useState<AudioReport>(() => audioReport());
  const [peak, setPeak] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [hidden, setHidden] = useState(false);
  const samples = useRef<number[]>([]);
  const frame = useRef(0);

  const refresh = useCallback(() => setReport(audioReport()), []);

  /* Claimed before the first press, so the meter is in the graph before the
     first strike is scheduled. */
  useEffect(() => {
    startMeter();
  }, []);

  const sampleOnce = useCallback(() => {
    const tap = analyser();
    if (!tap) return;
    const frames = new Float32Array(tap.fftSize);
    tap.getFloatTimeDomainData(frames);
    let loudest = 0;
    for (let i = 0; i < frames.length; i += 1) {
      const value = Math.abs(frames[i]);
      if (value > loudest) loudest = value;
    }
    samples.current.push(loudest);
  }, []);

  /* A frame loop, not a timer: the window it has to cover is under half a
     second and a phone throttles a background interval to one tick a second,
     which lands after the strike has already finished. It stops itself. */
  const measure = useCallback(() => {
    analyser();
    samples.current = [];
    if (frame.current) cancelAnimationFrame(frame.current);
    const started = performance.now();
    const step = () => {
      sampleOnce();
      if (performance.now() - started < 500) {
        frame.current = requestAnimationFrame(step);
        return;
      }
      frame.current = 0;
      const top = samples.current.reduce((best, value) => (value > best ? value : best), 0);
      setPeak(samples.current.length ? top : null);
      refresh();
    };
    frame.current = requestAnimationFrame(step);
  }, [sampleOnce, refresh]);

  useEffect(() => {
    window.addEventListener("pointerdown", refresh, { capture: true, passive: true });
    return () => {
      window.removeEventListener("pointerdown", refresh, { capture: true });
      if (frame.current) cancelAnimationFrame(frame.current);
      frame.current = 0;
    };
  }, [refresh]);

  const fire = useCallback(
    (name: CueName) => {
      if (!prefs.sound) {
        setPrefs({ sound: true, decided: true });
        setEnabled(true);
      }
      /* Inside the click, synchronously: this press is the gesture that the
         engine has been waiting for since the page loaded. */
      unlock();
      /* The meter goes into the path before the strike, not after it: an
         analyser created mid-cue is still an empty window and reads zero. */
      measure();
      cue(name);
      refresh();
    },
    [prefs.sound, measure, refresh]
  );

  const all = useCallback(() => {
    CUE_NAMES.forEach((name, index) => {
      window.setTimeout(() => fire(name), index * 360);
    });
  }, [fire]);

  const line = useCallback(() => {
    const decibels = peak === null || peak <= 0 ? "none" : `${(20 * Math.log10(peak)).toFixed(1)} dBFS`;
    return [
      `RYZHE audio ${report.state}`,
      `created=${report.created}`,
      `sr=${report.sampleRate ?? "-"}`,
      `session=${report.session ?? "-"}`,
      `sound=${prefs.sound ? "on" : "off"}`,
      `vol=${prefs.volume}`,
      `calm=${prefs.calm}`,
      `played=${report.played}`,
      `last=${report.last ?? "-"}`,
      `owed=${report.owed ?? "-"}`,
      `bus=${decibels}`,
      `gesture=${report.gesture}`,
      `ua=${navigator.userAgent}`,
    ].join(" ");
  }, [report, prefs.sound, prefs.volume, prefs.calm, peak]);

  const copy = useCallback(async () => {
    const text = line();
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = document.createElement("textarea");
      area.value = text;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }, [line]);

  if (hidden) return null;

  const decibels = peak === null || peak <= 0 ? null : 20 * Math.log10(peak);
  const verdict = !report.supported
    ? "This browser has no Web Audio at all."
    : !report.created
      ? "No engine yet. Nothing has pressed the page since it loaded — tap a cue below."
      : report.state !== "running"
        ? `The engine exists but is ${report.state}, so every cue is dropped. A press is what starts it.`
        : decibels === null
          ? "The engine is running. Press a cue to measure what reaches the bus."
          : decibels < -60
            ? "Running, but nothing reached the bus. That is a bug in the page, not the phone."
            : "Running, with signal at the bus. If you still hear nothing, the phone is silencing it: the Ring/Silent switch, the media volume, or a Bluetooth route.";

  return (
    <section className="adbg text-caption" aria-label="Audio debug">
      <header className="adbg-head">
        <span className="adbg-title">Audio</span>
        <button type="button" className="adbg-close text-caption" onClick={() => setHidden(true)} aria-label="Hide the audio panel">
          Hide
        </button>
      </header>

      <p className="adbg-verdict">{verdict}</p>

      <dl className="adbg-rows">
        <div>
          <dt>state</dt>
          <dd>{report.state}</dd>
        </div>
        <div>
          <dt>bus</dt>
          <dd>{decibels === null ? "—" : `${decibels.toFixed(1)} dBFS`}</dd>
        </div>
        <div>
          <dt>rate</dt>
          <dd>{report.sampleRate ? `${report.sampleRate} Hz` : "—"}</dd>
        </div>
        <div>
          <dt>session</dt>
          <dd>{report.session ?? "not asked"}</dd>
        </div>
        <div>
          <dt>sound</dt>
          <dd>
            {prefs.sound ? "on" : "off"} at {prefs.volume}
          </dd>
        </div>
        <div>
          <dt>cues</dt>
          <dd>
            {report.played} played{report.owed ? `, ${report.owed} owed` : ""}
          </dd>
        </div>
      </dl>

      <div className="adbg-grid">
        {CUE_NAMES.map((name) => (
          <button key={name} type="button" className="adbg-cue text-caption" onClick={() => fire(name)}>
            {name}
          </button>
        ))}
      </div>

      <div className="adbg-foot">
        <button type="button" className="adbg-action text-caption" onClick={all}>
          Play every cue
        </button>
        <button type="button" className="adbg-action text-caption" onClick={copy}>
          {copied ? "Copied" : "Copy report"}
        </button>
      </div>
    </section>
  );
}
