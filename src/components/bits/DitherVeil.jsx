'use client';

/* DitherVeil — ReactBits, verbatim engine.
 *
 * Registry: https://reactbits.dev/r/DitherVeil-JS-CSS (ogl, WebGL2)
 * Renderer, both fragment programs, the diffusion kernels, the blue-noise
 * generator and the mask pipeline are the registry's, unchanged. What follows
 * the shaders is the integration this site needs; each deviation is marked
 * ADAPTATION and there are seven of them:
 *
 *   1. tone="alpha" — our plate is a halftone *cutout*: its tone lives in the
 *      alpha channel and its RGB is one flat accent colour on every visible
 *      pixel, so the registry's luminance read sees a silhouette with no
 *      modelling. With this set, the alpha is averaged to a tone field (one
 *      sample per dot of the source) and the dither, the ordered screens and
 *      the aperture all read that field instead. tone="luminance" is the
 *      registry's own path. Palettes, levels, kernels and the mask are
 *      untouched either way, and any source that turns out to have alpha is
 *      composited over the ink instead of over black.
 *   2. revealSrc — the aperture can resolve into a second image (the drawing)
 *      instead of the plate's own continuous tone.
 *   3. window-level pointer with a bounds test: the hero's copy sits above the
 *      canvas, so events never reach the container directly.
 *   4. no frames while the pointer rests: the plate is redrawn only while the
 *      brush is travelling, the trail is decaying, a burst is running or the
 *      intro is playing.
 *   5. pause when the tab is hidden (the registry only watches intersection).
 *   6. the canvas is aria-hidden, and the still image underneath is the one the
 *      server renders — the plate is built from that element, not from a second
 *      request for the same file.
 *   7. colours arrive as props read from the live tokens by the shell, so the
 *      plate inverts with the theme instead of forcing the section dark.
 */

import { useEffect, useRef } from 'react';
import { Renderer, Program, Mesh, Triangle, Texture, RenderTarget } from 'ogl';

const ORDERED = { bayer: 0, noise: 1, lines: 2 };

const KERNELS = {
  atkinson: [
    [1, 0, 1 / 8],
    [2, 0, 1 / 8],
    [-1, 1, 1 / 8],
    [0, 1, 1 / 8],
    [1, 1, 1 / 8],
    [0, 2, 1 / 8]
  ],
  floyd: [
    [1, 0, 7 / 16],
    [-1, 1, 3 / 16],
    [0, 1, 5 / 16],
    [1, 1, 1 / 16]
  ]
};

const MASK_SCALE = 0.5;
const MAX_BURSTS = 4;
const BURST_SECONDS = 1.2;
const HOLD = 1.6;
const INTRO_MS = 1100;

const hexToRgb = (hex, fallback = [0, 0, 0]) => {
  const raw = String(hex || '').trim();
  /* Registered colour tokens (--page-hue) compute to an rgb triple rather
     than a hex string; parse both so the ball screen reads the live hue. */
  const rgb = raw.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);
  if (rgb) return [Number(rgb[1]) / 255, Number(rgb[2]) / 255, Number(rgb[3]) / 255];
  let h = raw.replace('#', '');
  if (h.length === 3) h = h.replace(/./g, (c) => c + c);
  const n = parseInt(h.slice(0, 6), 16);
  return Number.isNaN(n)
    ? fallback
    : [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

const fitScale = (w, h, iw, ih, contain) => {
  const ratio = w / h / (iw / ih);
  if (contain) return ratio > 1 ? [ratio, 1] : [1, 1 / ratio];
  return ratio > 1 ? [1, 1 / ratio] : [ratio, 1];
};

const wanderAt = (t, w, h) => [
  w * (0.5 + 0.33 * Math.sin(t * 0.53) + 0.08 * Math.sin(t * 1.31 + 0.6)),
  h * (0.5 + 0.28 * Math.sin(t * 0.71 + 1.1) + 0.07 * Math.cos(t * 1.57))
];

const measureEdge = (context, image) => {
  const size = 32;
  context.canvas.width = size;
  context.canvas.height = size;
  context.drawImage(image, 0, 0, size, size);
  const data = context.getImageData(0, 0, size, size).data;
  const sum = [0, 0, 0];
  const squares = [0, 0, 0];
  let count = 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (x > 0 && y > 0 && x < size - 1 && y < size - 1) continue;
      for (let c = 0; c < 3; c++) {
        const v = data[(y * size + x) * 4 + c] / 255;
        sum[c] += v;
        squares[c] += v * v;
      }
      count++;
    }
  }
  const matte = [sum[0] / count, sum[1] / count, sum[2] / count];
  const spread =
    matte.reduce(
      (total, mean, c) => total + Math.sqrt(Math.max(0, squares[c] / count - mean * mean)),
      0
    ) / 3;
  return { matte, plain: spread < 0.06 };
};

/* ADAPTATION 1, part one: the tone field.
 *
 * The registry reads luminance. A halftone cutout has none to read — every
 * visible pixel of this plate is the same colour — but its dot *coverage* is
 * the picture. Drawing the source at one sample per dot pitch (measured: 7.86px
 * in the 1600px asset) integrates each dot to an average, which is the tone the
 * screen was printed from. The result is written back as an opaque grey map, so
 * every path downstream — CPU diffusion, ordered screens, the aperture — can
 * read it as ordinary luminance and needs no special case. */
const TONE_PIXELS_PER_DOT = 7.2;

const hasAlpha = (image) => {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return false;
  context.drawImage(image, 0, 0, 16, 16);
  const data = context.getImageData(0, 0, 16, 16).data;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 250) return true;
  }
  return false;
};

