'use client';

/* DitherVeil — ReactBits engine, reduced to the round-dot screen.
 *
 * Registry: https://reactbits.dev/r/DitherVeil-JS-CSS (ogl, WebGL2)
 * The renderer, the mask pipeline and the ball screen are the registry's. The
 * ordered screens (bayer / blue-noise / engraving), the diffusion kernels and
 * the thresholded square-cell glyph are retired: the site prints one glyph,
 * the analytic round bead of dotBall, and tone enters its radius only. What
 * follows the shaders is the integration this site needs; each deviation is
 * marked ADAPTATION and there are eight of them:
 *
 *   1. tone="alpha" — our plate is a halftone *cutout*: its tone lives in the
 *      alpha channel and its RGB is one flat accent colour on every visible
 *      pixel, so the registry's luminance read sees a silhouette with no
 *      modelling. With this set, the alpha is averaged to a tone field (one
 *      sample per dot of the source) and the ball screen and the aperture
 *      read that field instead. tone="luminance" is the registry's own path,
 *      and any source that turns out to have alpha is composited over the ink
 *      instead of over black.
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
 *   7. colours arrive as props from the shell and are the plate's own in both
 *      themes: one blue on the page ground, no inversion in light mode.
 *   8. the edge fade: wherever the plate meets a viewport edge or a section
 *      boundary the screen dissolves over a band proportional to the cell
 *      pitch (8-16 CSS px), the same grammar the poster's CSS mask uses.
 */

import { useEffect, useRef } from 'react';
import { Renderer, Program, Mesh, Triangle, Texture, RenderTarget } from 'ogl';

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
uniform sampler2D tTone;
uniform sampler2D tReveal;
uniform vec2 uResolution;
uniform vec2 uCover;
uniform vec2 uOffset;
uniform float uLod;
uniform float uCell;
uniform vec3 uInk;
uniform vec3 uPaper;
uniform vec3 uRimColor;
uniform float uRim;
uniform float uContrast;
uniform float uBrightness;
uniform float uReverse;
uniform float uIntro;
uniform float uHold;
uniform vec2 uSize;
uniform vec4 uBursts[4];
uniform float uBurstWidth;
uniform float uCutout;
uniform float uToneMap;
uniform float uReveal;
uniform vec4 uEdge;
uniform float uFadeBand;
uniform float uChrome;
uniform vec2 uTilt;

in vec2 vUv;
out vec4 fragColor;

float bayer(vec2 cell) {
  ivec2 p = ivec2(mod(cell, 8.0));
  int v = p.x ^ p.y;
  int m = ((v & 1) << 5) | ((p.y & 1) << 4) | ((v & 2) << 2) | ((p.y & 2) << 1) | ((v & 4) >> 1) | ((p.y & 4) >> 2);
  return (float(m) + 0.5) / 64.0;
}

vec2 imageUv(vec2 uv) {
  return (uv - 0.5) * uCover + 0.5 + uOffset;
}

/* imageUv gives the CSS window in top-down image fractions, the convention
   the still's object-position uses. Two mirrors separate it from an image
   texture: the frame's uv runs y-up while the window is read top-down, and
   image textures (tImage, tReveal) are uploaded with ogl's default flipY, so
   their texture space runs bottom-up. Mirror both here, once, for every
   image-texture consumer. tTone uploads flipY:false and keeps top-down
   sampling. */
vec2 imageSampleUv(vec2 uv) {
  vec2 f = imageUv(vec2(uv.x, 1.0 - uv.y));
  return vec2(f.x, 1.0 - f.y);
}

float within(vec2 p) {
  vec2 s = step(vec2(0.0), p) * step(p, vec2(1.0));
  return s.x * s.y;
}

float gradeScalar(float v) {
  return pow(clamp((v - 0.5) * uContrast + 0.5 + uBrightness, 0.0, 1.0), 1.15);
}

