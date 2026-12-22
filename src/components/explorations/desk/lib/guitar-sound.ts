import { clamp01, lerp, seeded } from "./math";

/** Standard tuning, low to high: E A D G B E. */
export const TUNING = [40, 45, 50, 55, 59, 64];

const NOTES = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
export const noteName = (midi: number) => NOTES[midi % 12] + (Math.floor(midi / 12) - 1);
export const frequency = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

/**
 * One plucked string, by the Karplus–Strong method: a burst of noise goes round
 * a loop exactly one wavelength long, losing a little brightness each time.
 */
export function pluckedString(hz: number, rate: number, bright: number): Float32Array {
  const high = clamp01((hz - 80) / 620);
  const seconds = lerp(4.6, 2.4, high);
  const out = new Float32Array(Math.floor(rate * seconds));

  // The loop is a whole number of samples plus a filter that makes up the rest,
  // which is what keeps the high frets in tune.
  const period = rate / hz;
  const blur = lerp(0.46, 0.2, bright);
  const whole = Math.floor(period - blur - 0.3);
  const part = period - blur - whole;
  const c = (1 - part) / (1 + part);
  const fade = Math.pow(10, (-3 * period) / rate / lerp(5.2, 2.6, high));

  const random = seeded(Math.round(hz * 13));
  const burst = new Float32Array(whole);
  const edge = lerp(0.28, 0.9, bright);
  let level = 0;
  let mean = 0;
  for (let i = 0; i < whole; i++) {
    level += edge * (random() * 2 - 1 - level);
    burst[i] = level;
    mean += level / whole;
  }
  // Plucking near the bridge cancels some harmonics, and gives it its twang.
  const pick = Math.max(1, Math.round(whole * 0.16));
  const loop = burst.map((v, i) => v - mean - (burst[(i - pick + whole) % whole] - mean) * 0.85);

  let i = 0;
  let before = 0;
  let inBefore = 0;
  let outBefore = 0;
  for (let n = 0; n < out.length; n++) {
    const now = loop[i];
    const softened = ((1 - blur) * now + blur * before) * fade;
    before = now;
    const tuned = c * softened + inBefore - c * outBefore;
    inBefore = softened;
    outBefore = tuned;
    loop[i] = tuned;
    i = i + 1 === whole ? 0 : i + 1;
    out[n] = now;
  }

  let peak = 1e-6;
  for (let n = 0; n < Math.min(out.length, whole * 8); n++) peak = Math.max(peak, Math.abs(out[n]));
  const tail = Math.floor(rate * 0.12);
  for (let n = 0; n < out.length; n++) {
    out[n] *= (0.9 / peak) * Math.min(1, n / (rate * 0.0012)) * Math.min(1, (out.length - n) / tail);
  }
  return out;
}

/** Six strings into a small amp. Nothing is created until the first note. */
export class GuitarSound {
  private context?: AudioContext;
  private bus!: GainNode;
  private clean!: GainNode;
  private dirty!: GainNode;
  private buffers = new Map<string, AudioBuffer>();
  private ringing: ({ source: AudioBufferSourceNode; gain: GainNode } | null)[] = Array(6).fill(null);
  private overdrive = false;

  private wake(): AudioContext {
    if (!this.context) this.build((this.context = new AudioContext({ latencyHint: "interactive" })));
    if (this.context.state === "suspended") void this.context.resume();
    return this.context;
  }

