'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import type { ComponentType, CSSProperties } from 'react';

import './DitherFacePlate.css';

/* DitherFace is the live plate. Its chunk is fetched once the mount gate
   passes — one gate later than the first paint, which the still holds. */
const DitherFace = dynamic(() => import('./DitherFace'), {
  ssr: false,
  loading: () => null,
}) as ComponentType<DitherFaceProps>;

type DitherFaceProps = {
  src: string;
  fit?: 'contain' | 'cover';
  pattern?: 'bayer' | 'noise' | 'lines' | 'atkinson' | 'floyd';
  pixelSize?: number;
  levels?: number;
  palette?: 'duotone' | 'rgb';
  inkColor?: string;
  paperColor?: string;
  contrast?: number;
  brightness?: number;
  revealRadius?: number;
  softness?: number;
  linger?: number;
  rimColor?: string;
  rim?: number;
  reverse?: boolean;
  wander?: boolean;
  clickBurst?: boolean;
  className?: string;
};

/* The veil is ONE printed plate in both themes (Rishi's plate ruling, like the
   balls): its duotone pair is the paper theme's own datum pair, read through a
   probe wearing data-theme="paper" — dark ink on warm ground — the read his
   paper-theme hover landed on. Aliased tokens, no new values. `rim` is the
   identity accent, painted only inside the transient dissolve lip while the
   brush travels; the settled plate paints none of it. */
type DatumInks = { ink: string; paper: string; rim: string };

export const toHex = (raw: string): string => {
  const rgb = raw.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);
  if (rgb) {
    return (
      '#' +
      [1, 2, 3]
        .map((i) => Math.round(Number(rgb[i])).toString(16).padStart(2, '0'))
        .join('')
    );
  }
  return raw;
};

export const readDatumInks = (): DatumInks => {
  const probe = document.createElement('span');
  probe.setAttribute('data-theme', 'paper');
  probe.setAttribute('aria-hidden', 'true');
  probe.style.display = 'none';
  document.body.appendChild(probe);
  const tokens = getComputedStyle(probe);
  const ink = toHex(tokens.getPropertyValue('--text-ink').trim());
  const paper = toHex(tokens.getPropertyValue('--bg-canvas').trim());
  const rim = toHex(tokens.getPropertyValue('--color-signal').trim());
  probe.remove();
  return { ink, paper, rim };
};

/* The mount gate is the plate's own: WebGL2 on a real rasteriser, full-motion
   visitors only. A reduced-motion visitor, a no-WebGL2 browser and a software
   rasteriser all keep the shipped still plate and never see the veil. */

/* The engine's own intro prints the plate out of an ink ground, so the canvas
   spends its first beat dark over the still. The still is the settled plate,
   so the wrapper holds it for INTRO_BEAT and then fades the live canvas over
   a finished plate: the face reads from the first paint either way and the
   handover lands between two identical frames. */
const INTRO_BEAT = 1500;

export default function DitherFacePlate({
  src,
  pattern = 'lines',
  pixelSize = 1,
  levels = 2,
  revealRadius = 60,
  softness = 0.6,
  linger = 0.5,
  brightness = -0.16,
  contrast = 1.15,
  rim = 0.12,
  fit = 'cover',
  className = '',
}: {
  src: string;
  pattern?: 'bayer' | 'noise' | 'lines' | 'atkinson' | 'floyd';
  pixelSize?: number;
  levels?: number;
  revealRadius?: number;
  softness?: number;
  linger?: number;
  brightness?: number;
  contrast?: number;
  rim?: number;
  fit?: 'contain' | 'cover';
  className?: string;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [inks, setInks] = useState<DatumInks | null>(null);
  const [armed, setArmed] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const webgl2 = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2');
        if (!gl) return false;
        const info = gl.getExtension('WEBGL_debug_renderer_info');
        const renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return !/swiftshader|llvmpipe|software/i.test(renderer);
      } catch {
        return false;
      }
    })();
    const sync = () => {
      const ok = webgl2 && !reduce.matches;
      setArmed(ok);
      if (!ok) {
        setMounted(false);
        setSettled(false);
      }
    };
    sync();
    reduce.addEventListener('change', sync);
    return () => reduce.removeEventListener('change', sync);
  }, []);

  /* Armed means mounted: the plate is the face at first paint for everyone the
     engine can serve, not a layer that waits for a pointer. The brush, the
     tap pulse and the 0 rAF rest are the engine's own pointer gate — the
     window-level wiring DitherFace carries — so the wrapper takes none. */
  useEffect(() => {
    if (!armed) return undefined;
    setMounted(true);
    const beat = window.setTimeout(() => setSettled(true), INTRO_BEAT);
    return () => window.clearTimeout(beat);
  }, [armed]);

  useEffect(() => {
    const read = () => setInks(readDatumInks());
    read();
    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    return () => observer.disconnect();
  }, []);

  const hostStyle = {
    '--face-opacity': settled ? '1' : '0',
  } as CSSProperties;

  return (
    <div
      ref={hostRef}
      className={`dither-face-plate ${className}`.trim()}
      style={hostStyle}
      aria-hidden="true"
    >
      {mounted && inks ? (
        <DitherFace
          src={src}
          fit={fit}
          pattern={pattern}
          pixelSize={pixelSize}
          levels={levels}
          inkColor={inks.ink}
          paperColor={inks.paper}
          contrast={contrast}
          brightness={brightness}
          revealRadius={revealRadius}
          softness={softness}
          linger={linger}
          rimColor={inks.rim}
          rim={rim}
          clickBurst
        />
      ) : null}
    </div>
  );
}
