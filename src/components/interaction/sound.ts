"use client";

/**
 * One audio engine for the whole site. Two voices, one switch:
 *
 * 1. **Sampled** — three cues from the Botanica free pack (see CREDITS.md),
 *    trimmed, level-matched and played back with a small randomised rate. This
 *    is what a visitor hears.
 * 2. **Synthesised** — a procedural keyboard kept in this file as the fallback
 *    for the first cue after unlock (before the files have decoded) and for
 *    any browser where the fetch fails. It is one commit away from being the
 *    only voice again: drop the SAMPLES table and `sampled()` never runs.
 *
 * The gain is fixed and quiet: a texture under the page, not a control the
 * visitor can turn up. On and off is the footer's Sounds switch.
 *
 * Nothing exists before the visitor's first deliberate interaction — no
 * AudioContext, no buffer, no request, no timer. Files are fetched from inside
 * `unlock()`, so no cue is downloaded until the visitor has asked for sound.
 * While the site is muted the context is suspended and every cue returns
 * immediately.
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

/** Fixed bus gain, ≈ −18 dBFS at full strike. Never exposed to the visitor. */
export const GAIN = 0.12;

/**
 * The sampled pack. Each file is peak-normalised to −19.8 dBFS and plays
 * through `1 / GAIN`, so what leaves the fixed bus is the same −19.8 dBFS the
 * synthesiser was measured at.
 */
const SAMPLES = { press: "/sfx/press.wav", select: "/sfx/select.wav", copy: "/sfx/copy.wav" } as const;
type SampleName = keyof typeof SAMPLES;

const buffers = new Map<SampleName, AudioBuffer>();
let loading: Promise<void> | null = null;
const MAX_VOICES = 4;
const NOISE_SECONDS = 0.3;
const ATTACK = 0.005;

interface Strike {
  /** Milliseconds after the cue was fired. */
  at: number;
  /** Relative weight of the whole strike. */
  gain: number;
  /** Body pitch, Hz, its weight and its decay in seconds. */
  body: number;
  bodyGain: number;
  decay: number;
  /** Soft noise breath under the body: weight and low-pass corner, Hz. */
  air: number;
  airHz: number;
}

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noise: AudioBuffer | null = null;
let tap: AnalyserNode | null = null;
let meter = false;
let enabled = false;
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

/** Created only from a gesture. Returns the shared context. */
function build(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (ctx) return ctx;
  const Ctor =
    window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  ctx = new Ctor();
  master = ctx.createGain();
  master.gain.value = GAIN;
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
  if (on) {
    if (ctx.state !== "running") void ctx.resume().catch(() => {});
  } else if (ctx.state === "running") {
    void ctx.suspend();
  }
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
  void loadSamples(engine);
}

/**
 * Fetched only from a gesture, decoded once. Failure is silent: the synthesiser
 * is already wired as the fallback, so a missing file costs character, not
 * function.
 */
function loadSamples(engine: AudioContext) {
  if (loading || buffers.size === Object.keys(SAMPLES).length) return;
  loading = Promise.all(
    (Object.keys(SAMPLES) as SampleName[]).map(async (name) => {
      try {
        const response = await fetch(SAMPLES[name]);
        if (!response.ok) return;
        const data = await response.arrayBuffer();
        buffers.set(name, await engine.decodeAudioData(data));
      } catch {
        // the synthesiser covers this cue
      }
    })
  ).then(() => {
    loading = null;
  });
}

interface Hit {
  /** Milliseconds after the cue was fired. */
  at: number;
  sample: SampleName;
  gain: number;
  rate: number;
}

/** One cue as the sampled pack plays it: what the synthesiser table says, in samples. */
const HITS: Record<CueName, Hit[]> = {
  // The same key, touched rather than pressed: quieter and a little brighter.
  hover: [{ at: 0, sample: "press", gain: 0.4, rate: 1.08 }],
  press: [{ at: 0, sample: "press", gain: 1, rate: 1 }],
  select: [{ at: 0, sample: "select", gain: 1, rate: 1 }],
  // Down, then the softer gleam as it settles; the reverse for off.
  "toggle-on": [
    { at: 0, sample: "press", gain: 0.95, rate: 1 },
    { at: 70, sample: "select", gain: 0.6, rate: 1 },
  ],
  "toggle-off": [
    { at: 0, sample: "select", gain: 0.6, rate: 0.95 },
    { at: 70, sample: "press", gain: 0.95, rate: 1 },
  ],
  copy: [{ at: 0, sample: "copy", gain: 1, rate: 1 }],
  back: [{ at: 0, sample: "press", gain: 0.8, rate: 0.94 }],
  forward: [{ at: 0, sample: "press", gain: 0.8, rate: 1.06 }],
  success: [
    { at: 0, sample: "press", gain: 0.9, rate: 1 },
    { at: 90, sample: "press", gain: 0.85, rate: 1.3 },
  ],
  error: [
    { at: 0, sample: "press", gain: 1.1, rate: 0.82 },
    { at: 100, sample: "press", gain: 1.1, rate: 0.7 },
  ],
};

/** True when every sample a cue needs has decoded. */
function sampled(name: CueName) {
  return HITS[name].every((hit) => buffers.has(hit.sample));
}

function hitNow(hit: Hit) {
  if (!ctx || !master) return;
  const buffer = buffers.get(hit.sample);
  if (!buffer) return;
  const t = ctx.currentTime + hit.at / 1000;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  /* ±1.5 % of rate: enough that a repeat is never a copy of the last one, and
     small enough that the cue never sounds like a different sound. */
  source.playbackRate.value = hit.rate * (1 + (Math.random() - 0.5) * 0.03);
  const level = ctx.createGain();
  level.gain.value = hit.gain / GAIN;
  source.connect(level).connect(master);
  source.start(t);
  source.onended = () => {
    voices = Math.max(0, voices - 1);
  };
  voices += 1;
}

