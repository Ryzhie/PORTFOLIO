'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import type { ComponentType, CSSProperties } from 'react';

import './DitherVeil.css';

/* DitherVeil is the ogl field behind the plate. It is nothing a visitor reads
   at first paint — the still portrait is the server's <img> and the LCP
   element — so its chunk is fetched after the first paint instead of with
   it: the same mount the WebGL2 probe already gated, one chunk later. */
const DitherVeil = dynamic(() => import('./DitherVeil'), {
  ssr: false,
  loading: () => null,
}) as ComponentType<DitherVeilProps>;

/* DitherPortrait — the hero plate, and the only place the site decides what a
   visitor is allowed to run.
 *
 * The still portrait is the server's HTML and stays: it is what a reduced-motion
 * visitor, a browser without WebGL2, and a page whose JavaScript never arrives
 * all see. The field is mounted on top of it only when it can be, and it is
 * opaque, so the still is never visible behind a running canvas.
 *
 * The plate is ONE portrait in both themes: the same bright blue on whatever
 * ground the page is (Rishi's ruling, 2026-12-24). The colours are the plate's
 * own, not the theme's: the paper theme used to hand the field its deepened
 * hue and dark rim, which inverted the portrait and read as a different, muddy
 * face in light mode. The still and the field share this one palette.
 */

type PortraitSource = { type?: string; media?: string; srcSet: string; sizes?: string };

type DitherPortraitProps = {
  src: string;
  poster: string;
  posterSrcSet?: string;
  posterSources?: PortraitSource[];
  posterPaper?: string;
  posterPaperSources?: PortraitSource[];
  posterPriority?: boolean;
  alt: string;
  revealSrc?: string;
  tone?: 'alpha' | 'luminance';
  fit?: 'contain' | 'cover';
  pattern?: 'floyd' | 'atkinson' | 'bayer' | 'noise' | 'lines';
  pixelSize?: number;
  levels?: number;
  palette?: 'duotone' | 'rgb';
  contrast?: number;
  brightness?: number;
  revealRadius?: number;
  revealRadiusCoarse?: number;
  softness?: number;
  linger?: number;
  rim?: number;
  clickBurst?: boolean;
  ball?: boolean;
  chrome?: boolean;
  className?: string;
};

type Inks = { ink: string; paper: string; rim: string };

/* The plate is ONE portrait in both themes: `paper` is the page-hue cobalt the
   balls and the ASCII glyphs are printed in, `rim` the light glint on each
   bead, and `ink` the dark end of the revealed drawing's duotone (Rishi's
   ruling, 2026-12-24). Read through a hidden probe wearing data-theme="dark" so
   the palette still lives in globals.css and the paper theme's deepened tokens
   cannot invert the plate. scripts/portrait-balls.py carries the same three
   values for the stills. */
const readPlateInks = (): Inks => {
  const probe = document.createElement('span');
  probe.setAttribute('data-theme', 'dark');
  probe.setAttribute('aria-hidden', 'true');
  probe.style.display = 'none';
  document.body.appendChild(probe);
  const tokens = getComputedStyle(probe);
  const value = (name: string) => tokens.getPropertyValue(name).trim();
  const inks = {
    ink: value('--bg-canvas'),
    paper: value('--hue-home'),
    rim: value('--text-ink'),
  };
  probe.remove();
  return inks;
};

/* The props DitherPortrait passes into the veil. DitherVeil.jsx carries its
   own JSDoc; this is the same shape, typed for the dynamic wrapper. */
type DitherVeilProps = {
  src: string;
  revealSrc?: string;
  fit?: 'contain' | 'cover';
  pixelSize?: number;
  inkColor?: string;
  paperColor?: string;
  rimColor?: string;
  contrast?: number;
  brightness?: number;
  revealRadius?: number;
  softness?: number;
  linger?: number;
  rim?: number;
  clickBurst?: boolean;
  tone?: 'alpha' | 'luminance';
  edge?: [number, number, number, number];
  fadeBand?: number;
  chrome?: boolean;
  className?: string;
};