  private build(ac: AudioContext) {
    const filter = (type: BiquadFilterType, hz: number, q = 0.7, gain = 0) => {
      const f = ac.createBiquadFilter();
      f.type = type;
      f.frequency.value = hz;
      f.Q.value = q;
      f.gain.value = gain;
      return f;
    };
    const level = (v: number) => {
      const g = ac.createGain();
      g.gain.value = v;
      return g;
    };
    const chain = (...nodes: AudioNode[]) => nodes.reduce((a, b) => (a.connect(b), b));

    this.bus = level(0.42);
    this.clean = level(1);
    this.dirty = level(0);
    const out = level(0.8);

    // The bump around 3 kHz is the pickup; rolling off above it is the speaker.
    chain(this.bus, filter("peaking", 3000, 1.1, 5), filter("lowpass", 5600, 0.6), this.clean, out);

    const valve = ac.createWaveShaper();
    const curve = new Float32Array(2048);
    for (let i = 0; i < curve.length; i++) {
      const x = (i / (curve.length - 1)) * 2 - 1;
      curve[i] = Math.tanh(x * 7 + 0.35) - Math.tanh(0.35);
    }
    valve.curve = curve;
    valve.oversample = "4x";
    chain(
      this.bus,
      filter("highpass", 110),
      level(2.6),
      valve,
      filter("highpass", 90),
      filter("peaking", 850, 0.8, 4),
      filter("lowpass", 3600, 0.75),
      this.dirty,
      out,
    );

    const press = ac.createDynamicsCompressor();
    press.threshold.value = -16;
    press.ratio.value = 3;
    press.attack.value = 0.004;
    press.release.value = 0.18;
    chain(out, filter("highpass", 62), press, ac.destination);

    // A small wooden room.
    const room = ac.createConvolver();
    const impulse = ac.createBuffer(2, Math.floor(ac.sampleRate * 1.5), ac.sampleRate);
    for (let c = 0; c < 2; c++) {
      const data = impulse.getChannelData(c);
      const random = seeded(90 + c);
      let soft = 0;
      for (let i = 0; i < data.length; i++) {
        soft += 0.35 * (random() * 2 - 1 - soft);
        data[i] = soft * Math.pow(1 - i / data.length, 3.2);
      }
    }
    room.buffer = impulse;
    chain(out, room, level(0.34), press);
  }

  setOverdrive(on: boolean) {
    this.overdrive = on;
    if (!this.context) return;
    const now = this.context.currentTime;
    this.clean.gain.setTargetAtTime(on ? 0 : 1, now, 0.03);
    this.dirty.gain.setTargetAtTime(on ? 0.36 : 0, now, 0.03);
  }

  /** Pluck a string. Strength runs from 0 to 1. */
  pluck(string: number, fret: number, strength: number) {
    const ac = this.wake();
    if (this.overdrive !== this.dirty.gain.value > 0) this.setOverdrive(this.overdrive);
    const midi = TUNING[string] + fret;
    const bright = strength > 0.72 ? 0.9 : strength > 0.4 ? 0.6 : 0.3;
    const key = `${midi}/${bright}/${string}`;
    let buffer = this.buffers.get(key);
    if (!buffer) {
      const samples = pluckedString(frequency(midi), ac.sampleRate, bright - string * 0.02);
      buffer = ac.createBuffer(1, samples.length, ac.sampleRate);
      buffer.copyToChannel(samples as Float32Array<ArrayBuffer>, 0);
      this.buffers.set(key, buffer);
    }

    this.damp(string, 0.012);
    const source = ac.createBufferSource();
    source.buffer = buffer;
    const gain = ac.createGain();
    gain.gain.value = 0.25 + strength * 0.6;
    const pan = ac.createStereoPanner();
    pan.pan.value = (string - 2.5) * 0.07;
    source.connect(gain).connect(pan).connect(this.bus);
    source.start();
    this.ringing[string] = { source, gain };
  }

  /** Bend a ringing string, in semitones away from the pitch it was plucked at. */
  bend(string: number, semitones: number) {
    const voice = this.ringing[string];
    if (voice && this.context) voice.source.detune.setTargetAtTime(semitones * 100, this.context.currentTime, 0.012);
  }

  damp(string: number, over = 0.05) {
    const voice = this.ringing[string];
    if (!voice || !this.context) return;
    const now = this.context.currentTime;
    voice.gain.gain.setTargetAtTime(0, now, over / 3);
    voice.source.stop(now + over * 2);
    this.ringing[string] = null;
  }

  dispose() {
    void this.context?.close();
  }
}
