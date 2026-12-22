"use client";

/**
 * One audio engine for the whole site: a mechanical keyboard built from noise
 * and resonance rather than sampled from a file.
 *
 * Each cue is a strike — a short noise transient, band-passed, for the switch
 * actuating; a resonant body, low-passed, for the case and cap thock; and on
 * releases a quiet spring ping. Pitch and noise start are jittered per strike,
 * so a repeated cue never sounds like a copy of the last one. The character is
 * a tactile thock: low enough to sit under the paper world, not a gaming
 * keyboard's click.
 *
 * Nothing exists before the visitor's first deliberate interaction — no
 * AudioContext, no buffer, no timer, no animation frame. While the site is
 * muted the context is suspended and every cue returns immediately. The level
 * is held here rather than in the header so a slider move, a stored preference
 * and a fresh page load all reach the same gain.
 */

export type CueName =
  | "hover"
  | "press"
  | "select"
  | "toggle-on"
  | "toggle-off"
  | "copy"
  | "back"
  | "forward"
  | "success"
  | "error";

const PEAK = 0.72;
const MAX_VOICES = 4;
const NOISE_SECONDS = 0.4;
const CLICK_SECONDS = 0.03;

interface Strike {
  /** Milliseconds after the cue was fired. */
  at: number;
  /** Relative weight of the whole strike. */
  gain: number;
  /** Band-pass centre of the actuation transient, Hz. */
  click: number;
  clickQ: number;
  clickGain: number;
  /** Resonant body, Hz, and its decay in seconds. */
  body: number;
  bodyGain: number;
  decay: number;
  /** Optional spring ping on release, Hz. */
  ping?: number;
  pingGain?: number;
}

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noise: AudioBuffer | null = null;
let enabled = false;
let level = 100;
let voices = 0;

const unit = () => (Math.max(0, Math.min(100, level)) / 100) * PEAK;

/** Created only from a gesture. Returns the shared context. */
function build(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (ctx) return ctx;
  const Ctor =
    window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  ctx = new Ctor();
  master = ctx.createGain();
  master.gain.value = unit();
  master.connect(ctx.destination);
  noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * NOISE_SECONDS), ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  return ctx;
}

export function setEnabled(on: boolean) {
  enabled = on;
  if (!ctx) return;
  master?.gain.setTargetAtTime(unit(), ctx.currentTime, 0.01);
  if (on) void ctx.resume();
  else void ctx.suspend();
}

/** 0–100. Applied at the current gain so a mute is never undone by a move. */
export function setLevel(value: number) {
  level = Math.max(0, Math.min(100, value));
  if (ctx && master) master.gain.setTargetAtTime(unit(), ctx.currentTime, 0.01);
}

export async function unlock() {
  const engine = build();
  if (!engine) return;
  if (!enabled) {
    void engine.suspend();
    return;
  }
  if (engine.state === "suspended") {
    try {
      await engine.resume();
    } catch {
      // the gesture was not trusted; the next one will try again
    }
  }
}