/* The visible clip rect of the plate in plate-local CSS px, plus the insets
   the poster's CSS mask reads. The plate can hang past the viewport (the
   phone's right edge, the mid-width plate's right hang), so the edge fade is
   measured against what the viewport and the section actually show, not the
   plate's own box. */
type Clip = { x0: number; y0: number; x1: number; y1: number; w: number; h: number };

export default function DitherPortrait({
  src,
  poster,
  posterSrcSet,
  posterSources,
  posterPaper,
  posterPaperSources,
  posterPriority = false,
  alt,
  revealSrc,
  tone = 'luminance',
  fit = 'cover',
  pixelSize = 2,
  contrast = 1,
  brightness = 0,
  revealRadius = 64,
  revealRadiusCoarse = 48,
  softness = 0.3,
  linger = 0.8,
  rim = 0,
  clickBurst = true,
  ball = false,
  chrome = false,
  className = '',
}: DitherPortraitProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [inks, setInks] = useState<Inks | null>(null);
  const [paper, setPaper] = useState(false);
  const [field, setField] = useState(false);
  const [coarse, setCoarse] = useState(false);
  const [pitch, setPitch] = useState(pixelSize);
  const [clip, setClip] = useState<Clip | null>(null);

  /* The ball pitch is a property of the plate: `pixelSize` is the desktop
     cell in CSS px, and a narrow plate steps down one so the phone's face keeps
     enough cells to hold its features. scripts/portrait-balls.py renders the
     still at the same CSS pitch, so the live screen and the poster stay in
     step in both. */
  useEffect(() => {
    if (!ball) {
      setPitch(pixelSize);
      return undefined;
    }
    const host = hostRef.current;
    if (!host) return undefined;
    const read = () => {
      const width = host.clientWidth || 1;
      setPitch(width > 800 ? pixelSize : Math.max(3, Math.round(pixelSize * 0.6)));
    };
    read();
    const observer = new ResizeObserver(read);
    observer.observe(host);
    return () => observer.disconnect();
  }, [ball, pixelSize]);

  /* The edge fade is measured against the visible clip: the viewport and any
     overflow-hidden ancestor (the hero section). The plate hangs past the
     viewport on a phone and at mid widths, so its own box is not the edge the
     eye sees. The band is proportional to the cell pitch (8-16 CSS px), the
     same band the shader uses, and the poster's CSS mask reads the same
     insets so the still and the live screen dissolve identically. */
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    const read = () => {
      const rect = host.getBoundingClientRect();
      let left = 0;
      let top = 0;
      let right = window.innerWidth;
      let bottom = window.innerHeight;
      let el = host.parentElement;
      while (el) {
        const cs = getComputedStyle(el);
        const ox = cs.overflowX !== 'visible';
        const oy = cs.overflowY !== 'visible';
        if (ox || oy) {
          const r = el.getBoundingClientRect();
          if (ox) {
            left = Math.max(left, r.left);
            right = Math.min(right, r.right);
          }
          if (oy) {
            top = Math.max(top, r.top);
            bottom = Math.min(bottom, r.bottom);
          }
        }
        el = el.parentElement;
      }
      const x0 = Math.max(0, left - rect.left);
      const y0 = Math.max(0, top - rect.top);
      const x1 = Math.min(rect.width, Math.max(x0, right - rect.left));
      const y1 = Math.min(rect.height, Math.max(y0, bottom - rect.top));
      const next = { x0, y0, x1, y1, w: rect.width, h: rect.height };
      setClip((prev) =>
        prev &&
        Math.abs(prev.x0 - next.x0) < 0.5 &&
        Math.abs(prev.y0 - next.y0) < 0.5 &&
        Math.abs(prev.x1 - next.x1) < 0.5 &&
        Math.abs(prev.y1 - next.y1) < 0.5 &&
        Math.abs(prev.w - next.w) < 0.5 &&
        Math.abs(prev.h - next.h) < 0.5
          ? prev
          : next
      );
    };
    read();
    const observer = new ResizeObserver(read);
    observer.observe(host);
    if (host.parentElement) observer.observe(host.parentElement);
    window.addEventListener('resize', read);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', read);
    };
  }, []);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const webgl2 = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2');
        if (!gl) return false;
        /* A software rasteriser (SwiftShader, llvmpipe) cannot run the field at
           a useful frame rate; the blue-ball poster is the same screen, so it
           carries the plate there and the page stays responsive. */
        const info = gl.getExtension('WEBGL_debug_renderer_info');
        const renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return !/swiftshader|llvmpipe|software/i.test(renderer);
      } catch {
        return false;
      }
    })();
    const sync = () => setField(webgl2 && !reduce.matches);
    sync();
    reduce.addEventListener('change', sync);
    return () => reduce.removeEventListener('change', sync);
  }, []);

  /* A finger is not a cursor: the plate is 360px wide on a phone and 928 on a
     desktop, so one radius cannot be the same brush in both. The coarse value is
     chosen as a share of the plate, not as a preference. */
  useEffect(() => {
    const query = window.matchMedia('(pointer: coarse)');
    const sync = () => setCoarse(query.matches);
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const read = () => {
      setInks(readPlateInks());
      setPaper(document.documentElement.getAttribute('data-theme') === 'paper');
    };
    read();
    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    return () => observer.disconnect();
  }, []);

  const usePaper = paper && Boolean(posterPaper);
  const stillSources = usePaper ? posterPaperSources ?? [] : posterSources ?? [];
  const fadeBand = Math.min(16, Math.max(8, pitch * 3));
  const hostStyle = clip
    ? ({
        '--dither-clip-x0': `${clip.x0}px`,
        '--dither-clip-x1': `${Math.max(0, clip.w - clip.x1)}px`,
        '--dither-clip-y0': `${clip.y0}px`,
        '--dither-clip-y1': `${Math.max(0, clip.h - clip.y1)}px`,
        '--dither-fade-band': `${fadeBand}px`,
      } as CSSProperties)
    : undefined;

  return (
    <div
      ref={hostRef}
      className={`dither-portrait ${className}`.trim()}
      style={hostStyle}
      data-static={field ? undefined : ''}
      data-live={field ? '' : undefined}
    >
      <picture>
        {stillSources.map((source) => (
          <source
            key={source.media ?? source.type}
            type={source.type}
            media={source.media}
            srcSet={source.srcSet}
            sizes={source.sizes ?? '100vw'}
          />
        ))}
        <img
          className="dither-poster"
          src={usePaper ? posterPaper : poster}
          srcSet={usePaper ? undefined : posterSrcSet}
          sizes="100vw"
          alt={alt}
          decoding="async"
          /* The dither reads this same plate back through a client-side Image with
             crossOrigin set, and Chrome keeps a separate cache entry per request
             mode: without the attribute here the 413 KB plate is fetched twice. */
          crossOrigin="anonymous"
          fetchPriority={posterPriority ? 'high' : undefined}
        />
      </picture>
      {field && inks ? (
        <DitherVeil
          src={src}
          revealSrc={revealSrc}
          fit={fit}
          pixelSize={pitch}
          inkColor={inks.ink}
          paperColor={inks.paper}
          rimColor={inks.rim}
          contrast={contrast}
          brightness={brightness}
          revealRadius={coarse ? revealRadiusCoarse : revealRadius}
          softness={softness}
          linger={linger}
          rim={rim}
          clickBurst={clickBurst}
          tone={tone}
          chrome={chrome}
          edge={clip ? [clip.x0, clip.y0, clip.x1, clip.y1] : undefined}
          fadeBand={fadeBand}
          className="dither-field"
        />
      ) : null}
    </div>
  );
}
