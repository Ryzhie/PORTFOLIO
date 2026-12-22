"use client";

/**
 * One audio engine for the whole site: uisfx's `zen` pack — pure tones, dry
 * wood and washi detail, the closest thing to paper and instrumentation in the
 * library. Nothing is created until a cue is asked for, and every cue is a
 * no-op until the visitor's first deliberate interaction has enabled sound.
 */

import { createUISFX, type CueName, type UISFXPlayer } from "uisfx";

const PACK = "zen";
const VOLUME = 0.72;

let player: UISFXPlayer | null = null;
let booted = false;

function ensure(): UISFXPlayer | null {
  if (typeof window === "undefined") return null;
  if (!player) {
    player = createUISFX({ pack: PACK, volume: VOLUME, enabled: false, maxVoices: 4 });
  }
  return player;
}

export function setEnabled(on: boolean) {
  ensure()?.setEnabled(on);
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