function strikeNow(s: Strike) {
  if (!ctx || !master || !noise) return;
  const t = ctx.currentTime + s.at / 1000;
  const detune = 1 + (Math.random() - 0.5) * 0.05;

  const src = ctx.createBufferSource();
  src.buffer = noise;
  const band = ctx.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = s.click * detune;
  band.Q.value = s.clickQ;
  const click = ctx.createGain();
  click.gain.setValueAtTime(0, t);
  click.gain.linearRampToValueAtTime(s.gain * s.clickGain, t + 0.0008);
  click.gain.exponentialRampToValueAtTime(0.0001, t + CLICK_SECONDS);
  src.connect(band).connect(click).connect(master);
  const offset = Math.random() * Math.max(0, noise.duration - CLICK_SECONDS - 0.02);
  src.start(t, offset, CLICK_SECONDS + 0.02);
  src.onended = () => {
    voices = Math.max(0, voices - 1);
  };
  voices += 1;

  const body = ctx.createOscillator();
  body.type = "sine";
  body.frequency.setValueAtTime(s.body * detune, t);
  const shape = ctx.createBiquadFilter();
  shape.type = "lowpass";
  shape.frequency.value = s.body * 5;
  const thock = ctx.createGain();
  thock.gain.setValueAtTime(0, t);
  thock.gain.linearRampToValueAtTime(s.gain * s.bodyGain, t + 0.0015);
  thock.gain.exponentialRampToValueAtTime(0.0001, t + s.decay);
  body.connect(shape).connect(thock).connect(master);
  body.start(t);
  body.stop(t + s.decay + 0.02);

  if (s.ping) {
    const ping = ctx.createOscillator();
    ping.type = "sine";
    ping.frequency.setValueAtTime(s.ping * detune, t);
    const ring = ctx.createGain();
    ring.gain.setValueAtTime(0, t);
    ring.gain.linearRampToValueAtTime(s.gain * (s.pingGain ?? 0.1), t + 0.001);
    ring.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
    ping.connect(ring).connect(master);
    ping.start(t);
    ping.stop(t + s.decay + 0.04);
  }
}

const key = (body: number, at = 0, gain = 1): Strike => ({
  at,
  gain,
  click: 2600 + (body - 168) * 2,
  clickQ: 1.1,
  clickGain: 0.085,
  body,
  bodyGain: 0.16,
  decay: 0.11,
});

const RECIPES: Record<CueName, Strike[]> = {
  // A light tick on a nav link. Quiet enough that moving the mouse across the
  // header never becomes a rattle.
  hover: [{ at: 0, gain: 0.3, click: 5200, clickQ: 2.2, clickGain: 0.05, body: 820, bodyGain: 0.03, decay: 0.03 }],
  press: [key(168)],
  select: [{ at: 0, gain: 1, click: 2200, clickQ: 1.0, clickGain: 0.1, body: 138, bodyGain: 0.2, decay: 0.145 }],
  // A switch going on: the press, then its release with the spring ringing.
  "toggle-on": [
    { at: 0, gain: 0.9, click: 2900, clickQ: 1.2, clickGain: 0.075, body: 185, bodyGain: 0.14, decay: 0.09 },
    { at: 44, gain: 0.55, click: 3600, clickQ: 1.6, clickGain: 0.05, body: 235, bodyGain: 0.06, decay: 0.06, ping: 2650, pingGain: 0.1 },
  ],
  "toggle-off": [
    { at: 0, gain: 0.5, click: 3500, clickQ: 1.6, clickGain: 0.05, body: 215, bodyGain: 0.06, decay: 0.06, ping: 2150, pingGain: 0.08 },
    key(162, 52),
  ],
  // Two or three keys in a quick roll, rising.
  copy: [key(205, 0, 0.8), key(240, 58, 0.95), key(272, 116, 0.75)],
  back: [{ at: 0, gain: 0.85, click: 2400, clickQ: 1.1, clickGain: 0.08, body: 150, bodyGain: 0.15, decay: 0.12 }],
  forward: [{ at: 0, gain: 0.85, click: 2600, clickQ: 1.1, clickGain: 0.08, body: 196, bodyGain: 0.14, decay: 0.1 }],
  success: [key(250, 0, 0.8), key(330, 72, 0.85)],
  error: [
    { at: 0, gain: 1.1, click: 1900, clickQ: 0.9, clickGain: 0.09, body: 132, bodyGain: 0.18, decay: 0.13 },
    { at: 84, gain: 1, click: 1700, clickQ: 0.9, clickGain: 0.09, body: 112, bodyGain: 0.18, decay: 0.15 },
  ],
};

export function cue(name: CueName) {
  if (!enabled || !ctx || !master || !noise) return;
  if (ctx.state !== "running") return;
  const recipe = RECIPES[name];
  if (!recipe) return;
  for (const strike of recipe) {
    if (voices >= MAX_VOICES) return;
    strikeNow(strike);
  }
}
