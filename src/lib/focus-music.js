/* focus-music.js — a generative radio for a focus-sound toggle.
   WebAudio only: no samples, no dependencies, no network. Silent until a gesture.

     const music = create({ volume: 0.7 });
     music.onEnded((name) => resetUI(name));
     music.play('blue');        // call from inside a click / keydown handler
     music.tune(0.5);           // 0..1 across the dial; static between stations
     music.setAuto(true, { dwell: 70 });
     music.setVolume(0.4);
     music.stop();

   Stations, in dial order: 'warm' | 'blue' | 'keys' | 'drift' | 'night'.
   play() and tune() return false and defer to the next user gesture when called
   too early, so a stray autoplay attempt can never make sound on its own.
*/

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const rnd = (a, b) => a + Math.random() * (b - a);
const chance = (p) => Math.random() < p;
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
const pick = (a) => a[(Math.random() * a.length) | 0];

function wpick(list) {
  let total = 0;
  for (const it of list) total += it[1];
  let r = Math.random() * total;
  for (const it of list) {
    r -= it[1];
    if (r <= 0) return it[0];
  }
  return list[list.length - 1][0];
}

function shuffled(a) {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0, x = b[i];
    b[i] = b[j];
    b[j] = x;
  }
  return b;
}

const noiseCache = new WeakMap();
function noise(ctx, sec) {
  let m = noiseCache.get(ctx);
  if (!m) noiseCache.set(ctx, (m = new Map()));
  let b = m.get(sec);
  if (!b) {
    const len = Math.max(1, Math.floor(ctx.sampleRate * sec));
    b = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    m.set(sec, b);
  }
  return b;
}

// Generated impulse response: noise is the room, never the music.
function impulse(ctx, sec, decay, damp) {
  const len = Math.max(1, Math.floor(ctx.sampleRate * sec));
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / len;
      lp += (Math.random() * 2 - 1 - lp) * damp;
      d[i] = lp * Math.pow(1 - t, decay) * (i < 32 ? i / 32 : 1);
    }
  }
  return buf;
}

class Bus {
  constructor(ctx, dest, tap) {
    this.ctx = ctx;
    this.nodes = new Set();
    this.out = ctx.createGain();
    this.tone = ctx.createBiquadFilter();
    this.tone.type = 'lowpass';
    this.tone.frequency.value = 20000;
    this.tone.Q.value = 0.4;
    this.tuneGain = ctx.createGain();
    this.vol = ctx.createGain();
    this.master = ctx.createGain();
    const lim = ctx.createDynamicsCompressor();
    lim.threshold.value = -12;
    lim.knee.value = 18;
    lim.ratio.value = 4;
    lim.attack.value = 0.008;
    lim.release.value = 0.3;
    this.out.connect(this.tone).connect(this.tuneGain).connect(this.vol).connect(this.master).connect(lim);
    lim.connect(dest);
    if (tap) lim.connect(tap);
    this.master.gain.value = 0;
    this.wet = ctx.createGain();
    this.wet.gain.value = 0;
    this.wet.connect(this.vol);
    this.bedOut = ctx.createGain();
    this.bedOut.gain.value = 1;
    this.bedOut.connect(this.out);
    this.static = ctx.createGain();
    this.static.gain.value = 0;
    this.static.connect(this.vol);
    for (const n of [this.out, this.tone, this.tuneGain, this.vol, this.master, lim, this.wet, this.bedOut, this.static]) {
      this.nodes.add(n);
    }
    const hiss = ctx.createBufferSource();
    hiss.buffer = noise(ctx, 2);
    hiss.loop = true;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 420;
    hp.Q.value = 0.5;
    hiss.connect(hp).connect(this.static);
    this.nodes.add(hp);
    this.start(hiss, ctx.currentTime, null);
  }
  gain(v) {
    const g = this.ctx.createGain();
    g.gain.value = v;
    this.nodes.add(g);
    return g;
  }
  filter(type, f, q) {
    const b = this.ctx.createBiquadFilter();
    b.type = type;
    b.frequency.value = f;
    b.Q.value = q;
    this.nodes.add(b);
    return b;
  }
  osc(type, f) {
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.value = f;
    return o;
  }
  loop(sec, gain, t) {
    const n = this.ctx.createBufferSource();
    n.buffer = noise(this.ctx, sec);
    n.loop = true;
    const g = this.gain(gain);
    n.connect(g);
    this.start(n, t, null);
    return g;
  }
  start(node, t, end) {
    this.nodes.add(node);
    node.start(t);
    if (end != null) node.stop(end);
    node.onended = () => this.nodes.delete(node);
    return node;
  }
  reverb(sec, decay, damp, amount) {
    const conv = this.ctx.createConvolver();
    conv.buffer = impulse(this.ctx, sec, decay, damp);
    conv.connect(this.wet);
    this.out.connect(conv);
    this.wet.gain.value = amount;
    this.nodes.add(conv);
  }
  teardown() {
    for (const n of this.nodes) {
      try {
        if (n.stop) n.stop();
      } catch (e) {}
      try {
        n.disconnect();
      } catch (e) {}
    }
    this.nodes.clear();
  }
}

