'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import type { ComponentType, CSSProperties } from 'react';

import './DitherFacePlate.css';

/* DitherFace is the hover layer, never the first frame: its chunk is fetched
   on the first pointer enter, one gate later than the first paint. */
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

const toHex = (raw: string): string => {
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

const readDatumInks = (): DatumInks => {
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
  const [shown, setShown] = useState(false);
  const mountedRef = useRef(false);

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
        setShown(false);
      }
    };
    sync();
    reduce.addEventListener('change', sync);
    return () => reduce.removeEventListener('change', sync);
  }, []);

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

  /* The veil mounts on the first pointer enter over the plate box and stays;
     it fades out on leave and its own pointer-gated loop then rests at 0 rAF.
     The listeners live at the window with a bounds test on this box: the
     hero's copy block is painted above the plate and spans its full width, so
     container-level events never arrive (the same wiring the shipped field
     carries). The wrapper never takes pointer events itself.
     Touch is tap-scoped (ADAPTATION 5): a tap opens the veil for one bounded
     pulse and the plate always resolves back — a scroll drag never plays
     cursor. */
  const shownRef = useRef(false);
  const hideTimerRef = useRef<number | null>(null);
  const lastTouchRef = useRef(-1e4);
  useEffect(() => {
    const inside = (e: PointerEvent) => {
      const host = hostRef.current;
      if (!host) return false;
      const r = host.getBoundingClientRect();
      return (
        e.clientX >= r.left && e.clientX <= r.right &&
        e.clientY >= r.top && e.clientY <= r.bottom
      );
    };
    const show = () => {
      if (!armed) return;
      if (!mountedRef.current) {
        mountedRef.current = true;
        setMounted(true);
      }
      if (!shownRef.current) {
        shownRef.current = true;
        setShown(true);
      }
    };
    const hide = () => {
      if (!shownRef.current) return;
      shownRef.current = false;
      setShown(false);
    };
    const onMove = (e: PointerEvent) => {
      /* Compatibility mouse events follow a touch tap; they never play cursor
         on a touch device. */
      if (e.pointerType === 'touch') return;
      if (e.pointerType === 'mouse' && performance.now() - lastTouchRef.current < 500) return;
      if (inside(e)) show();
      else hide();
    };
    const onPointerLeave = (e: PointerEvent) => {
      /* ADAPTATION 5 (plate side): a touch pointerleave rides every tap
         release; the tap pulse resolves on its own timer, not on leave. */
      if (e.pointerType === 'touch') return;
      hide();
    };
    const onTouch = (e: PointerEvent) => {
      if (e.pointerType !== 'touch' || !inside(e)) return;
      lastTouchRef.current = performance.now();
      show();
      /* PULSE_MS + intro + the trail's own decay, then the plate is whole. */
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = window.setTimeout(hide, 2600);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onTouch, { passive: true });
    document.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('blur', hide);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onTouch);
      document.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('blur', hide);
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    };
  }, [armed]);

  const hostStyle = {
    '--face-opacity': shown ? '1' : '0',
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
