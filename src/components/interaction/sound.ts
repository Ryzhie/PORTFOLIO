"use client";

/**
 * One audio engine for the whole site: uisfx's `zen` pack — pure tones, dry
 * wood and washi detail, the closest thing to paper and instrumentation in the
 * library. Nothing is created until a cue is asked for, and every cue is a
 * no-op until the visitor's first deliberate interaction has enabled sound.
 *
 * The level is held here rather than in the header so a slider move, a stored
 * preference and a fresh page load all reach the same gain.
 */

import { createUISFX, type CueName, type UISFXPlayer } from "uisfx";

const PACK = "zen";
const PEAK = 0.72;

let player: UISFXPlayer | null = null;
let booted = false;
let level = 100;

function gain(value: number) {
  return (Math.max(0, Math.min(100, value)) / 100) * PEAK;
}

function ensure(): UISFXPlayer | null {
  if (typeof window === "undefined") return null;
  if (!player) {
    player = createUISFX({ pack: PACK, volume: gain(level), enabled: false, maxVoices: 4 });
  }
  return player;
}

export function setEnabled(on: boolean) {
  const engine = ensure();
  if (!engine) return;
  engine.setVolume(gain(level));
  engine.setEnabled(on);
}

/** 0–100. Applied at the current gain so a mute is never undone by a move. */
export function setLevel(value: number) {
  level = Math.max(0, Math.min(100, value));
  ensure()?.setVolume(gain(level));
}

export async function unlock() {
  const engine = ensure();
  if (!engine) return;
  const ok = await engine.unlock();
  if (ok && !booted) {
    booted = true;
    void engine.preload(["hover", "press", "select", "toggle-on", "toggle-off", "copy"]);
  }
}

export function cue(name: CueName) {
  if (!player || !player.isEnabled()) return;
  player.play(name);
}