// ---- voices ----

// FM electric piano: 1:1 modulator, fast-decaying index, quiet octave partial.
function rhodes(bus, t, midi, vel, dur) {
  const f = mtof(midi), amp = bus.gain(0), lp = bus.filter('lowpass', 2800, 0.6);
  const car = bus.osc('sine', f), mod = bus.osc('sine', f), idx = bus.gain(0);
  mod.connect(idx).connect(car.frequency);
  const tine = bus.osc('sine', f * 2.004), tineG = bus.gain(0.09);
  car.connect(lp);
  tine.connect(tineG).connect(lp);
  lp.connect(amp).connect(bus.out);
  const peak = 0.15 * vel, hold = Math.max(1.05, dur), end = t + hold + 1.5;
  amp.gain.setValueAtTime(0, t);
  amp.gain.linearRampToValueAtTime(peak, t + 0.007);
  amp.gain.exponentialRampToValueAtTime(peak * 0.3, t + 1.05);
  amp.gain.setValueAtTime(peak * 0.3, t + hold);
  amp.gain.exponentialRampToValueAtTime(0.0001, end);
  idx.gain.setValueAtTime(f * 2.4, t);
  idx.gain.exponentialRampToValueAtTime(f * 0.09, t + 0.55);
  bus.start(car, t, end + 0.05);
  bus.start(mod, t, end + 0.05);
  bus.start(tine, t, end + 0.05);
}

// Detuned saw/triangle stack through a slowly breathing lowpass.
function pad(bus, t, midi, dur, o) {
  o = o || {};
  const f = mtof(midi), attack = o.attack || 2, release = o.release || 3;
  const cutoff = o.cutoff || 1200, level = o.level || 0.05;
  const detune = o.detune == null ? 7 : o.detune, end = t + dur + release;
  const amp = bus.gain(0), lp = bus.filter('lowpass', cutoff, 0.5);
  for (const v of [['sawtooth', -detune, 0.42], ['sawtooth', detune, 0.42], ['triangle', 0, 0.8]]) {
    const os = bus.osc(v[0], f), og = bus.gain(v[2]);
    os.detune.value = v[1];
    os.connect(og).connect(lp);
    bus.start(os, t, end + 0.1);
  }
  const lf = bus.osc('sine', o.lfo || 0.05), lg = bus.gain(cutoff * 0.38);
  lf.connect(lg).connect(lp.frequency);
  bus.start(lf, t, end + 0.1);
  lp.connect(amp).connect(bus.out);
  amp.gain.setValueAtTime(0, t);
  amp.gain.linearRampToValueAtTime(level, t + attack);
  amp.gain.setValueAtTime(level, t + Math.max(attack, dur));
  amp.gain.linearRampToValueAtTime(0, end);
}

function bass(bus, t, midi, dur, level) {
  const f = mtof(midi), amp = bus.gain(0), lp = bus.filter('lowpass', 420, 0.6);
  const o = bus.osc('sine', f), o2 = bus.osc('triangle', f * 2), g2 = bus.gain(0.16);
  o.connect(lp);
  o2.connect(g2).connect(lp);
  lp.connect(amp).connect(bus.out);
  const end = t + dur + 1.7;
  amp.gain.setValueAtTime(0, t);
  amp.gain.linearRampToValueAtTime(level, t + 0.4);
  amp.gain.setValueAtTime(level, t + dur);
  amp.gain.linearRampToValueAtTime(0, end);
  bus.start(o, t, end + 0.05);
  bus.start(o2, t, end + 0.05);
}

// Upright-ish walking note: short pluck, quick decay, a little finger noise.
function walk(bus, t, midi, dur, level) {
  const f = mtof(midi), amp = bus.gain(0), lp = bus.filter('lowpass', 900, 0.7);
  const o = bus.osc('sine', f), o2 = bus.osc('triangle', f * 2), g2 = bus.gain(0.22);
  o.connect(lp);
  o2.connect(g2).connect(lp);
  lp.connect(amp).connect(bus.out);
  const hold = Math.max(0.3, dur), end = t + hold + 0.28;
  amp.gain.setValueAtTime(0, t);
  amp.gain.linearRampToValueAtTime(level, t + 0.012);
  amp.gain.exponentialRampToValueAtTime(level * 0.35, t + 0.26);
  amp.gain.setValueAtTime(level * 0.35, t + hold);
  amp.gain.exponentialRampToValueAtTime(0.0001, end);
  bus.start(o, t, end + 0.05);
  bus.start(o2, t, end + 0.05);
}

