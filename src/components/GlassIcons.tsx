'use client';

import {
  useEffect,
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode
} from 'react';
import './GlassIcons.css';

const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export interface GlassIconsItem {
  icon: ReactNode;
  label?: string;
  color?: string;
  href?: string;
  target?: string;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  id?: string | number;
  className?: string;
}

export interface GlassIconsProps {
  items?: GlassIconsItem[];
  size?: number;
  gap?: number;
  columns?: number;
  roundness?: number;
  refraction?: number;
  bevel?: number;
  dispersion?: number;
  frost?: number;
  shine?: number;
  tint?: string;
  tintOpacity?: number;
  iconColor?: string;
  plate?: 'tilt' | 'offset' | 'circle' | 'none';
  tilt?: number;
  spread?: number;
  hover?: 'lift' | 'float' | 'press' | 'none';
  parallax?: number;
  labels?: 'hover' | 'always' | 'none';
  intro?: boolean;
  theme?: 'dark' | 'light';
  className?: string;
  style?: CSSProperties;
}

type Motion = {
  h: number;
  hv: number;
  ht: number;
  p: number;
  pv: number;
  pt: number;
  x: number;
  xv: number;
  xt: number;
  y: number;
  yv: number;
  yt: number;
  e: number;
  ev: number;
  et: number;
  at: number;
};

type Settings = {
  count: number;
  tile: number;
  plate: string;
  hover: string;
  labels: string;
  tilt: number;
  spread: number;
  parallax: number;
  intro: boolean;
};

type Engine = {
  hover: (index: number, on: boolean) => void;
  aim: (index: number, x: number, y: number) => void;
  press: (index: number, on: boolean) => void;
  sync: () => void;
};

const PLATES = ['tilt', 'offset', 'circle', 'none'];
const HOVERS = ['lift', 'float', 'press', 'none'];
const LABELS = ['hover', 'always', 'none'];
const STAGGER = 0.07;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const ease = (t: number) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const fade = (from: number, to: number, t: number) => {
  const x = clamp((t - from) / (to - from), 0, 1);
  return x * x * (3 - 2 * x);
};

const drive = (
  value: number,
  velocity: number,
  target: number,
  stiffness: number,
  damping: number,
  dt: number
): [number, number] => {
  const next = velocity + (stiffness * (target - value) - damping * velocity) * dt;
  return [value + next * dt, next];
};

const poseOf = (state: Motion, s: Settings) => {
  const size = s.tile;
  const enter = clamp(state.e, 0, 1);
  const swing = ease((enter - 0.18) / 0.82);
  const hover = state.h;
  const lift = s.hover === 'lift' ? hover : 0;
  const clear = s.plate === 'none';
  let liftY = 0;
  let glassScale = 1;
  if (!clear && s.hover === 'lift') liftY = -0.08 * size * hover;
  if (!clear && s.hover === 'float') liftY = -0.14 * size * hover;
  if (s.hover === 'press') {
    liftY = clear ? 0 : -0.03 * size * hover;
    glassScale = 1 - 0.08 * state.p;
  }
  const settle = clear ? 1 : 0.92 + 0.08 * ease(enter);
  const glyphRise = (1 - ease((enter - 0.25) / 0.75)) * 0.1 * size;
  const shift: [number, number] = [-state.x * s.parallax * 0.07 * size, -state.y * s.parallax * 0.07 * size];
  let angle = 0;
  let offset: [number, number] = [0, 0];
  let grow = 1;
  if (s.plate === 'tilt') {
    angle = (s.tilt + 10 * lift) * swing;
    offset = [-0.08 * size * lift, -0.08 * size * lift];
  } else if (s.plate === 'offset') {
    const reach = s.spread * (0.26 + 0.08 * lift) * size * swing;
    offset = [reach, -reach];
  } else if (s.plate === 'circle') {
    const reach = (s.spread * (0.24 + 0.06 * lift) + 0.06 * lift) * size * swing;
    offset = [reach, -reach];
    grow = 1 + 0.08 * lift;
  }
  return {
    liftY,
    scale: clear ? 1 : glassScale * settle,
    alpha: fade(0, 0.55, enter),
    plateAlpha: fade(0, 0.35, enter),
    faceY: (clear ? -0.05 * size * hover : liftY) + glyphRise,
    faceScale: glassScale,
    faceAlpha: fade(0.3, 0.85, enter),
    plateScale: (s.hover === 'press' ? 1 - 0.08 * state.p : 1) * grow,
    shift,
    angle,
    offset
  };
};

