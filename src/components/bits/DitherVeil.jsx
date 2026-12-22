'use client';

import { useEffect, useRef } from 'react';

import './DitherVeil.css';

/**
 * DitherVeil — forked from the ogl build that was here before this wave.
 *
 * What the fork keeps: the props every caller already passes, the CSS contract,
 * the static poster underneath (the server HTML is never an empty box), the rim
 * band that resolves the image colour *through* the dither, the intro stamp and
 * the click burst.
 *
 * What the fork replaces: the WebGL2 renderer. Measured against the source it
 * had to show, the shader pipeline (ogl + two fragment programs + a float render
 * target) bought the hero nothing that canvas2d cannot do — and canvas2d costs a
 * tenth of the bytes. The engine is the one PROT-17 proved in mock-a-veil.html:
 * a Floyd–Steinberg plate at CSS-pixel cell size, a reveal mask painted with a
 * soft radius, and an 8×8 ordered screen deciding where the rim happens.
 *
 * Requirements this file owns:
 * - the canvas is authored in CSS-pixel cells, so the backing store never scales
 *   with devicePixelRatio — it is bounded by the CSS area at any DPR (≤ 2 is the
 *   cap everyone else works to; this is tighter and does not lose the dither);
 * - the rAF loop stops when the trail has decayed, when the plate is off screen
 *   and when the tab is hidden: zero frames in an idle second;
 * - on a coarse pointer or under reduced motion it prints one still plate and
 *   never installs a listener — the reveal is a pointer-fine affordance;
 * - the poster <img> is server-rendered and stays underneath, so a canvas that
 *   never loads still shows the portrait.
 */

const BAYER = (() => {
  const table = new Float32Array(64);
  for (let y = 0; y < 8; y += 1) {
    for (let x = 0; x < 8; x += 1) {
      let value = 0;
      for (let bit = 0; bit < 3; bit += 1) {
        value |= (((x >> bit) & 1) ^ ((y >> bit) & 1)) << (2 * bit);
      }
      table[y * 8 + x] = (value + 0.5) / 64;
    }
  }
  return table;
})();

const FLOOR = 0.004;
const RIM_GATE = 0.32;

const hexToRgb = (hex, fallback) => {
  let value = String(hex || '').trim().replace('#', '');
  if (value.length === 3) value = value.replace(/./g, (c) => c + c);
  const parsed = parseInt(value.slice(0, 6), 16);
  if (!Number.isFinite(parsed)) return fallback;
  return [(parsed >> 16) & 255, (parsed >> 8) & 255, parsed & 255];
};

const pack = (r, g, b) => (255 << 24) | (b << 16) | (g << 8) | r;

const diffuse = (lum, w, h) => {
  const bits = new Uint8Array(w * h);
  const buffer = Float32Array.from(lum);
  for (let y = 0; y < h; y += 1) {
    const dir = y & 1 ? -1 : 1;
    for (let step = 0; step < w; step += 1) {
      const x = dir > 0 ? step : w - 1 - step;
      const index = y * w + x;
      const old = buffer[index];
      const next = old > 0.5 ? 1 : 0;
      bits[index] = next;
      const error = (old - next) * 0.9375;
      const ahead = x + dir;
      const below = y + 1;
      if (ahead >= 0 && ahead < w) buffer[y * w + ahead] += error * (7 / 16);
      if (below < h) {
        if (ahead >= 0 && ahead < w) buffer[below * w + ahead] += error * (3 / 16);
        buffer[below * w + x] += error * (5 / 16);
        const behind = x - dir;
        if (behind >= 0 && behind < w) buffer[below * w + behind] += error * (1 / 16);
      }
    }
  }
  return bits;
};