// Prepared-piano pluck: inharmonic partials, long decay, a 55 ms metal transient.
function pluck(bus, t, midi, vel, decay) {
  const f = mtof(midi), amp = bus.gain(0), end = t + decay + 0.1;
  const lp = bus.filter('lowpass', Math.min(9000, f * 9), 0.4);
  for (const p of [[1, 1], [2.004, 0.4], [2.76, 0.2], [5.42, 0.08]]) {
    const o = bus.osc('sine', f * p[0]), og = bus.gain(p[1]);
    o.connect(og).connect(lp);
    bus.start(o, t, end);
  }
  const n = bus.ctx.createBufferSource();
  n.buffer = noise(bus.ctx, 0.06);
  const bp = bus.filter('bandpass', f * 3.2, 6), ng = bus.gain(0);
  ng.gain.setValueAtTime(0.045 * vel, t);
  ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
  n.connect(bp).connect(ng).connect(bus.out);
  bus.start(n, t, t + 0.07);
  lp.connect(amp).connect(bus.out);
  amp.gain.setValueAtTime(0, t);
  amp.gain.linearRampToValueAtTime(0.12 * vel, t + 0.005);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + decay);
}

function bell(bus, t, midi, level) {
  const f = mtof(midi), amp = bus.gain(0), lp = bus.filter('lowpass', 4200, 0.4);
  for (const p of [[1, 1], [2.01, 0.28], [3.02, 0.1]]) {
    const o = bus.osc('sine', f * p[0]), og = bus.gain(p[1]);
    o.connect(og).connect(lp);
    bus.start(o, t, t + 7);
  }
  lp.connect(amp).connect(bus.out);
  amp.gain.setValueAtTime(0, t);
  amp.gain.linearRampToValueAtTime(level, t + 0.02);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + 6.5);
}

function thump(bus, t, level) {
  const o = bus.osc('sine', 84), amp = bus.gain(0);
  o.frequency.setValueAtTime(84, t);
  o.frequency.exponentialRampToValueAtTime(41, t + 0.17);
  amp.gain.setValueAtTime(0, t);
  amp.gain.linearRampToValueAtTime(level, t + 0.014);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + 0.62);
  o.connect(amp).connect(bus.out);
  bus.start(o, t, t + 0.7);
}

// ---- kit ----
// A jazz kit is mostly air: brushes and a ride, with the kick feathered.

function kick(bus, t, level) {
  const o = bus.osc('sine', 110), amp = bus.gain(0);
  o.frequency.setValueAtTime(110, t);
  o.frequency.exponentialRampToValueAtTime(46, t + 0.11);
  amp.gain.setValueAtTime(0, t);
  amp.gain.linearRampToValueAtTime(level, t + 0.006);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
  o.connect(amp).connect(bus.out);
  bus.start(o, t, t + 0.4);
}

function brush(bus, t, level) {
  const n = bus.ctx.createBufferSource();
  n.buffer = noise(bus.ctx, 0.4);
  const bp = bus.filter('bandpass', rnd(1800, 3200), 0.9), amp = bus.gain(0);
  amp.gain.setValueAtTime(0, t);
  amp.gain.linearRampToValueAtTime(level, t + 0.018);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
  n.connect(bp).connect(amp).connect(bus.out);
  bus.start(n, t, t + 0.3);
}

function ride(bus, t, level) {
  const n = bus.ctx.createBufferSource();
  n.buffer = noise(bus.ctx, 0.5);
  const hp = bus.filter('highpass', 6200, 0.5), bp = bus.filter('bandpass', 9200, 2.5);
  const amp = bus.gain(0);
  amp.gain.setValueAtTime(0, t);
  amp.gain.linearRampToValueAtTime(level, t + 0.004);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
  n.connect(hp).connect(amp);
  n.connect(bp).connect(amp);
  amp.connect(bus.out);
  bus.start(n, t, t + 0.5);
}

// ---- beds ----
// Environmental textures. These are the one place noise is the material, so they
// sit well under the music and only ever run alongside tonal voices.

