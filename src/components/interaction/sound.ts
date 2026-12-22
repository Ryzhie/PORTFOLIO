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
let tap: AnalyserNode | null = null;
let meter = false;
let enabled = false;
let level = 100;
let voices = 0;
/** A cue asked for while a resume was still resolving. */
let owed: CueName | null = null;
let played = 0;
let last: CueName | null = null;
let session: string | null = null;

type SessionNavigator = Navigator & { audioSession?: { type: string } };

/** Inside a trusted gesture. Both engines expose this; without it, assume yes. */
function inGesture() {
  const live = typeof navigator === "undefined" ? undefined : navigator.userActivation;
  return !live || live.isActive;
}

/**
 * iOS gives a page the *ambient* audio session, and the Ring/Silent switch
 * silences ambient — which is why a phone on silent plays no cue while every
 * node in the graph is running. `playback` is the one type that ignores the
 * switch. Feature-detected; where it is absent the browser has already picked
 * a type and we leave it alone.
 */
function claimSession() {
  const nav = navigator as SessionNavigator;
  if (!nav.audioSession) {
    session = "none";
    return;
  }
  try {
    nav.audioSession.type = "playback";
    session = nav.audioSession.type;
  } catch {
    session = "refused";
  }
}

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
  /* A resume lands a tick after the gesture that asked for it, and an
     interruption (an app switch, a call, the lock screen) leaves the context
     stopped until something starts it again. Both end here. */
  ctx.onstatechange = () => {
    if (ctx && ctx.state === "running") settle();
  };
  if (meter) insertMeter();
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && enabled && ctx && ctx.state !== "running") {
      void ctx.resume().catch(() => {});
    }
  });
  return ctx;
}

/** Play whatever a gesture asked for while the context was starting. */
function settle() {
  const name = owed;
  owed = null;
  if (name) play(name);
}

export function setEnabled(on: boolean) {
  enabled = on;
  if (!ctx) return;
  master?.gain.setTargetAtTime(unit(), ctx.currentTime, 0.01);
  if (on) {
    if (ctx.state !== "running") void ctx.resume().catch(() => {});
  } else if (ctx.state === "running") {
    void ctx.suspend();
  }
}

/** 0–100. Applied at the current gain so a mute is never undone by a move. */
export function setLevel(value: number) {
  level = Math.max(0, Math.min(100, value));
  if (ctx && master) master.gain.setTargetAtTime(unit(), ctx.currentTime, 0.01);
}

/**
 * Started from a gesture, synchronously: iOS only grants a start to a call
 * made inside a trusted event, so nothing here may be deferred to a promise
 * callback. Safe to call on every gesture — it returns at once once running.
 */
export function unlock() {
  const engine = build();
  if (!engine) return;
  claimSession();
  if (!enabled) {
    if (engine.state === "running") void engine.suspend();
    return;
  }
  if (engine.state !== "running") {
    // A refusal (an untrusted gesture, an interrupted session) leaves the
    // context where it is; the next gesture tries again, and `owed` holds the
    // cue until one lands.
    void engine.resume().catch(() => {});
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
  if (!enabled) return;
  if (!ctx) {
    /* A phone has no hover: the tap that asks for a cue is also the only
       chance the engine has to start. */
    if (!inGesture()) return;
    unlock();
  }
  if (!ctx || !master || !noise) return;
  if (ctx.state !== "running") {
    if (ctx.state === "closed") return;
    owed = name;
    void ctx.resume().catch(() => {
      if (owed === name) owed = null;
    });
    return;
  }
  play(name);
}

function play(name: CueName) {
  const recipe = RECIPES[name];
  if (!recipe || !ctx || !master || !noise) return;
  played += 1;
  last = name;
  for (const strike of recipe) {
    if (voices >= MAX_VOICES) return;
    strikeNow(strike);
  }
}

/* ── diagnosis ─────────────────────────────────────────────────────────────
   Read by `?audio=debug`. Nothing here runs unless that panel is open. */

export const CUE_NAMES: CueName[] = [
  "hover",
  "press",
  "select",
  "toggle-on",
  "toggle-off",
  "copy",
  "back",
  "forward",
  "success",
  "error",
];

export interface AudioReport {
  supported: boolean;
  created: boolean;
  state: string;
  sampleRate: number | null;
  baseLatency: number | null;
  enabled: boolean;
  level: number;
  voices: number;
  owed: CueName | null;
  played: number;
  last: CueName | null;
  session: string | null;
  gesture: boolean;
}

/** Every value here is a fact the page can observe; none of it is inferred. */
export function audioReport(): AudioReport {
  const Ctor =
    typeof window === "undefined"
      ? undefined
      : window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  return {
    supported: Boolean(Ctor),
    created: Boolean(ctx),
    state: ctx ? ctx.state : "none",
    sampleRate: ctx ? ctx.sampleRate : null,
    baseLatency: ctx && typeof ctx.baseLatency === "number" ? ctx.baseLatency : null,
    enabled,
    level,
    voices,
    owed,
    played,
    last,
    session,
    gesture: typeof navigator !== "undefined" && Boolean(navigator.userActivation?.hasBeenActive),
  };
}

/**
 * A tap on the master bus, so the panel can show whether the engine is
 * producing signal at all. That distinction is the whole diagnosis: a phone
 * that hears nothing while this meter moves is silenced outside the page.
 */
/**
 * In the path, not beside it. An analyser fed by a branch that ends in a
 * zero-gain node is pruned out of rendering — it reads zeros — and a parallel
 * branch at full gain would double the sound. The analyser passes its input
 * through unchanged, so the master goes into it and it becomes the output.
 */
function insertMeter() {
  if (!ctx || !master || tap) return;
  tap = ctx.createAnalyser();
  tap.fftSize = 2048;
  master.disconnect();
  master.connect(tap);
  tap.connect(ctx.destination);
}

/**
 * Asked for by `?audio=debug` before the visitor's first press, so the meter
 * is already in the graph when the first cue is scheduled. Inserting it later
 * leaves the first strike unmeasured.
 */
export function startMeter(): AnalyserNode | null {
  meter = true;
  insertMeter();
  return tap;
}

export function analyser(): AnalyserNode | null {
  return meter ? startMeter() : null;
}