const DitherVeil = ({
  src,
  poster,
  posterSrcSet,
  posterSources = null,
  posterPriority = false,
  alt = '',
  pixelSize = 2,
  contrast = 1.15,
  brightness = 0,
  revealRadius = 200,
  softness = 0.6,
  blur = 0,
  gamma = 1,
  linger = 1.1,
  rim = 0.035,
  clickBurst = true,
  className = '',
  style = undefined,
}) => {
  const containerRef = useRef(null);
  const settingsRef = useRef(null);

  settingsRef.current = {
    pixelSize,
    contrast,
    brightness,
    revealRadius,
    softness,
    linger,
    rim,
    blur,
    gamma,
    clickBurst,
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
    let motionless = reduce.matches || !fine.matches;

    // The plate is drawn from the live tokens, so it inverts with the theme —
    // and the theme can change under a mounted hero, so the colours are re-read
    // and the plate rebuilt rather than baked in at mount.
    let ink = [7, 7, 10];
    let paper = [138, 124, 216];
    let rimInk = [75, 163, 195];
    let cInk = pack(...ink);
    let cPaper = pack(...paper);
    let cRim = pack(...rimInk);

    const readTokens = () => {
      const tokens = getComputedStyle(container);
      const read = (name) => tokens.getPropertyValue(name).trim();
      ink = hexToRgb(read('--bg-canvas'), ink);
      paper = hexToRgb(read('--color-signal'), paper);
      rimInk = hexToRgb(read('--accent-data'), rimInk);
      cInk = pack(ink[0], ink[1], ink[2]);
      cPaper = pack(paper[0], paper[1], paper[2]);
      cRim = pack(rimInk[0], rimInk[1], rimInk[2]);
    };
    readTokens();

    const canvas = document.createElement('canvas');
    canvas.className = 'dither-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d', { alpha: false });
    // No 2d context (a locked-down browser, a GPU blocklist): the poster plate
    // underneath is the hero, and nothing above it is allowed to throw.
    if (!ctx) return undefined;

    let bw = 2;
    let bh = 2;
    let bits = null;
    let photo = null;
    let mask = new Float32Array(4);
    let frame = null;
    let box = [0, 0, 1, 1];
    let ready = false;
    let raf = 0;
    let last = 0;
    let intro = 1;
    let introStart = 0;
    let target = null;
    let moved = false;
    let dirty = null;
    let visible = true;
    let image = null;
    let cellCss = 2;
    let placed = false;
    const brush = { x: 0, y: 0 };

    const radius = () => {
      const rect = container.getBoundingClientRect();
      const want = settingsRef.current.revealRadius;
      return Math.max(120, Math.min(want, Math.min(rect.width, rect.height) * 0.29));
    };

    const markDirty = (x0, y0, x1, y1) => {
      const cx0 = Math.max(0, Math.floor(x0));
      const cy0 = Math.max(0, Math.floor(y0));
      const cx1 = Math.min(bw, Math.ceil(x1));
      const cy1 = Math.min(bh, Math.ceil(y1));
      if (cx1 <= cx0 || cy1 <= cy0) return;
      if (!dirty) {
        dirty = { x0: cx0, y0: cy0, x1: cx1, y1: cy1 };
        return;
      }
      dirty.x0 = Math.min(dirty.x0, cx0);
      dirty.y0 = Math.min(dirty.y0, cy0);
      dirty.x1 = Math.max(dirty.x1, cx1);
      dirty.y1 = Math.max(dirty.y1, cy1);
    };

    const stamp = (cx, cy, reach, strength) => {
      const r = reach / cellCss;
      const cellX = cx / cellCss;
      const cellY = cy / cellCss;
      const band = Math.max(r * 0.62, 1);
      const x0 = Math.max(0, Math.floor(cellX - r));
      const x1 = Math.min(bw - 1, Math.ceil(cellX + r));
      const y0 = Math.max(0, Math.floor(cellY - r));
      const y1 = Math.min(bh - 1, Math.ceil(cellY + r));
      for (let y = y0; y <= y1; y += 1) {
        const dy = y - cellY;
        for (let x = x0; x <= x1; x += 1) {
          const dx = x - cellX;
          const distance = Math.sqrt(dx * dx + dy * dy);
          if (distance > r) continue;
          const value = Math.min(1, (r - distance) / band) * strength;
          const index = y * bw + x;
          if (value > mask[index]) mask[index] = value;
        }
      }
      markDirty(x0, y0, x1 + 1, y1 + 1);
    };

    const drawRect = (rect) => {
      if (!bits || !frame) return;
      const out = new Uint32Array(frame.data.buffer);
      const rimAmount = Math.min(Math.max(settingsRef.current.rim, 0), 0.95);
      for (let y = rect.y0; y < rect.y1; y += 1) {
        const row = y * bw;
        for (let x = rect.x0; x < rect.x1; x += 1) {
          const index = row + x;
          const level = mask[index];
          const order = BAYER[(y & 7) * 8 + (x & 7)];
          const low = order * (1 - rimAmount);
          let colour = bits[index] ? cPaper : cInk;
          // The rim is the edge of the opening, not a contour of the whole
          // trail: gating it to the bright part keeps the decaying stamp from
          // drawing concentric rings across the plate.
          if (rimAmount > 0 && level >= low && level > RIM_GATE) colour = cRim;
          if (level >= low + rimAmount) colour = photo[index];
          out[index] = colour;
        }
      }
      ctx.putImageData(frame, 0, 0, rect.x0, rect.y0, rect.x1 - rect.x0, rect.y1 - rect.y0);
    };

    const fullRect = () => ({ x0: 0, y0: 0, x1: bw, y1: bh });

    const layout = () => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height || !image) return;
      const settings = settingsRef.current;
      const narrow = rect.width < 760;
      cellCss = Math.max(1, narrow ? settings.pixelSize + 1 : settings.pixelSize);
      bw = Math.max(2, Math.round(rect.width / cellCss));
      bh = Math.max(2, Math.round(rect.height / cellCss));
      canvas.width = bw;
      canvas.height = bh;
      mask = new Float32Array(bw * bh);
      frame = ctx.createImageData(bw, bh);

      const iw = image.naturalWidth || 1;
      const ih = image.naturalHeight || 1;
      const fill = narrow ? 0.66 : 1;
      const scale = (bh * fill) / ih;
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = narrow ? (bw - dw) / 2 : bw - dw * 0.94;
      const dy = narrow ? 26 : 6;
      box = [dx, dy, dw, dh];

      const plate = document.createElement('canvas');
      plate.width = bw;
      plate.height = bh;
      // Not filled with ink first: the plate is read back with its alpha intact,
      // because the figure's coverage is what decides where the screen happens
      // at all. The ground is painted by the dither, not by a background fill.
      const plateCtx = plate.getContext('2d', { willReadFrequently: true });
      // A source that is itself a dot screen beats against this one: drawn once
      // straight into the plate, its lattice aliases into worms and the face
      // flattens to one tone. Averaging it down to a third of the target size
      // first (one source dot per pixel, more with `blur`) recovers the tone
      // field underneath the dots; a smooth source needs none of it.
      const reduction = 3;
      const mini = document.createElement('canvas');
      mini.width = Math.max(2, Math.round(dw / reduction));
      mini.height = Math.max(2, Math.round(dh / reduction));
      const miniCtx = mini.getContext('2d', { willReadFrequently: true });
      if (settings.blur > 0) miniCtx.filter = `blur(${settings.blur}px)`;
      miniCtx.drawImage(image, 0, 0, mini.width, mini.height);
      plateCtx.drawImage(mini, dx, dy, dw, dh);
      const data = plateCtx.getImageData(0, 0, bw, bh).data;

      const lum = new Float32Array(bw * bh);
      photo = new Uint32Array(bw * bh);
      for (let i = 0, p = 0; i < lum.length; i += 1, p += 4) {
        const r0 = data[p];
        const g0 = data[p + 1];
        const b0 = data[p + 2];
        // The portrait's own coverage is the screen: nothing outside the
        // silhouette is screened at all, so the plate reads as ink with the
        // figure dotted into it in either theme. Without this the paper theme's
        // light ground would map to "paper" and the whole plate would invert.
        const coverage = data[p + 3] / 255;
        const l = (0.2126 * r0 + 0.7152 * g0 + 0.0722 * b0) / 255;
        const graded = Math.min(
          1,
          Math.max(0, (l - 0.5) * settings.contrast + 0.5 + settings.brightness)
        );
        const toned = settings.gamma === 1 ? graded : Math.pow(graded, settings.gamma);
        lum[i] = coverage * toned;
        photo[i] = pack(
          Math.round(ink[0] + (r0 - ink[0]) * coverage),
          Math.round(ink[1] + (g0 - ink[1]) * coverage),
          Math.round(ink[2] + (b0 - ink[2]) * coverage)
        );
      }
      bits = diffuse(lum, bw, bh);
      ready = true;
      dirty = fullRect();
      drawRect(fullRect());
      if (!canvas.parentNode) container.appendChild(canvas);
      canvas.setAttribute('data-ready', '');
    };

    const stillPlate = () => {
      if (!ready) return;
      mask.fill(0);
      const [bx, by, bwid, bhei] = box;
      stamp(
        (bx + bwid * 0.52) * cellCss,
        (by + bhei * 0.26) * cellCss,
        210,
        1
      );
      drawRect(fullRect());
      dirty = null;
    };

    const frameLoop = (now) => {
      raf = 0;
      if (!ready || motionless || !visible) return;
      const settings = settingsRef.current;
      const dt = last ? Math.min(64, now - last) : 16;
      last = now;

      if (target && moved) {
        const ease = 1 - Math.exp(-dt / 34);
        brush.x += (target[0] - brush.x) * ease;
        brush.y += (target[1] - brush.y) * ease;
        stamp(brush.x, brush.y, radius(), 1);
      }

      if (intro < 1) {
        intro = Math.min(1, (now - introStart) / 1150);
        const eased = 1 - Math.pow(1 - intro, 3);
        stamp(
          (box[0] + box[2] * 0.52) * cellCss,
          (box[1] + box[3] * 0.26) * cellCss,
          40 + eased * 300,
          0.9 - eased * 0.35
        );
      }

      let peak = 0;
      if (dirty) {
        const decay = Math.pow(0.9, dt / 16.667);
        for (let y = dirty.y0; y < dirty.y1; y += 1) {
          const row = y * bw;
          for (let x = dirty.x0; x < dirty.x1; x += 1) {
            const index = row + x;
            let value = mask[index] * decay;
            if (value < FLOOR) value = 0;
            else if (value > peak) peak = value;
            mask[index] = value;
          }
        }
        drawRect(dirty);
      }

      const settling = peak > 0 || intro < 1 || (target && moved);
      moved = false;
      if (settling) {
        raf = requestAnimationFrame(frameLoop);
      } else {
        dirty = null;
        last = 0;
      }
    };

    const wake = () => {
      if (raf || !ready || motionless || !visible || document.hidden) return;
      last = 0;
      raf = requestAnimationFrame(frameLoop);
    };

    const locate = (event) => {
      const rect = container.getBoundingClientRect();
      return [event.clientX - rect.left, event.clientY - rect.top];
    };

    const within = (event) => {
      const rect = container.getBoundingClientRect();
      return (
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom
      );
    };

    const onMove = (event) => {
      if (!within(event)) {
        target = null;
        return;
      }
      target = locate(event);
      if (!placed) {
        brush.x = target[0];
        brush.y = target[1];
        placed = true;
      }
      moved = true;
      wake();
    };

    const onDown = (event) => {
      if (!settingsRef.current.clickBurst || !within(event)) return;
      const point = locate(event);
      brush.x = point[0];
      brush.y = point[1];
      stamp(point[0], point[1], radius() * 1.5, 1);
      moved = true;
      wake();
    };

    const onLeave = () => {
      target = null;
      moved = false;
    };

    // The poster is already in the document with the ladder candidate this
    // viewport needs, so the plate is built from that element: one request, one
    // decode, and the plate and the poster can never disagree. `src` remains the
    // fallback for a caller that renders no poster.
    let spawned = null;
    const adopt = (source) => {
      if (!source || !source.naturalWidth) return;
      image = source;
      layout();
      if (motionless) {
        stillPlate();
        return;
      }
      introStart = performance.now();
      intro = 0;
      wake();
    };
    const posterEl = container.querySelector('img.dither-poster');
    if (posterEl) {
      if (posterEl.complete) adopt(posterEl);
      else posterEl.addEventListener('load', () => adopt(posterEl), { once: true });
    } else {
      spawned = new Image();
      spawned.decoding = 'async';
      spawned.onload = () => adopt(spawned);
      spawned.src = src;
    }

    let resizeTimer = 0;
    const resizeObserver = new ResizeObserver(() => {
      clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        if (!image) return;
        layout();
        if (motionless) stillPlate();
        wake();
      }, 160);
    });
    resizeObserver.observe(container);

    const intersection = new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      if (visible) wake();
      else {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    });
    intersection.observe(container);

    const themeObserver = new MutationObserver(() => {
      readTokens();
      if (!image) return;
      layout();
      if (motionless) stillPlate();
      wake();
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else {
        wake();
      }
    };

    const listeners = () => {
      window.addEventListener('pointermove', onMove, { passive: true });
      window.addEventListener('pointerdown', onDown, { passive: true });
      window.addEventListener('pointercancel', onLeave, { passive: true });
      document.addEventListener('pointerleave', onLeave);
      document.addEventListener('visibilitychange', onVisibility);
    };

    const listenersOff = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointercancel', onLeave);
      document.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('visibilitychange', onVisibility);
    };

    const syncMotion = () => {
      motionless = reduce.matches || !fine.matches;
      cancelAnimationFrame(raf);
      raf = 0;
      if (motionless) {
        listenersOff();
        stillPlate();
      } else {
        listeners();
        intro = 1;
        if (ready) drawRect(fullRect());
        wake();
      }
    };

    if (!motionless) listeners();
    reduce.addEventListener('change', syncMotion);
    fine.addEventListener('change', syncMotion);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(resizeTimer);
      resizeObserver.disconnect();
      intersection.disconnect();
      themeObserver.disconnect();
      listenersOff();
      reduce.removeEventListener('change', syncMotion);
      fine.removeEventListener('change', syncMotion);
      if (spawned) spawned.onload = null;
      if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    };
  }, [src]);

  return (
    <div
      ref={containerRef}
      className={["dither-veil", className].filter(Boolean).join(" ")}
      style={style}
    >
      {poster ? (
        <picture>
          {(posterSources ?? []).map((source) => (
            <source key={source.type} type={source.type} srcSet={source.srcSet} sizes={source.sizes ?? '100vw'} />
          ))}
          <img
            className="dither-poster"
            src={poster}
            srcSet={posterSrcSet}
            sizes="100vw"
            alt={alt}
            decoding="async"
            fetchPriority={posterPriority ? 'high' : undefined}
          />
        </picture>
      ) : null}
    </div>
  );
};

export default DitherVeil;