const buildTone = (image) => {
  const iw = image.naturalWidth || 1;
  const ih = image.naturalHeight || 1;
  const tw = Math.max(2, Math.round(iw / TONE_PIXELS_PER_DOT));
  const th = Math.max(2, Math.round(tw * (ih / iw)));
  const canvas = document.createElement('canvas');
  canvas.width = tw;
  canvas.height = th;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return null;
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, 0, 0, tw, th);
  const data = context.getImageData(0, 0, tw, th);
  const bytes = data.data;
  for (let i = 0; i < bytes.length; i += 4) {
    const coverage = bytes[i + 3];
    bytes[i] = coverage;
    bytes[i + 1] = coverage;
    bytes[i + 2] = coverage;
    bytes[i + 3] = 255;
  }
  context.putImageData(data, 0, 0);
  return canvas;
};

let blueNoise = null;

const getBlueNoise = () => {
  if (blueNoise) return blueNoise;
  const size = 64;
  const n = size * size;
  const wrap = size - 1;
  const taps = [];
  for (let dy = -6; dy <= 6; dy++) {
    for (let dx = -6; dx <= 6; dx++) taps.push(dx, dy, Math.exp(-(dx * dx + dy * dy) / 4.5));
  }
  const energy = new Float32Array(n);
  const on = new Uint8Array(n);
  const splat = (i, sign) => {
    const x = i % size;
    const y = (i - x) / size;
    for (let k = 0; k < taps.length; k += 3) {
      energy[((y + taps[k + 1]) & wrap) * size + ((x + taps[k]) & wrap)] += sign * taps[k + 2];
    }
  };
  const find = (state, highest) => {
    let best = 0;
    let value = highest ? -Infinity : Infinity;
    for (let i = 0; i < n; i++) {
      if (on[i] !== state) continue;
      if (highest ? energy[i] > value : energy[i] < value) {
        value = energy[i];
        best = i;
      }
    }
    return best;
  };
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const initial = Math.round(n * 0.1);
  for (let placed = 0; placed < initial; ) {
    const i = Math.floor(random() * n);
    if (on[i]) continue;
    on[i] = 1;
    splat(i, 1);
    placed++;
  }
  for (let guard = 0; guard < n; guard++) {
    const cluster = find(1, true);
    on[cluster] = 0;
    splat(cluster, -1);
    const gap = find(0, false);
    on[gap] = 1;
    splat(gap, 1);
    if (gap === cluster) break;
  }
  const seedOn = on.slice();
  const seedEnergy = energy.slice();
  const rank = new Uint16Array(n);
  for (let r = initial - 1; r >= 0; r--) {
    const cluster = find(1, true);
    on[cluster] = 0;
    splat(cluster, -1);
    rank[cluster] = r;
  }
  on.set(seedOn);
  energy.set(seedEnergy);
  for (let r = initial; r < n; r++) {
    const gap = find(0, false);
    on[gap] = 1;
    splat(gap, 1);
    rank[gap] = r;
  }
  const data = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const v = Math.floor((rank[i] / n) * 256);
    data[i * 4] = v;
    data[i * 4 + 1] = v;
    data[i * 4 + 2] = v;
    data[i * 4 + 3] = 255;
  }
  blueNoise = data;
  return data;
};

const diffuse = (pixels, cols, rows, kernel, levels, rgb, grade) => {
  const channels = rgb ? 3 : 1;
  const values = new Float32Array(cols * rows * channels);
  for (let i = 0; i < cols * rows; i++) {
    const r = pixels[i * 4] / 255;
    const g = pixels[i * 4 + 1] / 255;
    const b = pixels[i * 4 + 2] / 255;
    /* The plate is a cutout: its ground is transparent, and a transparent
       pixel's stored RGB is not its tone. Without this the diffusion reads the
       ground's colour, grades it up off zero and prints a speckle across the
       whole plate — the tone of a pixel is its colour times its coverage. */
    const a = pixels[i * 4 + 3] / 255;
    if (rgb) {
      values[i * 3] = grade(r) * a;
      values[i * 3 + 1] = grade(g) * a;
      values[i * 3 + 2] = grade(b) * a;
    } else {
      values[i] = grade(0.2126 * r + 0.7152 * g + 0.0722 * b) * a;
    }
  }
  const steps = levels - 1;
  const out = new Uint8Array(cols * rows * 4);
  for (let y = 0; y < rows; y++) {
    const dir = y & 1 ? -1 : 1;
    for (let i = 0; i < cols; i++) {
      const x = dir > 0 ? i : cols - 1 - i;
      const p = y * cols + x;
      for (let c = 0; c < channels; c++) {
        const old = values[p * channels + c];
        const q = Math.min(steps, Math.max(0, Math.round(old * steps))) / steps;
        const err = old - q;
        const byte = Math.round(q * 255);
        if (rgb) out[p * 4 + c] = byte;
        else out[p * 4] = out[p * 4 + 1] = out[p * 4 + 2] = byte;
        for (let k = 0; k < kernel.length; k++) {
          const nx = x + kernel[k][0] * dir;
          const ny = y + kernel[k][1];
          if (nx < 0 || nx >= cols || ny >= rows) continue;
          values[(ny * cols + nx) * channels + c] += err * kernel[k][2];
        }
      }
      out[p * 4 + 3] = 255;
    }
  }
  return out;
};

const vertex = `#version 300 es
in vec2 position;
in vec2 uv;
out vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

const maskFragment = `#version 300 es
precision highp float;

uniform sampler2D tPrev;
uniform vec2 uSize;
uniform vec2 uFrom;
uniform vec2 uTo;
uniform float uRadius;
uniform float uSoftness;
uniform float uStrength;
uniform float uFade;
uniform float uHold;

in vec2 vUv;
out vec4 fragColor;

float strokeDistance(vec2 p, vec2 a, vec2 b) {
  vec2 ab = b - a;
  float h = clamp(dot(p - a, ab) / max(dot(ab, ab), 0.0001), 0.0, 1.0);
  return length(p - a - ab * h);
}