/* ── the chrome pass (experiment, uChrome > 0 only) ───────────────────────── *
 *
 * The reference is polished glass under a spectral film: dark chrome body,
 * bands of teal and magenta riding the curvature, a warm scatter at the
 * dissolve edges. The grade is one operation — hue rotation about the
 * luminance axis — applied with a phase, never a new paint. Rotating chroma
 * around luma holds every pixel's measured luminance, so a hue swing cannot
 * move a colour across a contrast bar, and because the phase never carries the
 * angle out of the page hue's neighbourhood the palette stays the route's own
 * family: cobalt turns, it does not leave. uTilt leans the key light with the
 * pointer, so the bands travel with the hand; the lean only updates inside
 * frames the brush already pays for, and freezes at rest. */

vec3 hueSwing(vec3 c, float angle) {
  float y = dot(c, vec3(0.2126, 0.7152, 0.0722));
  vec2 chroma = vec2(
    dot(c - y, vec3(0.5959, -0.2746, -0.3213)),
    dot(c - y, vec3(0.2115, -0.5227, 0.3112))
  );
  float s = sin(angle);
  float co = cos(angle);
  vec2 rot = vec2(chroma.x * co - chroma.y * s, chroma.x * s + chroma.y * co);
  return clamp(
    vec3(y) +
      rot.x * vec3(0.9563, -0.2721, -1.1070) +
      rot.y * vec3(0.6210, -0.6474, 1.7046),
    0.0,
    1.0
  );
}

/* The key light the chrome pass reads. With the pointer home it is the calm
   bead's own key; leaning it moves the specular bands, not the composition. */