function strikeNow(s: Strike) {
  if (!ctx || !master || !noise) return;
  const t = ctx.currentTime + s.at / 1000;
  const detune = 1 + (Math.random() - 0.5) * 0.04;
  const level = s.gain;

  /* The breath: noise through a low-pass with a slow attack, so the onset has
     no edge. This replaces the high band-passed tick of a clicky switch. */
  const src = ctx.createBufferSource();
  src.buffer = noise;
  const soften = ctx.createBiquadFilter();
  soften.type = "lowpass";
  soften.frequency.value = s.airHz;
  soften.Q.value = 0.7;
  const air = ctx.createGain();
  air.gain.setValueAtTime(0, t);
  air.gain.linearRampToValueAtTime(level * s.air, t + ATTACK);
  air.gain.exponentialRampToValueAtTime(0.0001, t + ATTACK + 0.03);
  src.connect(soften).connect(air).connect(master);
  const offset = Math.random() * Math.max(0, noise.duration - 0.06);
  src.start(t, offset, 0.06);
  src.onended = () => {
    voices = Math.max(0, voices - 1);
  };
  voices += 1;

  /* The body: a sine and its octave under one low-pass, both fading in over
     the attack and out over a short decay, so it settles rather than knocks. */
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = s.body * 3.4;
  filter.Q.value = 0.5;
  filter.connect(master);

  const body = ctx.createOscillator();
  body.type = "sine";
  body.frequency.setValueAtTime(s.body * detune, t);
  const bodyGain = ctx.createGain();
  bodyGain.gain.setValueAtTime(0, t);
  bodyGain.gain.linearRampToValueAtTime(level * s.bodyGain, t + ATTACK);
  bodyGain.gain.exponentialRampToValueAtTime(0.0001, t + ATTACK + s.decay);
  body.connect(bodyGain).connect(filter);
  body.start(t);
  body.stop(t + s.decay + 0.03);

  const warm = ctx.createOscillator();
  warm.type = "triangle";
  warm.frequency.setValueAtTime(s.body * 2 * detune, t);
  const warmGain = ctx.createGain();
  warmGain.gain.setValueAtTime(0, t);
  warmGain.gain.linearRampToValueAtTime(level * s.bodyGain * 0.16, t + ATTACK);
  warmGain.gain.exponentialRampToValueAtTime(0.0001, t + ATTACK + s.decay * 0.6);
  warm.connect(warmGain).connect(filter);
  warm.start(t);
  warm.stop(t + s.decay + 0.03);
}

const key = (body: number, at = 0, gain = 1): Strike => ({
  at,
  gain,
  body,
  bodyGain: 0.85,
  decay: 0.085,
  air: 0.13,
  airHz: 1200,
});

const RECIPES: Record<CueName, Strike[]> = {
  // A muted tick on a nav link — a key being touched, not pressed.
  hover: [{ at: 0, gain: 0.5, body: 420, bodyGain: 0.22, decay: 0.035, air: 0.05, airHz: 1800 }],
  press: [key(205)],
  select: [{ at: 0, gain: 1, body: 175, bodyGain: 0.92, decay: 0.1, air: 0.15, airHz: 1000 }],
  // Down, then up 46 ms later — the release is lighter and a little higher.
  "toggle-on": [
    { at: 0, gain: 0.9, body: 215, bodyGain: 0.82, decay: 0.075, air: 0.12, airHz: 1200 },
    { at: 46, gain: 0.55, body: 248, bodyGain: 0.45, decay: 0.055, air: 0.08, airHz: 1400 },
  ],
  "toggle-off": [
    { at: 0, gain: 0.55, body: 252, bodyGain: 0.45, decay: 0.055, air: 0.08, airHz: 1400 },
    { at: 50, gain: 0.9, body: 198, bodyGain: 0.85, decay: 0.08, air: 0.12, airHz: 1150 },
  ],
  // Two or three keys in a quick roll, rising.
  copy: [key(225, 0, 0.8), key(238, 55, 0.9), key(252, 110, 0.75)],
  back: [{ at: 0, gain: 0.85, body: 190, bodyGain: 0.85, decay: 0.09, air: 0.12, airHz: 1050 }],
  forward: [{ at: 0, gain: 0.85, body: 225, bodyGain: 0.8, decay: 0.08, air: 0.12, airHz: 1150 }],
  success: [key(240, 0, 0.85), key(300, 70, 0.9)],
  error: [
    { at: 0, gain: 1, body: 170, bodyGain: 0.9, decay: 0.1, air: 0.14, airHz: 880 },
    { at: 80, gain: 0.95, body: 152, bodyGain: 0.9, decay: 0.11, air: 0.14, airHz: 820 },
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
  if (!ctx || !master) return;
  played += 1;
  last = name;
  if (sampled(name)) {
    for (const hit of HITS[name]) {
      if (voices >= MAX_VOICES) return;
      hitNow(hit);
    }
    return;
  }
  const recipe = RECIPES[name];
  if (!recipe || !noise) return;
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
  gain: number;
  voices: number;
  owed: CueName | null;
  played: number;
  last: CueName | null;
  samples: number;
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
    gain: GAIN,
    voices,
    owed,
    played,
    last,
    samples: buffers.size,
    session,
    gesture: typeof navigator !== "undefined" && Boolean(navigator.userActivation?.hasBeenActive),
  };
}

/**
 * A tap on the master bus, so the panel can show whether the engine is
 * producing signal at all. That distinction is the whole diagnosis: a phone
 * that hears nothing while this meter moves is silenced outside the page.
 *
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