const BEDS = {
  rain: {
    init(bus, t) {
      const g = bus.loop(4, 0.16, t);
      const hp = bus.filter('highpass', 900, 0.4), lp = bus.filter('lowpass', 6500, 0.4);
      g.connect(hp).connect(lp).connect(bus.bedOut);
    },
    step(bus, t) {
      const n = bus.ctx.createBufferSource();
      n.buffer = noise(bus.ctx, 0.05);
      const bp = bus.filter('bandpass', rnd(1200, 5200), 8), g = bus.gain(0);
      g.gain.setValueAtTime(rnd(0.03, 0.11), t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      n.connect(bp).connect(g).connect(bus.bedOut);
      bus.start(n, t, t + 0.06);
      return t + rnd(0.04, 0.3);
    },
  },
  forest: {
    init(bus, t) {
      const g = bus.loop(4, 0.07, t);
      const bp = bus.filter('bandpass', 2600, 0.7);
      const lfo = bus.osc('sine', 0.07), lg = bus.gain(0.05);
      lfo.connect(lg).connect(g.gain);
      g.connect(bp).connect(bus.bedOut);
      bus.start(lfo, t, null);
    },
    step(bus, t) {
      const n = 2 + ((Math.random() * 3) | 0), base = rnd(2200, 3600);
      for (let i = 0; i < n; i++) {
        const at = t + i * rnd(0.09, 0.16), o = bus.osc('sine', base);
        o.frequency.setValueAtTime(base * rnd(0.9, 1.1), at);
        o.frequency.exponentialRampToValueAtTime(base * rnd(1.3, 1.9), at + 0.05);
        o.frequency.exponentialRampToValueAtTime(base * rnd(0.8, 1), at + 0.1);
        const g = bus.gain(0);
        g.gain.setValueAtTime(0, at);
        g.gain.linearRampToValueAtTime(rnd(0.012, 0.03), at + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, at + 0.12);
        o.connect(g).connect(bus.bedOut);
        bus.start(o, at, at + 0.14);
      }
      return t + rnd(3, 11);
    },
  },
  fire: {
    init(bus, t) {
      const g = bus.loop(4, 0.12, t);
      const lp = bus.filter('lowpass', 520, 0.5);
      const lfo = bus.osc('sine', 0.13), lg = bus.gain(0.05);
      lfo.connect(lg).connect(g.gain);
      g.connect(lp).connect(bus.bedOut);
      bus.start(lfo, t, null);
    },
    step(bus, t) {
      const n = bus.ctx.createBufferSource();
      n.buffer = noise(bus.ctx, 0.03);
      const bp = bus.filter('bandpass', rnd(1400, 4200), 3), g = bus.gain(0);
      g.gain.setValueAtTime(rnd(0.04, 0.18), t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + rnd(0.012, 0.04));
      n.connect(bp).connect(g).connect(bus.bedOut);
      bus.start(n, t, t + 0.05);
      return t + rnd(0.03, 0.22);
    },
  },
  wind: {
    init(bus, t) {
      const g = bus.loop(4, 0.14, t);
      const lp = bus.filter('lowpass', 600, 0.8);
      const lfo = bus.osc('sine', 0.045), lg = bus.gain(0.06);
      const lfo2 = bus.osc('sine', 0.031), lg2 = bus.gain(320);
      lfo.connect(lg).connect(g.gain);
      lfo2.connect(lg2).connect(lp.frequency);
      g.connect(lp).connect(bus.bedOut);
      bus.start(lfo, t, null);
      bus.start(lfo2, t, null);
    },
    step(bus, t) {
      return t + rnd(20, 40);
    },
  },
};

// ---- pieces ----
// Each piece is a factory: init(bus) sets up anything continuous, step(bus, t)
// schedules what is due at t and returns the next time. Chords, gaps and
// voicings are drawn fresh, so there is no bar to come back around.

const PIECES = {
  // Slow, consonant, Rhodes over a soft pad, brushed. 66 BPM.
  warm: () => {
    const CH = [
      [53, 57, 60, 64, 67], [50, 57, 60, 64, 65], [46, 53, 57, 62, 65], [48, 55, 58, 62, 65],
      [45, 52, 55, 60, 64], [43, 50, 53, 58, 62], [51, 58, 62, 65, 69], [46, 53, 57, 60, 62],
    ];
    const NEXT = [
      [[1, 3], [2, 3], [3, 2], [6, 1]], [[2, 3], [5, 2], [0, 2], [7, 2]],
      [[0, 3], [3, 3], [5, 2], [6, 1]], [[0, 4], [1, 2], [2, 2]],
      [[1, 3], [5, 3], [0, 2]], [[3, 3], [2, 2], [1, 2], [4, 1]],
      [[2, 3], [0, 2], [5, 2]], [[0, 3], [3, 2], [5, 2]],
    ];
    const beat = 0.9;
    let ci = 0, chord = null, until = 0, bi = 0;
    return {
      fadeIn: 2.6, fadeOut: 2.2, wet: [2.8, 2.2, 0.34, 0.3], bed: 'rain', bedLevel: 0.3,
      step(bus, t) {
        if (!chord || t >= until) {
          ci = chord ? wpick(NEXT[ci]) : 0;
          chord = CH[ci];
          until = t + (chance(0.5) ? 4 : 6) * beat;
          const upper = shuffled(chord.slice(1)), n = 3 + (chance(0.4) ? 1 : 0);
          for (let i = 0; i < n && i < upper.length; i++) {
            pad(bus, t + rnd(0, 0.14), upper[i], until - t, {
              attack: rnd(1.6, 2.9), release: rnd(2.4, 3.6), cutoff: rnd(880, 1500), level: 0.042,
            });
          }
          bass(bus, t, chord[0] - 12, until - t - 0.5, 0.1);
        }
        if (chance(0.62)) {
          const upper = shuffled(chord.slice(1));
          const k = chance(0.22) ? 1 : chance(0.62) ? 2 : 3, jit = rnd(-0.035, 0.05);
          for (let i = 0; i < k; i++) {
            rhodes(bus, t + jit, upper[i] + (chance(0.5) ? 12 : 0), rnd(0.45, 0.85), rnd(0.7, 2.2));
          }
        }
        if (chance(0.11)) {
          rhodes(bus, t + beat * 0.5 + rnd(-0.02, 0.02), chord[2] + 24, rnd(0.28, 0.5), rnd(1.6, 3));
        }
        if (bi % 4 === 1 || bi % 4 === 3) brush(bus, t, 0.05);
        if (bi % 4 === 0) kick(bus, t, 0.07);
        const adv = chance(0.07) ? 2 : 1;
        bi += adv;
        return t + beat * adv;
      },
    };
  },

  // Jazz trio. 92 BPM, swung, ii-V-I changes, walking bass, brushes and ride.
  blue: () => {
    const CH = [
      [43, 46, 50, 53, 57], [48, 52, 58, 62, 69], [41, 45, 48, 52, 55], [50, 53, 57, 60, 64],
      [46, 50, 56, 60, 67], [51, 55, 58, 62, 65], [45, 48, 51, 55, 58], [50, 54, 56, 60, 63],
    ];
    const NEXT = [
      [[1, 5], [4, 1]], [[2, 4], [3, 1]], [[3, 3], [5, 2], [0, 2]], [[0, 4], [6, 1]],
      [[5, 4], [0, 1]], [[6, 3], [2, 2]], [[7, 5]], [[0, 5]],
    ];
    const beat = 60 / 92;
    let ci = 0, nextCi = 0, chord = null, bar = 0, bi = 0;
    return {
      fadeIn: 2.4, fadeOut: 2.4, wet: [2.2, 2.0, 0.36, 0.26], bed: 'fire', bedLevel: 0.33,
      step(bus, t) {
        if (bi % 4 === 0) {
          if (!chord || bar <= 0) {
            ci = chord ? nextCi : 0;
            chord = CH[ci];
            nextCi = wpick(NEXT[ci]);
            bar = chance(0.5) ? 1 : 2;
          }
          bar--;
          const upper = shuffled(chord.slice(1)), vn = 2 + (chance(0.5) ? 1 : 0);
          for (let i = 0; i < vn; i++) {
            pad(bus, t + rnd(0, 0.05), upper[i], beat * 4, {
              attack: 0.35, release: 1.6, cutoff: 1500, level: 0.03, detune: 4, lfo: 0.05,
            });
          }
        }
        const k = bi % 4, nr = CH[nextCi][0];
        let bn = k === 0 ? chord[0]
          : k === 1 ? pick([chord[1], chord[2], chord[3]])
          : k === 2 ? pick([chord[2], chord[3], chord[4], chord[0] + 7])
          : nr + pick([-1, 1, -2, 2]);
        while (bn < 28) bn += 12;
        while (bn > 50) bn -= 12;
        walk(bus, t, bn, beat * 0.85, 0.13);
        ride(bus, t, 0.045);
        ride(bus, t + beat * 0.62, 0.03);
        if (bi % 4 === 1 || bi % 4 === 3) {
          brush(bus, t, 0.075);
          rhodes(bus, t + beat * 0.62, pick(chord.slice(1)) + 12, rnd(0.5, 0.8), rnd(0.6, 1.4));
        }
        if (bi % 4 === 0) kick(bus, t, 0.1);
        bi++;
        return t + beat;
      },
    };
  },

  // Sparse plucks, long decays, a lot of air. No pulse at all.
  keys: () => {
    const SCALE = [57, 60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86];
    const note = () => {
      const b = Math.random() + Math.random() + Math.random() - 1.5;
      return SCALE[clamp(Math.round(5 + b * 3.4), 0, SCALE.length - 1)];
    };
    return {
      fadeIn: 3.2, fadeOut: 2.6, wet: [3.8, 2.6, 0.42, 0.46], bed: 'forest', bedLevel: 0.18,
      step(bus, t) {
        const r = Math.random();
        let notes;
        if (r < 0.68) notes = [note()];
        else if (r < 0.88) {
          const a = note();
          notes = [a, a + (chance(0.5) ? 7 : 12)];
        } else {
          const a = note();
          notes = [a, a + 3, a + 7];
        }
        const vel = rnd(0.5, 0.95), decay = rnd(4.5, 9);
        for (const m of notes) pluck(bus, t + rnd(0, 0.1), m, vel * rnd(0.8, 1), decay * rnd(0.85, 1.1));
        if (chance(0.16)) return t + rnd(7, 13);
        return t + rnd(1.4, 5.2);
      },
    };
  },

  // A pad that never lands on a beat: overlapping swells over a still drone.
  drift: () => {
    const SCALE = [50, 52, 53, 55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72];
    let set = [50, 57, 62, 64, 69], nextSwap = 0;
    return {
      fadeIn: 5, fadeOut: 3.6, wet: [5.2, 1.8, 0.26, 0.5], bed: 'wind', bedLevel: 0.4,
      init(bus) {
        const t = bus.ctx.currentTime;
        for (const d of [['sine', 38, 0.05], ['triangle', 45, 0.022], ['sine', 50, 0.015]]) {
          const o = bus.osc(d[0], mtof(d[1])), og = bus.gain(d[2]);
          const lf = bus.osc('sine', rnd(0.02, 0.06)), lg = bus.gain(d[2] * 0.45);
          lf.connect(lg).connect(og.gain);
          o.connect(og).connect(bus.out);
          bus.start(o, t, null);
          bus.start(lf, t, null);
        }
      },
      step(bus, t) {
        if (t >= nextSwap) {
          const i = (Math.random() * set.length) | 0, base = set[i];
          const near = SCALE.filter((m) => Math.abs(m - base) <= 4 && m !== base && set.indexOf(m) < 0);
          if (near.length) {
            set = set.slice();
            set[i] = pick(near);
          }
          nextSwap = t + rnd(45, 85);
        }
        const m = pick(set) + (chance(0.35) ? 12 : 0);
        pad(bus, t, m, rnd(18, 34), {
          attack: rnd(7, 13), release: rnd(9, 15), cutoff: rnd(520, 1400),
          level: rnd(0.03, 0.055), detune: rnd(4, 11), lfo: rnd(0.02, 0.07),
        });
        if (chance(0.2)) {
          const o = bus.osc('sine', mtof(m + 24)), amp = bus.gain(0);
          const trem = bus.osc('sine', rnd(0.08, 0.2)), tg = bus.gain(0.008);
          trem.connect(tg).connect(amp.gain);
          o.connect(amp).connect(bus.out);
          amp.gain.setValueAtTime(0, t);
          amp.gain.linearRampToValueAtTime(0.012, t + rnd(4, 9));
          amp.gain.linearRampToValueAtTime(0, t + rnd(16, 26));
          bus.start(o, t, t + 28);
          bus.start(trem, t, t + 28);
        }
        return t + rnd(6, 15);
      },
    };
  },

  // Dark, low, slow pulse. 52 BPM, a thump every two beats, some beats skipped.
  night: () => {
    const CH = [
      [38, 50, 53, 57, 64], [34, 46, 50, 53, 57], [31, 43, 46, 50, 53],
      [33, 45, 49, 52, 55], [38, 50, 53, 57, 62],
    ];
    const NEXT = [
      [[1, 2], [2, 2], [4, 1]], [[2, 2], [3, 2], [0, 1]], [[0, 2], [3, 2], [1, 1]],
      [[0, 3], [4, 2]], [[0, 2], [2, 1], [1, 1]],
    ];
    const beat = 60 / 52;
    let ci = 0, chord = null, until = 0, nextBell = -1;
    return {
      fadeIn: 3.4, fadeOut: 2.8, wet: [4.2, 2.4, 0.22, 0.38], bed: 'rain', bedLevel: 0.33,
      step(bus, t) {
        if (!chord || t >= until) {
          ci = chord ? wpick(NEXT[ci]) : 0;
          chord = CH[ci];
          until = t + 8 * beat;
          for (const m of chord.slice(1)) {
            pad(bus, t + rnd(0, 0.25), m, until - t, {
              attack: 3.2, release: 4.2, cutoff: 620, level: 0.038, detune: 5, lfo: 0.03,
            });
          }
          bass(bus, t, chord[0] - 12, until - t - 1, 0.13);
        }
        if (!chance(0.12)) thump(bus, t + rnd(-0.012, 0.012), 0.19);
        ride(bus, t, 0.028);
        if (nextBell < 0) nextBell = t + rnd(10, 22);
        if (t >= nextBell) {
          bell(bus, t + rnd(0, 0.35), pick([62, 65, 69, 72, 74, 77]), 0.055);
          nextBell = t + rnd(22, 46);
        }
        return t + 2 * beat;
      },
    };
  },
};

const STATIONS = ['warm', 'blue', 'keys', 'drift', 'night'];

/* The mài clock's second tempo input: the beat each station actually plays,
   in BPM, read from the pieces' own `beat` constants above (warm 0.9 s,
   blue 60/92, night 60/52). `null` marks the ametric pieces — keys and drift
   are built to never land on a beat, so there is no tempo to take and the
   clock keeps its own. The clock halves the period (one breath per two
   beats) and clamps at its 900 ms floor, so the breath sits on the music
   without ever rushing it. The measurable standard for this driver: sampled
   audio-envelope peaks against the animation's peak frames, within one
   frame — verified when the sound batch lands, against the engine's own
   analyser tap. */
export const PIECE_TEMPO = {
  warm: 66.7,
  blue: 92,
  keys: null,
  drift: null,
  night: 52,
};

// ---- engine ----

const LOOKAHEAD = 1.5;
const INTERVAL = 250;
const GESTURES = ['pointerdown', 'keydown', 'touchstart'];

export function create(opts) {
  opts = opts || {};
  let ctx = opts.audioContext || null, tap = null, bus = null, piece = null;
  let timer = 0, nextT = 0, stopToken = 0, pending = null, pendingPos = null, current = null;
  let bedStep = null, bedNext = 0;
  let vol = clamp(opts.volume == null ? 0.7 : opts.volume, 0, 1);
  let unlocked = false;
  let pos = 0, auto = false, autoPhase = 'dwell', autoLeft = 0, autoTarget = 0, autoTimer = 0;
  let dwell = opts.dwell || 70;
  const ended = new Set(), timers = new Set();
  const volGain = () => (vol <= 0 ? 0 : Math.pow(vol, 1.8) * 0.9);

  function later(fn, ms) {
    const id = setTimeout(() => (timers.delete(id), fn()), ms);
    timers.add(id);
    return id;
  }

  function ensureCtx() {
    if (!ctx) {
      const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
      if (!AC) throw new Error('focus-music: WebAudio is unavailable');
      ctx = new AC({ latencyHint: 'playback' });
    }
    if (!tap) {
      tap = ctx.createAnalyser();
      tap.fftSize = 1024;
      tap.smoothingTimeConstant = 0.85;
    }
    return ctx;
  }

  function retire(b, fade, sweep) {
    const now = ctx.currentTime, g = b.master.gain;
    try {
      if (sweep) {
        b.tone.frequency.cancelScheduledValues(now);
        b.tone.frequency.setValueAtTime(Math.max(420, b.tone.frequency.value), now);
        b.tone.frequency.exponentialRampToValueAtTime(420, now + fade * 0.7);
      }
      g.cancelScheduledValues(now);
      g.setValueAtTime(g.value, now);
      g.linearRampToValueAtTime(0, now + fade);
    } catch (e) {}
    later(() => b.teardown(), fade * 1000 + 160);
  }

  function tick() {
    if (!bus || !piece) return;
    const horizon = ctx.currentTime + LOOKAHEAD;
    let guard = 0;
    while (nextT < horizon && guard++ < 128) {
      const t = nextT, n = piece.step(bus, t);
      nextT = n > t ? n : t + 0.3;
    }
    guard = 0;
    while (bedStep && bedNext < horizon && guard++ < 64) {
      const t = bedNext, n = bedStep.step(bus, t);
      bedNext = n > t ? n : t + 0.2;
    }
  }

  function start(name, xfade, sweep) {
    const make = PIECES[name];
    if (!make) throw new Error('focus-music: unknown station "' + name + '"');
    ensureCtx();
    if (ctx.state === 'suspended' && ctx.resume) ctx.resume();
    stopToken++;
    const xf = xfade == null ? 0.9 : xfade;
    if (bus) retire(bus, xf, sweep);
    const b = new Bus(ctx, ctx.destination, tap), p = make();
    b.vol.gain.value = volGain();
    b.reverb(p.wet[0], p.wet[1], p.wet[2], p.wet[3]);
    const now = ctx.currentTime;
    if (p.bed && BEDS[p.bed]) {
      b.bedOut.gain.value = p.bedLevel == null ? 1 : p.bedLevel;
      BEDS[p.bed].init(b, now);
      bedStep = BEDS[p.bed];
      bedNext = now + 0.1;
    } else {
      bedStep = null;
    }
    if (p.init) p.init(b);
    if (sweep) {
      b.tone.frequency.setValueAtTime(420, now);
      b.tone.frequency.exponentialRampToValueAtTime(20000, now + xf * 0.85);
    }
    b.master.gain.setValueAtTime(0, now);
    b.master.gain.linearRampToValueAtTime(1, now + Math.max(p.fadeIn, xf));
    bus = b; piece = p; current = name;
    nextT = now + 0.06;
    clearInterval(timer);
    timer = setInterval(tick, INTERVAL);
    tick();
    if (auto) {
      autoPhase = 'dwell';
      autoLeft = dwell;
    }
  }

  function applyTune() {
    if (!bus) return;
    const n = STATIONS.length, x = pos * (n - 1);
    const i = Math.round(x), dist = Math.abs(x - i), near = dist < 0.15;
    if (near) {
      if (current !== STATIONS[i]) start(STATIONS[i], 1.8, true);
      else if (bus) {
        const now = ctx.currentTime;
        bus.tone.frequency.cancelScheduledValues(now);
        bus.tone.frequency.setTargetAtTime(20000, now, 0.12);
      }
    }
    const b = bus;
    if (!b) return;
    const now = ctx.currentTime;
    b.static.gain.cancelScheduledValues(now);
    b.static.gain.setTargetAtTime(near ? 0 : 0.012 + dist * 0.085, now, 0.07);
    b.tuneGain.gain.cancelScheduledValues(now);
    b.tuneGain.gain.setTargetAtTime(near ? 1 : Math.max(0.1, 1 - dist * 1.9), now, 0.07);
    if (!near) {
      b.tone.frequency.cancelScheduledValues(now);
      b.tone.frequency.setTargetAtTime(Math.max(420, 20000 * Math.pow(0.004, dist)), now, 0.07);
    }
  }

  function tune(p) {
    const v = clamp(Number(p) || 0, 0, 1);
    if (!unlocked && !(ctx && ctx.state === 'running')) {
      pendingPos = v;
      return false;
    }
    pos = v;
    if (!bus) {
      const n = STATIONS.length, x = pos * (n - 1), i = Math.round(x);
      if (Math.abs(x - i) < 0.15) start(STATIONS[i], 1.8, true);
      return true;
    }
    applyTune();
    return true;
  }

  function autoTick() {
    if (!auto || !bus) return;
    if (autoPhase === 'dwell') {
      autoLeft -= 0.05;
      if (autoLeft <= 0) {
        const n = STATIONS.length, i = Math.max(0, STATIONS.indexOf(current));
        autoTarget = ((i + 1) % n) / (n - 1);
        autoPhase = 'tune';
      }
      return;
    }
    const step = 0.05 / 2.8, d = autoTarget - pos;
    if (Math.abs(d) <= step) {
      pos = autoTarget;
      applyTune();
      autoPhase = 'dwell';
      autoLeft = dwell;
    } else {
      pos += Math.sign(d) * step;
      applyTune();
    }
  }

  function setAuto(on, o) {
    auto = !!on;
    if (o && o.dwell) dwell = o.dwell;
    clearInterval(autoTimer);
    autoTimer = 0;
    if (auto) {
      autoPhase = 'dwell';
      autoLeft = dwell;
      autoTimer = setInterval(autoTick, 50);
    }
    return auto;
  }

  function play(name) {
    if (!PIECES[name]) throw new Error('focus-music: unknown station "' + name + '"');
    if (!unlocked && !(ctx && ctx.state === 'running')) {
      pending = name;
      return false;
    }
    const i = STATIONS.indexOf(name);
    if (i >= 0) pos = i / (STATIONS.length - 1);
    start(name);
    return true;
  }

  function stop() {
    pending = null;
    pendingPos = null;
    if (!bus) {
      current = null;
      return;
    }
    const b = bus, p = piece, name = current;
    bus = piece = current = null;
    bedStep = null;
    clearInterval(timer);
    timer = 0;
    const fade = p ? p.fadeOut : 1.5, tok = ++stopToken;
    retire(b, fade, false);
    later(() => {
      if (tok !== stopToken) return;
      for (const fn of ended) fn(name);
    }, fade * 1000 + 60);
  }

  function setVolume(v) {
    const n = Number(v);
    vol = clamp(isNaN(n) ? 0 : n, 0, 1);
    if (bus) {
      const now = ctx.currentTime;
      bus.vol.gain.cancelScheduledValues(now);
      bus.vol.gain.setTargetAtTime(volGain(), now, 0.04);
    }
    return vol;
  }

  function onEnded(fn) {
    if (typeof fn === 'function') ended.add(fn);
    return () => ended.delete(fn);
  }

  function detach() {
    if (typeof window === 'undefined') return;
    for (const e of GESTURES) window.removeEventListener(e, unlock, true);
  }

  function unlock() {
    if (unlocked) return;
    unlocked = true;
    detach();
    const n = pending, p = pendingPos;
    pending = null;
    pendingPos = null;
    if (n) start(n);
    else if (p != null) tune(p);
  }

  function destroy() {
    clearInterval(timer);
    clearInterval(autoTimer);
    timer = 0;
    autoTimer = 0;
    if (bus) bus.teardown();
    bus = piece = current = pending = null;
    bedStep = null;
    for (const id of timers) clearTimeout(id);
    timers.clear();
    detach();
    if (ctx && !opts.audioContext && ctx.close) {
      try {
        ctx.close();
      } catch (e) {}
    }
    ctx = tap = null;
  }

  if (typeof window !== 'undefined') {
    for (const e of GESTURES) window.addEventListener(e, unlock, { capture: true, passive: true });
  }

  return {
    play, stop, setVolume, onEnded, destroy, tune, setAuto,
    get playing() { return !!bus; },
    get current() { return current; },
    get volume() { return vol; },
    get context() { return ctx; },
    get analyser() { return tap; },
    get position() { return pos; },
    get auto() { return auto; },
    stations: STATIONS.slice(),
  };
}