void main() {
  vec2 p = vec2(vUv.x, 1.0 - vUv.y) * uSize;
  float trail = max(texture(tPrev, vUv).r - uFade, 0.0);
  float band = max(uRadius * uSoftness, 1.0) * uHold;
  float d = strokeDistance(p, uFrom, uTo);
  trail = max(trail, clamp((uRadius - d) / band, 0.0, 1.0) * uStrength);
  fragColor = vec4(trail, 0.0, 0.0, 1.0);
}
`;

const viewFragment = `#version 300 es
precision highp float;
precision highp int;

uniform sampler2D tImage;
uniform sampler2D tMask;
uniform sampler2D tNoise;
uniform sampler2D tDiffused;
uniform sampler2D tTone;
uniform sampler2D tReveal;
uniform vec2 uResolution;
uniform vec2 uCover;
uniform vec2 uOffset;
uniform float uLod;
uniform float uCell;
uniform int uPattern;
uniform int uPalette;
uniform float uLevels;
uniform vec3 uInk;
uniform vec3 uPaper;
uniform vec3 uRimColor;
uniform float uRim;
uniform float uContrast;
uniform float uBrightness;
uniform float uReverse;
uniform float uIntro;
uniform float uHold;
uniform vec3 uMatte;
uniform float uKey;
uniform vec2 uSize;
uniform vec4 uBursts[4];
uniform float uBurstWidth;
uniform float uCutout;
uniform float uToneMap;
uniform float uReveal;
uniform float uBall;

in vec2 vUv;
out vec4 fragColor;

float bayer(vec2 cell) {
  ivec2 p = ivec2(mod(cell, 8.0));
  int v = p.x ^ p.y;
  int m = ((v & 1) << 5) | ((p.y & 1) << 4) | ((v & 2) << 2) | ((p.y & 2) << 1) | ((v & 4) >> 1) | ((p.y & 4) >> 2);
  return (float(m) + 0.5) / 64.0;
}

float blueNoise(vec2 cell) {
  return (texelFetch(tNoise, ivec2(mod(cell, 64.0)), 0).r * 255.0 + 0.5) / 256.0;
}

float engraving(vec2 cell) {
  float period = 6.0;
  float f = (mod(cell.x + cell.y, period) + 0.5) / period;
  return clamp(abs(f * 2.0 - 1.0) + (bayer(cell) - 0.5) * (2.0 / period), 0.0, 1.0);
}

vec2 imageUv(vec2 uv) {
  return (uv - 0.5) * uCover + 0.5 + uOffset;
}

/* imageUv gives the CSS window in top-down image fractions, the convention
   the still's object-position uses. Two mirrors separate it from an image
   texture: the frame's uv runs y-up while the window is read top-down, and
   image textures (tImage, tReveal) are uploaded with ogl's default flipY, so
   their texture space runs bottom-up. Mirror both here, once, for every
   image-texture consumer. tTone and the diffusion canvas upload flipY:false
   and keep top-down sampling. */
vec2 imageSampleUv(vec2 uv) {
  vec2 f = imageUv(vec2(uv.x, 1.0 - uv.y));
  return vec2(f.x, 1.0 - f.y);
}

float within(vec2 p) {
  vec2 s = step(vec2(0.0), p) * step(p, vec2(1.0));
  return s.x * s.y;
}

vec3 grade(vec3 c) {
  return pow(clamp((c - 0.5) * uContrast + 0.5 + uBrightness, 0.0, 1.0), vec3(1.6));
}

float gradeScalar(float v) {
  return pow(clamp((v - 0.5) * uContrast + 0.5 + uBrightness, 0.0, 1.0), 1.15);
}

/* A tap's wave is a soft band, not a ring with a hard lip: the mask falls off
   as a gaussian across the wave front and the whole band fades with burst.w,
   so it dissolves into the screen instead of ending on a circle. */
float shockwave(vec2 p) {
  float value = 0.0;
  for (int i = 0; i < 4; i++) {
    vec4 burst = uBursts[i];
    if (burst.w <= 0.0) continue;
    float offset = distance(p, burst.xy) - burst.z;
    float band = max(uBurstWidth * 0.55, 1.0);
    float ring = exp(-(offset * offset) / (2.0 * band * band));
    value = max(value, ring * burst.w);
  }
  return value;
}

vec3 toned(vec3 c) {
  return uPalette == 1 ? grade(c) : grade(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))));
}

vec3 quantize(vec3 v, float t) {
  float steps = max(uLevels - 1.0, 1.0);
  vec3 s = v * steps;
  vec3 base = floor(s);
  return min(base + step(vec3(t), s - base), vec3(steps)) / steps;
}

/* The screen prints balls, not cells.
 *
 * A cell's tone is the *area* of the dot it carries, so the plate reads as a
 * halftone of round marks at any device pixel ratio: the radius is measured in
 * cell units, which makes it resolution-independent by construction, and the
 * edge is analytic (fwidth) rather than a texture, so it stays round when the
 * canvas scales instead of turning into a staircase.
 *
 * The reach curve is HalftoneReveal's — sqrt(t/pi) — capped at 0.46 of the cell
 * so the fullest face still shows a hairline of ground between neighbouring
 * balls. A dot that reaches the inscribed circle merges with its neighbours and
 * the screen stops reading as balls; the gap is what keeps it a screen.
 *
 * Each ball is then lit as a calm bead: the cell's local offset is the surface
 * normal's xy, a wrapped key light runs from a deep blue lower-right to the
 * full page hue at the top-left, and the glint is a broad, low-gain highlight
 * toward the rim colour rather than a white spark on every cell. The whole
 * screen is derived from the page hue — no colour enters through the shading —
 * so it reads as a deliberate blue-ball portrait. scripts/portrait-balls.py
 * mirrors this function for the still poster. */
const float BALL_REACH = 0.46;
const float BALL_DEEP = 0.58;
const float BALL_GLINT = 0.5;

float dotReach(float t) {
  t = clamp(t, 0.0, 1.0);
  return min(BALL_REACH, sqrt(t / 3.14159));
}