const GlassIcons = ({
  items = [],
  size = 82,
  gap = 66,
  columns = 3,
  iconColor,
  plate = 'tilt',
  tilt = 30,
  spread = 0.5,
  hover = 'press',
  parallax = 1,
  labels = 'hover',
  intro = true,
  className = '',
  style
}: GlassIconsProps) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const plateRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const glassRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const faceRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const labelRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const engineRef = useRef<Engine | null>(null);
  const tile = Math.max(24, Math.round(size));
  const plateMode = PLATES.includes(plate) ? plate : 'tilt';
  const hoverMode = HOVERS.includes(hover) ? hover : 'lift';
  const labelMode = LABELS.includes(labels) ? labels : 'hover';
  const settings: Settings = {
    count: items.length,
    tile,
    plate: plateMode,
    hover: hoverMode,
    labels: labelMode,
    tilt,
    spread: clamp(spread, 0, 1),
    parallax: clamp(parallax, 0, 1),
    intro
  };
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  useIsomorphicLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const states: Motion[] = [];
    let raf = 0;
    let last = 0;
    let alive = true;
    let entered = false;

    const stateOf = (index: number): Motion => {
      while (states.length <= index) {
        const start = settingsRef.current.intro && !reduce ? 0 : 1;
        states.push({
          h: 0,
          hv: 0,
          ht: 0,
          p: 0,
          pv: 0,
          pt: 0,
          x: 0,
          xv: 0,
          xt: 0,
          y: 0,
          yv: 0,
          yt: 0,
          e: start,
          ev: 0,
          et: start,
          at: 0
        });
      }
      return states[index];
    };

    const applyDom = () => {
      const s = settingsRef.current;
      for (let i = 0; i < s.count; i++) {
        const pose = poseOf(stateOf(i), s);
        const glass = glassRefs.current[i];
        if (glass) {
          glass.style.transform = `translate3d(0, ${pose.liftY.toFixed(2)}px, 0) scale(${pose.scale.toFixed(4)})`;
          glass.style.opacity = pose.alpha.toFixed(3);
        }
        const face = faceRefs.current[i];
        if (face) {
          face.style.transform = `translate3d(0, ${pose.faceY.toFixed(2)}px, 0) scale(${pose.faceScale.toFixed(4)})`;
          face.style.opacity = pose.faceAlpha.toFixed(3);
        }
        const label = labelRefs.current[i];
        if (label && s.labels === 'always') label.style.opacity = pose.faceAlpha.toFixed(3);
        const card = plateRefs.current[i];
        if (card) {
          const [sx, sy] = pose.shift;
          const [ox, oy] = pose.offset;
          card.style.transform = `translate(${sx.toFixed(2)}px, ${sy.toFixed(2)}px) scale(${pose.plateScale.toFixed(4)}) rotate(${pose.angle.toFixed(3)}deg) translate(${ox.toFixed(2)}px, ${oy.toFixed(2)}px)`;
          card.style.opacity = pose.plateAlpha.toFixed(3);
        }
      }
    };

    const tick = (now: number) => {
      raf = 0;
      if (!alive) return;
      const s = settingsRef.current;
      const time = now / 1000;
      const dt = last ? Math.min(1 / 30, time - last) : 1 / 60;
      last = time;
      const steps = Math.max(1, Math.ceil(dt * 240));
      const h = dt / steps;
      let moving = false;
      for (let i = 0; i < s.count; i++) {
        const state = stateOf(i);
        if (state.et === 0) {
          if (entered && time >= state.at) state.et = 1;
          else moving = moving || entered;
        }
        if (reduce) {
          state.h = state.ht;
          state.p = state.pt;
          state.x = state.xt;
          state.y = state.yt;
          state.e = state.et;
          continue;
        }
        for (let k = 0; k < steps; k++) {
          [state.h, state.hv] = drive(state.h, state.hv, state.ht, 170, 24, h);
          [state.p, state.pv] = drive(state.p, state.pv, state.pt, 420, 40, h);
          [state.x, state.xv] = drive(state.x, state.xv, state.xt, 90, 19, h);
          [state.y, state.yv] = drive(state.y, state.yv, state.yt, 90, 19, h);
          [state.e, state.ev] = drive(state.e, state.ev, state.et, 60, 15.5, h);
        }
        const pairs: [keyof Motion, keyof Motion, keyof Motion][] = [
          ['h', 'hv', 'ht'],
          ['p', 'pv', 'pt'],
          ['x', 'xv', 'xt'],
          ['y', 'yv', 'yt'],
          ['e', 'ev', 'et']
        ];
        for (const [value, velocity, target] of pairs) {
          if (Math.abs(state[target] - state[value]) < 0.0005 && Math.abs(state[velocity]) < 0.001) {
            state[value] = state[target];
            state[velocity] = 0;
          } else {
            moving = true;
          }
        }
      }
      applyDom();
      if (moving) raf = requestAnimationFrame(tick);
      else last = 0;
    };

    const wake = () => {
      if (!raf && alive) raf = requestAnimationFrame(tick);
    };

    const visibility = new IntersectionObserver(
      entries => {
        if (entered || !entries.some(entry => entry.isIntersecting)) return;
        entered = true;
        const time = performance.now() / 1000;
        for (let i = 0; i < settingsRef.current.count; i++) stateOf(i).at = time + i * STAGGER;
        wake();
      },
      { threshold: 0.15 }
    );
    visibility.observe(root);

    const resizeObserver = new ResizeObserver(() => {
      applyDom();
    });
    resizeObserver.observe(root);

    engineRef.current = {
      hover: (index: number, on: boolean) => {
        const state = stateOf(index);
        state.ht = on ? 1 : 0;
        if (!on) {
          state.xt = 0;
          state.yt = 0;
          state.pt = 0;
        }
        wake();
      },
      aim: (index: number, x: number, y: number) => {
        const state = stateOf(index);
        state.xt = x;
        state.yt = y;
        wake();
      },
      press: (index: number, on: boolean) => {
        stateOf(index).pt = on ? 1 : 0;
        wake();
      },
      sync: () => {
        applyDom();
        wake();
      }
    };
    engineRef.current.sync();

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      engineRef.current = null;
      visibility.disconnect();
      resizeObserver.disconnect();
    };
  }, []);

  useIsomorphicLayoutEffect(() => {
    engineRef.current?.sync();
  });

  const point = (index: number, event: ReactPointerEvent<HTMLElement>) => {
    if (event.pointerType === 'touch') return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const y = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    engineRef.current?.aim(index, clamp(x, -1, 1), clamp(y, -1, 1));
  };

  const focusVisible = (element: HTMLElement) => {
    try {
      return element.matches(':focus-visible');
    } catch {
      return false;
    }
  };

  return (
    <div
      ref={rootRef}
      className={`gi-root isolate${className ? ` ${className}` : ''}`}
      style={
        {
          '--gi-size': `${tile}px`,
          '--gi-gap': `${Math.max(0, gap)}px`,
          '--gi-row-gap': `${Math.max(0, gap) + (labelMode === 'always' ? 26 : 0)}px`,
          '--gi-columns': columns > 0 ? Math.round(columns) : Math.max(1, items.length),
          ...(iconColor ? { '--gi-ink': iconColor } : null),
          ...style
        } as CSSProperties
      }
    >
      {items.map((item, index) => {
        /* An icon with nowhere to go is a glyph, not a control: keeping it a
           button put dead stops in the tab order and announced it as pressable. */
        const inert = !item.href && !item.onClick;
        const Tag = (item.href ? 'a' : inert ? 'span' : 'button') as 'a';
        return (
          <Tag
            key={item.id ?? index}
            className={`gi-icon${item.className ? ` ${item.className}` : ''}`}
            data-glass-icon=""
            data-inert={inert ? '' : undefined}
            aria-label={inert ? undefined : item.label}
            {...(item.href
              ? { href: item.href, target: item.target, rel: item.target === '_blank' ? 'noreferrer' : undefined }
              : inert
                ? {}
                : { type: 'button' })}
            onClick={item.onClick}
            onPointerEnter={event => {
              if (event.pointerType !== 'touch') engineRef.current?.hover(index, true);
            }}
            onPointerMove={event => point(index, event)}
            onPointerLeave={() => engineRef.current?.hover(index, false)}
            onPointerDown={() => engineRef.current?.press(index, true)}
            onPointerUp={() => engineRef.current?.press(index, false)}
            onPointerCancel={() => engineRef.current?.press(index, false)}
            onFocus={event => {
              if (focusVisible(event.currentTarget)) engineRef.current?.hover(index, true);
            }}
            onBlur={() => engineRef.current?.hover(index, false)}
          >
            {plateMode !== 'none' && (
              <span
                ref={element => {
                  plateRefs.current[index] = element;
                }}
                className={`gi-plate gi-plate--${plateMode}`}
                aria-hidden="true"
              />
            )}
            <span
              ref={element => {
                glassRefs.current[index] = element;
              }}
              className="gi-glass"
            />
            <span
              ref={element => {
                faceRefs.current[index] = element;
              }}
              className="gi-face"
            >
              <span className="gi-glyph" aria-hidden="true">
                {item.icon}
              </span>
            </span>
            {labelMode !== 'none' && item.label && (
              <span
                ref={element => {
                  labelRefs.current[index] = element;
                }}
                className={`gi-label text-caption font-medium text-ink-muted ${
                  labelMode === 'always' ? 'gi-label--always' : 'gi-label--hover'
                }`}
              >
                {item.label}
              </span>
            )}
          </Tag>
        );
      })}
    </div>
  );
};

export default GlassIcons;