vec3 keyDir() {
  return normalize(vec3(-0.45 + uTilt.x * 0.6, -0.52 + uTilt.y * 0.6, 0.72));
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

/* The screen prints balls, not cells.
 *
 * A cell's tone is the *area* of the dot it carries, so the plate reads as a
 * halftone of round marks at any device pixel ratio: the radius is measured in
 * cell units, which makes it resolution-independent by construction, and the
 * edge is analytic rather than a texture, so it stays round when the canvas
 * scales instead of turning into a staircase.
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
  /* The edge width is the cell-space footprint of one device pixel, not
     fwidth(d): d is singular at the dot's centre, so fwidth(d) blows up there
     and smoothstep erases the middle of every bead, printing a hollow ring
     that reads as a cross/plus grid instead of a halftone dot. */
  float w = max(fwidth(local.x), 0.0001) * 0.9;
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
  /* With the chrome pass on, the key leans with the pointer: the light the
     bands read travels with the hand, and only inside frames the brush is
     already paying for. */
  float key = clamp(dot(normal, uChrome > 0.5 ? keyDir() : normalize(vec3(-0.45, -0.52, 0.72))), 0.0, 1.0);
  float shade = pow(0.5 + 0.5 * key, 1.3);
  vec3 body = mix(uPaper * BALL_DEEP, uPaper, shade);
  float glint = pow(clamp(dot(normal, normalize(vec3(-0.34, -0.42, 0.84))), 0.0, 1.0), 5.0);
  tint = clamp(mix(body, uRimColor, glint * BALL_GLINT), 0.0, 1.0);
  if (uChrome > 0.5) {
    /* The film phase is the bead's own curvature, read the way polished
       chrome bands: the beads' tone carries a teal-cyan film on the faces
       turned from the key and deepens toward indigo on the faces turned to
       it, and the glint carries the coldest, brightest swing. The angle is
       clamped on the cold side before the route hue can leave its own band
       (the portrait-hue law: the plate may not read violet) and runs wide on
       the ice side; gated on the bead's luminance, so the dark body of the
       head stays chrome-dark and only lit faces carry the film. */
    float phase = dot(normal, keyDir());
    float film = clamp((phase - 0.4) * 0.5 + glint * 0.6, -0.2, 0.85);
    float gate = smoothstep(0.05, 0.65, dot(tint, vec3(0.2126, 0.7152, 0.0722)));
    tint = hueSwing(tint, film * gate);
  }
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

  /* The plate's edge grammar: wherever the plate meets a viewport edge or a
     section boundary the screen dissolves over a band proportional to the
     cell pitch (8-16 CSS px), so the dots fade into the page instead of
     ending on a straight line. uEdge is the visible clip rect in plate-local
     CSS px; uFadeBand is the band width in CSS px. */
  vec2 css = vec2(vUv.x, 1.0 - vUv.y) * uSize;
  float edgeDist = min(min(css.x - uEdge.x, uEdge.z - css.x), min(css.y - uEdge.y, uEdge.w - css.y));
  float edgeFade = smoothstep(0.0, max(uFadeBand, 0.001), edgeDist);

  vec2 photoUv = imageUv(vUv);
  vec2 photoTex = imageSampleUv(vUv);

  vec2 point = vec2(cellUv.x, 1.0 - cellUv.y) * uSize;
  float mask = max(clamp(texture(tMask, cellUv).r * uHold, 0.0, 1.0), shockwave(point)) * edgeFade;
  float shown = mix(mask, 1.0 - mask, uReverse);
  float order = bayer(cell.yx);
  float low = order * (1.0 - uRim);

  vec2 aspect = vec2(uResolution.x / uResolution.y, 1.0);
  float spread = length((cellUv - 0.5) * aspect) / length(aspect * 0.5);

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
  float pick = step(low + uRim, shown);
  if (uChrome > 0.5) {
    /* The drawing under the brush is graded like the reference's chrome body:
       one diagonal film band over the face, tone lifting the phase, so the
       drawing's highlight ridges carry the warm end of the swing while its
       shadow masses stay chrome-dark. The dissolve lip — the cells the trail
       is eating into or leaving — swings warm with it, the scattered amber
       edge dots the reference dissolves through. */
    float band = photoUv.x * 0.45 + (1.0 - photoUv.y) * 0.45;
    float film = clamp((clamp(lum, 0.0, 1.0) - 0.5) * 0.9 + (0.45 - band) * 0.5, -0.2, 0.85);
    photoColor = hueSwing(photoColor, film * 0.6);
    /* The dissolve lip swings the far side of the wheel into rose — the
       scattered warm edge dots the reference dissolves through. It lives
       only under the travelling brush, never in the settled plate. */
    float lip = smoothstep(0.1, 0.0, abs(shown - (low + uRim))) * pick;
    photoColor = hueSwing(photoColor, lip * -1.2);
  }
  layer = mix(layer, photoLayer, pick);
  /* The intro wave opens from the centre as a soft ramp, not a bayer-cut
     circle, so the plate arrives out of the ground instead of wiping onto it. */
  float opened = clamp((uIntro * 1.12 - spread) / 0.18, 0.0, 1.0);
  layer = mix(baseLayer, layer, opened * opened * (3.0 - 2.0 * opened));
  layer *= edgeFade;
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
 * @property {number} [pixelSize]
 * @property {string} [inkColor]
 * @property {string} [paperColor]
 * @property {number} [contrast]
 * @property {number} [brightness]
 * @property {number} [revealRadius]
 * @property {number} [softness]
 * @property {number} [linger]
 * @property {string} [rimColor]
 * @property {number} [rim]
 * @property {boolean} [chrome] the iridescent grade (experiment)
 * @property {boolean} [reverse]
 * @property {boolean} [wander]
 * @property {boolean} [clickBurst]
 * @property {'alpha'|'luminance'} [tone]
 * @property {string|null} [revealSrc]
 * @property {[number, number, number, number]} [edge] visible clip rect in plate-local CSS px
 * @property {number} [fadeBand] edge fade band in CSS px
 * @property {string} [className]
 * @property {import('react').CSSProperties} [style]
 */

/** @param {DitherVeilProps} props */
const DitherVeil = ({
  src,
  fit = 'cover',
  pixelSize = 2,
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
  edge = null,
  fadeBand = 12,
  chrome = false,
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
    pixelSize,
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
    edge,
    fadeBand,
    chrome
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
         3x and never drops below 2x: a 3px phone cell always has 6 device
         pixels (and a 5px desktop cell 10), even on a 1x display, so the
         analytic dot stays round and full-weight. The canvas stays transparent
         so the dark theme's fold reads through the ball screen at its backdrop
         alpha. */
      dpr: Math.min(Math.max(window.devicePixelRatio || 1, 2), 3),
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

    const imageTexture = new Texture(gl, {
      minFilter: gl.LINEAR_MIPMAP_LINEAR,
      magFilter: gl.LINEAR
    });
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
      tTone: { value: toneTexture },
      tReveal: { value: revealTexture },
      uResolution: { value: [1, 1] },
      uCover: { value: [1, 1] },
      uOffset: { value: [0, 0] },
      uLod: { value: 0 },
      uCell: { value: 3 },
      uInk: { value: [0, 0, 0] },
      uPaper: { value: [1, 1, 1] },
      uRimColor: { value: [1, 1, 1] },
      uRim: { value: 0 },
      uContrast: { value: 1 },
      uBrightness: { value: 0 },
      uReverse: { value: 0 },
      uIntro: { value: 0 },
      uHold: { value: HOLD },
      uSize: { value: [1, 1] },
      uBursts: { value: Array.from({ length: MAX_BURSTS * 4 }, () => 0) },
      uBurstWidth: { value: 60 },
      uCutout: { value: 0 },
      uToneMap: { value: 0 },
      uReveal: { value: 0 },
      uEdge: { value: [0, 0, 1, 1] },
      uFadeBand: { value: 12 },
      uChrome: { value: 0 },
      uTilt: { value: [0, 0] }
    };
    const program = (fragment, uniforms) =>
      new Program(gl, { vertex, fragment, uniforms, depthTest: false, depthWrite: false });
    const maskMesh = new Mesh(gl, { geometry, program: program(maskFragment, maskUniforms) });
    const viewMesh = new Mesh(gl, { geometry, program: program(viewFragment, viewUniforms) });

    let image = null;
    let toneMap = null;
    let revealReady = false;
    let cutout = false;
    let introStart = 0;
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
    const tilt = { x: 0, y: 0 };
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

      /* The chrome pass leans the key with the pointer. The lean eases with
         the brush's own exponential and shares its gate: it moves only inside
         frames the brush already runs, snaps home on the last decay frame,
         and when the plate settles it is frozen, not looping. */
      const tiltTargetX = pointer.inside ? (pointer.x / width - 0.5) * 1.6 : 0;
      const tiltTargetY = pointer.inside ? (pointer.y / height - 0.5) * -1.6 : 0;
      const tiltFollow = 1 - Math.exp(-dt / 0.12);
      tilt.x += (tiltTargetX - tilt.x) * tiltFollow;
      tilt.y += (tiltTargetY - tilt.y) * tiltFollow;
      if (Math.abs(tilt.x - tiltTargetX) < 0.002) tilt.x = tiltTargetX;
      if (Math.abs(tilt.y - tiltTargetY) < 0.002) tilt.y = tiltTargetY;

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

      /* The pitch is a property of the plate (DitherPortrait sets 5 CSS px on
         the desktop plate and steps down to 3 on a narrow one), and the cell
         is measured in device pixels so the analytic dot always has enough
         samples to stay round. */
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
      const texelsPerPixel = image
        ? (viewUniforms.uCover.value[0] * image.naturalWidth) / canvas.width
        : 1;
      viewUniforms.tMask.value = masks[0].texture;
      viewUniforms.uCell.value = cell;
      viewUniforms.uLod.value = Math.log2(Math.max(cell * texelsPerPixel, 1));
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
      viewUniforms.uEdge.value = s.edge || [0, 0, width, height];
      viewUniforms.uFadeBand.value = Math.max(1, s.fadeBand);
      viewUniforms.uChrome.value = s.chrome ? 1 : 0;
      viewUniforms.uTilt.value = [tilt.x, tilt.y];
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
      if (toneRef.current === 'alpha') {
        toneMap = buildTone(img);
        if (toneMap) {
          toneTexture.image = toneMap;
          toneTexture.width = toneMap.width;
          toneTexture.height = toneMap.height;
          toneTexture.needsUpdate = true;
        }
      }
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