float dotBall(vec2 px, float t, out vec3 tint) {
  vec2 local = fract(px / uCell) - 0.5;
  float d = length(local);
  float r = dotReach(t);
  float w = max(fwidth(d), 0.0001) * 0.9;
  /* A dot smaller than a pixel would print at partial opacity and grey the
     plate out; the second term holds its weight instead. */
  float cover = (1.0 - smoothstep(r - w, r + w, d)) * clamp(r / (w * 2.0), 0.0, 1.0) * smoothstep(0.0, 0.03, t);
  /* The normal only means anything inside the dot. Outside it the offset
     divided by a vanishing radius explodes, the glint goes to infinity and the
     tint to NaN — which the blend then paints as black at every empty cell,
     over the whole plate. Guard the radius, clamp the normal, clamp the tint. */
  vec2 n = r > 0.0001 ? clamp(local / r, -1.0, 1.0) : vec2(0.0);
  float z = sqrt(max(0.0, 1.0 - dot(n, n)));
  vec3 normal = vec3(n, z);
  float key = clamp(dot(normal, normalize(vec3(-0.45, -0.52, 0.72))), 0.0, 1.0);
  float shade = pow(0.5 + 0.5 * key, 1.3);
  vec3 body = mix(uPaper * BALL_DEEP, uPaper, shade);
  float glint = pow(clamp(dot(normal, normalize(vec3(-0.34, -0.42, 0.84))), 0.0, 1.0), 5.0);
  tint = clamp(mix(body, uRimColor, glint * BALL_GLINT), 0.0, 1.0);
  return cover;
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uResolution.y - gl_FragCoord.y);
  vec2 cell = floor(px / uCell);
  vec2 center = (cell + 0.5) * uCell;
  vec2 cellUv = vec2(center.x / uResolution.x, 1.0 - center.y / uResolution.y);

  vec2 sampleUv = imageUv(cellUv);
  float framed = within(sampleUv);
  float tone = 0.0;
  if (uToneMap > 0.5) {
    tone = gradeScalar(texture(tTone, sampleUv).r) * framed;
  } else {
    vec4 s4 = textureLod(tImage, imageSampleUv(cellUv), uLod);
    vec3 base = mix(s4.rgb, s4.rgb * s4.a, uCutout);
    tone = gradeScalar(dot(base, vec3(0.2126, 0.7152, 0.0722))) * framed;
  }

  vec3 level = vec3(0.0);
  float t = uPattern == 1 ? blueNoise(cell) : (uPattern == 2 ? engraving(cell) : bayer(cell));
  if (uBall < 0.5) {
    if (uPattern == 3) {
      level = texelFetch(tDiffused, ivec2(cell), 0).rgb;
    } else if (uToneMap > 0.5) {
      level = quantize(vec3(tone), t);
    } else {
      vec4 s4 = textureLod(tImage, imageSampleUv(cellUv), uLod);
      vec3 base = mix(s4.rgb, s4.rgb * s4.a, uCutout);
      level = quantize(toned(mix(uMatte, base, framed)), t);
    }
  }

  vec3 color = mix(uInk, mix(uInk, uPaper, level), max(framed, uKey));

  vec2 photoUv = imageUv(vUv);
  vec2 photoTex = imageSampleUv(vUv);
  vec3 photo;
  if (uCutout > 0.5) {
    vec3 resolved = mix(uInk, texture(tImage, photoTex).rgb, texture(tImage, photoTex).a);
    if (uToneMap > 0.5) resolved = mix(uInk, uPaper, gradeScalar(texture(tTone, photoUv).r));
    if (uReveal > 0.5) {
      vec4 rev = texture(tReveal, photoTex);
      resolved = mix(resolved, rev.rgb, rev.a);
    }
    photo = mix(uInk, resolved, within(photoUv));
  } else {
    vec3 raw = texture(tImage, photoTex).rgb;
    vec3 backdrop = mix(uInk, uPaper, toned(uMatte));
    float plain = uKey * (1.0 - smoothstep(0.05, 0.22, distance(raw, uMatte)));
    photo = mix(mix(uInk, backdrop, uKey), mix(raw, backdrop, plain), within(photoUv));
  }

  vec2 point = vec2(cellUv.x, 1.0 - cellUv.y) * uSize;
  float mask = max(clamp(texture(tMask, cellUv).r * uHold, 0.0, 1.0), shockwave(point));
  float shown = mix(mask, 1.0 - mask, uReverse);
  float order = bayer(cell.yx);
  float low = order * (1.0 - uRim);

  vec2 aspect = vec2(uResolution.x / uResolution.y, 1.0);
  float spread = length((cellUv - 0.5) * aspect) / length(aspect * 0.5);
  float appear = step(spread * 0.72 + bayer(cell + vec2(3.0, 5.0)) * 0.28, uIntro * 1.001);

  if (uBall < 0.5) {
    color = mix(color, uRimColor, step(low, shown) * step(0.001, uRim));
    color = mix(color, photo, step(low + uRim, shown));
    fragColor = vec4(mix(uInk, color, appear), 1.0);
    return;
  }

  /* The ball screen: one sphere per cell, its radius set by the tone the
     portrait carries there. The ground is transparent — the page wash behind
     the plate shows through every empty cell and around the cut-out head — so
     the ball layer and the revealed tone both carry alpha only where the
     portrait is. */
  vec3 ballColor;
  float coverage = dotBall(px, tone, ballColor);

  vec4 baseLayer = vec4(0.0);
  vec4 ballLayer = vec4(ballColor * coverage, coverage);
  vec4 layer = mix(baseLayer, ballLayer, coverage);

  vec4 srcTex = texture(tImage, photoTex);
  float lum = dot(srcTex.rgb, vec3(0.2126, 0.7152, 0.0722));
  if (uToneMap > 0.5) lum = gradeScalar(texture(tTone, photoUv).r);
  vec3 photoColor = mix(uInk, uPaper, clamp(lum, 0.0, 1.0));
  float photoAlpha = srcTex.a * within(photoUv);
  if (uReveal > 0.5) {
    vec4 rev = texture(tReveal, photoTex);
    photoColor = mix(photoColor, rev.rgb, rev.a);
    photoAlpha = max(photoAlpha, rev.a * within(photoUv));
  }
  vec4 photoLayer = vec4(photoColor * photoAlpha, photoAlpha);
  layer = mix(layer, photoLayer, step(low + uRim, shown));
  /* The intro wave opens from the centre as a soft ramp, not a bayer-cut
     circle, so the plate arrives out of the ground instead of wiping onto it. */
  float opened = clamp((uIntro * 1.12 - spread) / 0.18, 0.0, 1.0);
  layer = mix(baseLayer, layer, opened * opened * (3.0 - 2.0 * opened));
  fragColor = layer;
}
`;

/**
 * The registry's prop set, confirmed against the source, plus the three the
 * integration needs (toneFromAlpha, revealSrc, className/style).
 *
 * @typedef {Object} DitherVeilProps
 * @property {string} src
 * @property {'contain'|'cover'} [fit]
 * @property {'floyd'|'atkinson'|'bayer'|'noise'|'lines'} [pattern]
 * @property {number} [pixelSize]
 * @property {number} [levels]
 * @property {'duotone'|'rgb'} [palette]
 * @property {string} [inkColor]
 * @property {string} [paperColor]
 * @property {number} [contrast]
 * @property {number} [brightness]
 * @property {number} [revealRadius]
 * @property {number} [softness]
 * @property {number} [linger]
 * @property {string} [rimColor]
 * @property {number} [rim]
 * @property {boolean} [reverse]
 * @property {boolean} [wander]
 * @property {boolean} [clickBurst]
 * @property {'alpha'|'luminance'} [tone]
 * @property {string|null} [revealSrc]
 * @property {boolean} [ball]
 * @property {string} [className]
 * @property {import('react').CSSProperties} [style]
 */

/** @param {DitherVeilProps} props */
const DitherVeil = ({
  src,
  fit = 'cover',
  pattern = 'floyd',
  pixelSize = 2,
  levels = 2,
  palette = 'duotone',
  inkColor,
  paperColor,
  contrast = 1.15,
  brightness = 0,
  revealRadius = 200,
  softness = 0.6,
  linger = 1,
  rimColor,
  rim = 0,
  reverse = false,
  wander = false,
  clickBurst = true,
  tone = 'luminance',
  revealSrc = null,
  ball = false,
  className = '',
  style
}) => {
  const containerRef = useRef(null);
  const settingsRef = useRef(null);
  const wakeRef = useRef(() => {});
  const wakeSignatureRef = useRef('');
  const focusRef = useRef([0.5, 0.5]);
  const toneRef = useRef(tone);

  settingsRef.current = {
    fit,
    pattern,
    pixelSize,
    levels,
    palette,
    inkColor,
    paperColor,
    contrast,
    brightness,
    revealRadius,
    softness,
    linger,
    rimColor,
    rim,
    reverse,
    wander,
    clickBurst,
    tone,
    revealSrc,
    ball
  };

  /* Props reach the loop through the ref, so a render only has to wake it when
     one of them actually changed: a parent that re-renders touches nothing. */
  useEffect(() => {
    const signature = JSON.stringify(settingsRef.current);
    if (signature === wakeSignatureRef.current) return;
    wakeSignatureRef.current = signature;
    wakeRef.current();
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    toneRef.current = tone;
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const renderer = new Renderer({
      /* A dot screen needs six device pixels per cell to print a round dot, and
         a phone is the one place the plate is small enough that the pitch
         cannot be raised to buy them. So the buffer follows the display up to
         3x instead of stopping at 2x: a 2px screen on a 3x phone is 6 device
         pixels, which is the same dot a 3px screen gives a 2x laptop. The
         canvas stays transparent so the dark theme's fold reads through the
         ball screen at its backdrop alpha. */
      dpr: Math.min(window.devicePixelRatio || 1, 3),
      alpha: true,
      antialias: false
    });
    const gl = renderer.gl;
    gl.clearColor(0, 0, 0, 0);
    const canvas = gl.canvas;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.setAttribute('aria-hidden', 'true');
    container.appendChild(canvas);

    const floatMask = renderer.isWebgl2 && !!renderer.getExtension('EXT_color_buffer_float');
    const geometry = new Triangle(gl);

    const dataTexture = () =>
      new Texture(gl, {
        image: new Uint8Array(4),
        width: 1,
        height: 1,
        generateMipmaps: false,
        flipY: false,
        minFilter: gl.NEAREST,
        magFilter: gl.NEAREST
      });
    const imageTexture = new Texture(gl, {
      minFilter: gl.LINEAR_MIPMAP_LINEAR,
      magFilter: gl.LINEAR
    });
    const noiseTexture = dataTexture();
    const diffusedTexture = dataTexture();
    const toneTexture = new Texture(gl, {
      image: new Uint8Array([0, 0, 0, 255]),
      width: 1,
      height: 1,
      generateMipmaps: false,
      flipY: false,
      minFilter: gl.LINEAR,
      magFilter: gl.LINEAR
    });
    const revealTexture = new Texture(gl, {
      image: new Uint8Array([0, 0, 0, 0]),
      width: 1,
      height: 1,
      generateMipmaps: false,
      minFilter: gl.LINEAR,
      magFilter: gl.LINEAR
    });

    const createMask = (w, h) =>
      new RenderTarget(gl, {
        width: w,
        height: h,
        depth: false,
        type: floatMask ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE,
        internalFormat: floatMask ? gl.RGBA16F : gl.RGBA,
        minFilter: gl.LINEAR,
        magFilter: gl.LINEAR
      });
    const destroyMask = (target) => {
      gl.deleteFramebuffer(target.buffer);
      gl.deleteTexture(target.texture.texture);
    };
    let masks = [createMask(2, 2), createMask(2, 2)];

    const maskUniforms = {
      tPrev: { value: masks[0].texture },
      uSize: { value: [1, 1] },
      uFrom: { value: [0, 0] },
      uTo: { value: [0, 0] },
      uRadius: { value: 1 },
      uSoftness: { value: 0.5 },
      uStrength: { value: 0 },
      uFade: { value: 1 },
      uHold: { value: HOLD }
    };
    const viewUniforms = {
      tImage: { value: imageTexture },
      tMask: { value: masks[0].texture },
      tNoise: { value: noiseTexture },
      tDiffused: { value: diffusedTexture },
      tTone: { value: toneTexture },
      tReveal: { value: revealTexture },
      uResolution: { value: [1, 1] },
      uCover: { value: [1, 1] },
      uOffset: { value: [0, 0] },
      uLod: { value: 0 },
      uCell: { value: 3 },
      uPattern: { value: 0 },
      uPalette: { value: 0 },
      uLevels: { value: 2 },
      uInk: { value: [0, 0, 0] },
      uPaper: { value: [1, 1, 1] },
      uRimColor: { value: [1, 1, 1] },
      uRim: { value: 0 },
      uContrast: { value: 1 },
      uBrightness: { value: 0 },
      uReverse: { value: 0 },
      uIntro: { value: 0 },
      uHold: { value: HOLD },
      uMatte: { value: [0, 0, 0] },
      uKey: { value: 0 },
      uSize: { value: [1, 1] },
      uBursts: { value: Array.from({ length: MAX_BURSTS * 4 }, () => 0) },
      uBurstWidth: { value: 60 },
      uCutout: { value: 0 },
      uToneMap: { value: 0 },
      uReveal: { value: 0 },
      uBall: { value: 0 }
    };
    const program = (fragment, uniforms) =>
      new Program(gl, { vertex, fragment, uniforms, depthTest: false, depthWrite: false });
    const maskMesh = new Mesh(gl, { geometry, program: program(maskFragment, maskUniforms) });
    const viewMesh = new Mesh(gl, { geometry, program: program(viewFragment, viewUniforms) });

    const sampler = document.createElement('canvas');
    const samplerContext = sampler.getContext('2d', { willReadFrequently: true });

    let image = null;
    let toneMap = null;
    let revealReady = false;
    let cutout = false;
    let introStart = 0;
    let diffusedKey = '';
    let diffusionBlocked = false;
    let width = 1;
    let height = 1;
    let visible = true;
    let raf = 0;
    let last = performance.now();
    let trailUntil = 0;
    let presence = 0;
    let drift = 0;
    const pointer = { x: 0, y: 0, inside: false, fresh: true, placed: false };
    const brush = { x: 0, y: 0, px: 0, py: 0 };
    const bursts = [];

    let resizePending = false;
    const applyLayout = () => {
      width = Math.max(1, container.clientWidth);
      height = Math.max(1, container.clientHeight);
      /* The framing is a CSS decision: the plate sets --portrait-focus-x/y and
         the still's object-position reads the same pair, so the field and the
         still can never frame the drawing differently. Read it on every resize. */
      const css = getComputedStyle(container);
      const fx = parseFloat(css.getPropertyValue('--portrait-focus-x'));
      const fy = parseFloat(css.getPropertyValue('--portrait-focus-y'));
      focusRef.current = [
        Number.isFinite(fx) ? fx / 100 : 0.5,
        Number.isFinite(fy) ? fy / 100 : 0.5
      ];
      renderer.setSize(width, height);
      viewUniforms.uResolution.value = [canvas.width, canvas.height];
      maskUniforms.uSize.value = [width, height];
      viewUniforms.uSize.value = [width, height];
      const mw = Math.max(2, Math.round(width * MASK_SCALE));
      const mh = Math.max(2, Math.round(height * MASK_SCALE));
      if (mw !== masks[0].width || mh !== masks[0].height) {
        const previous = masks;
        masks = [createMask(mw, mh), createMask(mw, mh)];
        maskUniforms.tPrev.value = previous[0].texture;
        maskUniforms.uStrength.value = 0;
        maskUniforms.uFade.value = 0;
        renderer.render({ scene: maskMesh, target: masks[0] });
        previous.forEach(destroyMask);
      }
      if (!pointer.placed) {
        pointer.x = width / 2;
        pointer.y = height / 2;
      }
    };

    const layout = () => {
      resizePending = true;
      wake();
    };

    const updateDiffusion = (cell, s) => {
      if (!image || !samplerContext) return;
      const cols = Math.ceil(canvas.width / cell);
      const rows = Math.ceil(canvas.height / cell);
      const key = [
        s.pattern,
        s.levels,
        s.palette,
        s.contrast,
        s.brightness,
        s.fit,
        focusRef.current[0].toFixed(3),
        focusRef.current[1].toFixed(3),
        s.tone === 'alpha' ? 'tone' : 'rgb',
        cols,
        rows,
        canvas.width,
        canvas.height
      ].join('|');
      if (key === diffusedKey) return;
      diffusedKey = key;
      sampler.width = cols;
      sampler.height = rows;
      samplerContext.imageSmoothingEnabled = true;
      samplerContext.imageSmoothingQuality = 'high';
      /* The diffusion input is the frame the shader samples, expressed in cells:
         `uCover` maps frame uv to image uv, so the image's rect in the frame is
         `1 / cover` cells wide and centred. Drawing the whole source into that
         rect (four-argument drawImage — no source crop, so no dependence on how
         a `w`-descriptor srcset reports its intrinsic size) reproduces the
         shader exactly, and anything outside it stays transparent and dithers
         to ink. With tone="alpha" the source is the tone map instead: drawing
         the halftone's own screen at cell resolution samples its lattice and
         the ordered result is worms. */
      const [cx, cy] = viewUniforms.uCover.value;
      const source = s.tone === 'alpha' && toneMap ? toneMap : image;
      const w = cols / Math.max(cx, 0.0001);
      const h = rows / Math.max(cy, 0.0001);
      const [fx, fy] = focusRef.current;
      const ox = -(fx - 0.5) * (1 - cx) * w;
      const oy = -(fy - 0.5) * (1 - cy) * h;
      samplerContext.clearRect(0, 0, cols, rows);
      if (source) samplerContext.drawImage(source, (cols - w) / 2 + ox, (rows - h) / 2 + oy, w, h);
      const grade = (v) =>
        Math.pow(
          Math.min(1, Math.max(0, (v - 0.5) * s.contrast + 0.5 + s.brightness)),
          1.6
        );
      const pixels = samplerContext.getImageData(0, 0, cols, rows).data;
      diffusedTexture.image = diffuse(
        pixels,
        cols,
        rows,
        KERNELS[s.pattern],
        s.levels,
        s.palette === 'rgb',
        grade
      );
      diffusedTexture.width = cols;
      diffusedTexture.height = rows;
      diffusedTexture.needsUpdate = true;
    };

    const frame = (now) => {
      raf = 0;
      if (resizePending) {
        resizePending = false;
        applyLayout();
      }
      const s = settingsRef.current;
      if (!s) return;
      if (document.hidden) return;
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;

      const wanderOn = s.wander && !reducedMotion;
      let targetX = pointer.x;
      let targetY = pointer.y;
      if (!pointer.inside && wanderOn) {
        drift = Math.min(1, drift + dt / 1.2);
        const [wx, wy] = wanderAt(now / 1000, width, height);
        const k = drift * drift * (3 - 2 * drift);
        targetX += (wx - targetX) * k;
        targetY += (wy - targetY) * k;
      } else {
        drift = 0;
      }

      presence += ((pointer.inside || wanderOn ? 1 : 0) - presence) * (1 - Math.exp(-dt / 0.16));
      /* A pointer that rests opens the aperture and stays: snap the asymptote,
         or the loop can hover a thousandth short of rest forever. */
      if (presence > 0.995) presence = 1;
      else if (presence < 0.002) presence = 0;

      if (pointer.fresh) {
        brush.x = brush.px = targetX;
        brush.y = brush.py = targetY;
        pointer.fresh = false;
      } else {
        const follow = 1 - Math.exp(-dt / 0.035);
        brush.x += (targetX - brush.x) * follow;
        brush.y += (targetY - brush.y) * follow;
      }

      const burstData = viewUniforms.uBursts.value;
      burstData.fill(0);
      for (let i = bursts.length - 1; i >= 0; i--) {
        if ((now - bursts[i].start) / 1000 >= BURST_SECONDS) bursts.splice(i, 1);
      }
      bursts.forEach((b, i) => {
        const k = Math.max(0, (now - b.start) / 1000 / BURST_SECONDS);
        /* The registry's burst crosses the whole plate. A tap has to displace
           about what the brush displaces, or a phone gets a full-frame flash
           from one fingertip. */
        const reach = Math.min(
          Math.hypot(Math.max(b.x, width - b.x), Math.max(b.y, height - b.y)) + viewUniforms.uBurstWidth.value,
          s.revealRadius * 2.4
        );
        burstData[i * 4] = b.x;
        burstData[i * 4 + 1] = b.y;
        burstData[i * 4 + 2] = reach * Math.sin((k * Math.PI) / 2);
        burstData[i * 4 + 3] = 1 - k * k * k;
      });

      if (presence > 0.002) trailUntil = now + s.linger * 1000 + 150;

      const minFade = floatMask ? 0 : 1.5 / 255;
      const fade = s.linger > 0 ? dt / s.linger : 1;
      maskUniforms.tPrev.value = masks[0].texture;
      maskUniforms.uFrom.value = [brush.px, brush.py];
      maskUniforms.uTo.value = [brush.x, brush.y];
      maskUniforms.uRadius.value = s.revealRadius * (0.45 + 0.55 * presence);
      maskUniforms.uSoftness.value = s.softness;
      maskUniforms.uStrength.value = presence;
      maskUniforms.uFade.value = Math.max(fade, minFade);
      viewUniforms.uBurstWidth.value = Math.max(96, s.revealRadius * 1.4);
      renderer.render({ scene: maskMesh, target: masks[1] });
      masks.reverse();
      brush.px = brush.x;
      brush.py = brush.y;

      /* The screen's pitch is a decision about the plate, not a constant: the
         phone's plate is 406 CSS px wide and its face only 200, so a coarser
         screen loses the face; the desktop's plate is 958 and its face 500, so
         it can spend a CSS pixel per cell to give the dot the device pixels it
         needs to read as a ball. Below 800 CSS px of plate the pitch stays as
         asked; above it the screen steps up one. */
      const pitch = Math.max(2, s.pixelSize);
      const cell = Math.max(3, Math.round(pitch * renderer.dpr));
      if (image) {
        viewUniforms.uCover.value = fitScale(
          canvas.width,
          canvas.height,
          image.naturalWidth,
          image.naturalHeight,
          s.fit === 'contain'
        );
        const [fx, fy] = focusRef.current;
        const [cx, cy] = viewUniforms.uCover.value;
        viewUniforms.uOffset.value = [(fx - 0.5) * (1 - cx), (fy - 0.5) * (1 - cy)];
      }
      let patternIndex = ORDERED[s.pattern] ?? 0;
      if (s.ball) {
        patternIndex = 0;
      } else if (KERNELS[s.pattern]) {
        patternIndex = 0;
        if (image && !diffusionBlocked) {
          try {
            updateDiffusion(cell, s);
            patternIndex = 3;
          } catch {
            diffusionBlocked = true;
          }
        }
      }
      if (patternIndex === 1 && noiseTexture.width !== 64) {
        noiseTexture.image = getBlueNoise();
        noiseTexture.width = 64;
        noiseTexture.height = 64;
        noiseTexture.needsUpdate = true;
      }

      const texelsPerPixel = image
        ? (viewUniforms.uCover.value[0] * image.naturalWidth) / canvas.width
        : 1;
      viewUniforms.tMask.value = masks[0].texture;
      viewUniforms.uCell.value = cell;
      viewUniforms.uLod.value = Math.log2(Math.max(cell * texelsPerPixel, 1));
      viewUniforms.uPattern.value = patternIndex;
      viewUniforms.uPalette.value = s.palette === 'rgb' ? 1 : 0;
      viewUniforms.uLevels.value = Math.max(2, Math.round(s.levels));
      viewUniforms.uInk.value = hexToRgb(s.inkColor);
      viewUniforms.uPaper.value = hexToRgb(s.paperColor);
      viewUniforms.uRimColor.value = hexToRgb(s.rimColor);
      viewUniforms.uRim.value = Math.min(Math.max(s.rim, 0), 0.95);
      viewUniforms.uContrast.value = s.contrast;
      viewUniforms.uBrightness.value = s.brightness;
      viewUniforms.uReverse.value = s.reverse ? 1 : 0;
      viewUniforms.uCutout.value = cutout ? 1 : 0;
      viewUniforms.uToneMap.value = s.tone === 'alpha' && toneMap ? 1 : 0;
      viewUniforms.uReveal.value = s.revealSrc && revealReady ? 1 : 0;
      viewUniforms.uBall.value = s.ball ? 1 : 0;
      const intro = image ? Math.min(1, (now - introStart) / INTRO_MS) : 0;
      viewUniforms.uIntro.value = 1 - Math.pow(1 - intro, 2);
      renderer.render({ scene: viewMesh });

      if (Math.abs(brush.x - targetX) < 0.5) brush.x = targetX;
      if (Math.abs(brush.y - targetY) < 0.5) brush.y = targetY;
      const moving = brush.x !== targetX || brush.y !== targetY;
      const settled =
        !moving &&
        (pointer.inside ? presence >= 1 : presence === 0) &&
        bursts.length === 0 &&
        (!image || intro >= 1);
      const busy =
        (!settled && (pointer.inside || wanderOn || presence > 0.002 || now < trailUntil)) ||
        bursts.length > 0 ||
        (image && intro < 1);
      if (busy && visible && !document.hidden) raf = requestAnimationFrame(frame);
    };

    const wake = () => {
      if (raf || !visible || document.hidden) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    wakeRef.current = wake;

    /* The still is already in the document, carrying the ladder candidate this
       viewport needs, so the plate is built from that element: one request, one
       decode, and the plate and the still can never disagree about which file
       they are. `src` is the fallback for a caller that renders no still. */
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => {
      image = img;
      imageTexture.image = img;
      cutout = hasAlpha(img);
      container.dataset.cutout = cutout ? '1' : '0';
      try {
        if (samplerContext && !cutout) {
          const edge = measureEdge(samplerContext, img);
          viewUniforms.uMatte.value = edge.matte;
          viewUniforms.uKey.value = edge.plain ? 1 : 0;
        }
      } catch {}
      if (toneRef.current === 'alpha') {
        toneMap = buildTone(img);
        if (toneMap) {
          toneTexture.image = toneMap;
          toneTexture.width = toneMap.width;
          toneTexture.height = toneMap.height;
          toneTexture.needsUpdate = true;
        }
      }
      diffusedKey = '';
      introStart = performance.now();
      wake();
    };
    img.src = src;

    if (revealSrc) {
      const reveal = new Image();
      reveal.crossOrigin = 'anonymous';
      reveal.decoding = 'async';
      reveal.onload = () => {
        revealTexture.image = reveal;
        revealTexture.width = reveal.naturalWidth;
        revealTexture.height = reveal.naturalHeight;
        revealTexture.needsUpdate = true;
        revealReady = true;
        wake();
      };
      reveal.src = revealSrc;
    }

    const withinRect = (e) => {
      const rect = container.getBoundingClientRect();
      return (
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom
      );
    };
    const locate = (e) => {
      const rect = container.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.placed = true;
    };
    /* ADAPTATION 3: the hero's copy is painted above this canvas, so a
       container-level listener would only fire over the empty part of the
       plate. */
    const onMove = (e) => {
      if (!withinRect(e)) {
        if (pointer.inside) {
          pointer.inside = false;
          wake();
        }
        return;
      }
      locate(e);
      if (!pointer.inside) {
        pointer.inside = true;
        pointer.fresh = true;
      }
      wake();
    };
    const onLeaveWindow = () => {
      if (!pointer.inside) return;
      pointer.inside = false;
      wake();
    };
    const onDown = (e) => {
      if (!withinRect(e)) return;
      onMove(e);
      if (!settingsRef.current?.clickBurst || (e.pointerType === 'mouse' && e.button !== 0)) return;
      bursts.push({ x: pointer.x, y: pointer.y, start: performance.now() });
      if (bursts.length > MAX_BURSTS) bursts.shift();
      wake();
    };
    /* A finger has no hover, so a tap must not leave the aperture parked where
       it landed: on release the pointer leaves, the mask decays back and the
       ball screen refills the cell. A mouse keeps its brush under the cursor. */
    const onUp = (e) => {
      if (e.pointerType === 'mouse') return;
      onLeaveWindow();
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', onLeaveWindow, { passive: true });
    document.addEventListener('pointerleave', onLeaveWindow);

    const resizeObserver = new ResizeObserver(() => {
      layout();
      wake();
    });
    resizeObserver.observe(container);
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) wake();
      else {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    });
    intersectionObserver.observe(container);

    /* ADAPTATION 5: the registry never pauses for a hidden tab, only for a
       plate that scrolled away. A phone is backgrounded far more often. */
    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else {
        wake();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    layout();
    wake();

    return () => {
      cancelAnimationFrame(raf);
      wakeRef.current = () => {};
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      img.onload = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onLeaveWindow);
      document.removeEventListener('pointerleave', onLeaveWindow);
      document.removeEventListener('visibilitychange', onVisibility);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, revealSrc]);

  return <div ref={containerRef} className={`dither-veil ${className}`.trim()} style={style} />;
};

export default DitherVeil;
