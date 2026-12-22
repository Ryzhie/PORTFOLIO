'use client';

import {
  Fragment,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
} from 'react';

/**
 * VariableProximity — ReactBits (reactbits.dev/r/VariableProximity-TS-TW), simplified.
 *
 * Adaptations for this site:
 * - no injected Google font and no hardcoded family: the copy inherits the page's type;
 * - letter anchors are cached per layout instead of re-measured every frame, so a
 *   two-line paragraph costs one `getBoundingClientRect` per frame rather than one
 *   per letter;
 * - the idle ambient wave is gone. This site's motion answers the pointer, it does
 *   not drift on its own;
 * - the accessible copy stays a plain string, so assistive tech never reads the
 *   per-letter spans.
 */

type Falloff = 'linear' | 'exponential' | 'gaussian';

interface VariableProximityProps
  extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  label: string;
  fromFontVariationSettings?: string;
  toFontVariationSettings?: string;
  radius?: number;
  falloff?: Falloff;
  smoothing?: number;
  fromColor?: string;
  toColor?: string;
  className?: string;
  style?: CSSProperties;
}

type Anchor = { x: number; y: number };

const useIsoLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

const GAUSSIAN_EDGE = Math.exp(-2);

const parseSettings = (settings: string) =>
  new Map(
    settings
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => {
        const [name, value] = part.split(/\s+/);
        return [name.replace(/['"]/g, ''), parseFloat(value)] as [string, number];
      })
  );

const strengthAt = (distance: number, radius: number, falloff: Falloff) => {
  if (distance >= radius) return 0;
  const norm = 1 - distance / radius;
  switch (falloff) {
    case 'exponential':
      return norm * norm;
    case 'gaussian':
      return (
        (Math.exp(-2 * (distance / radius) ** 2) - GAUSSIAN_EDGE) /
        (1 - GAUSSIAN_EDGE)
      );
    case 'linear':
    default:
      return norm;
  }
};

export default function VariableProximity({
  label,
  fromFontVariationSettings = "'wght' 400",
  toFontVariationSettings = "'wght' 620",
  radius = 90,
  falloff = 'gaussian',
  smoothing = 0.22,
  fromColor,
  toColor,
  className = '',
  style,
  ...restProps
}: VariableProximityProps) {
  const rootRef = useRef<HTMLSpanElement | null>(null);
  const letterRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const anchorsRef = useRef<Anchor[]>([]);
  const levelsRef = useRef<number[]>([]);
  const [lineStarts, setLineStarts] = useState<string | null>(null);

  const axes = useMemo(() => {
    const from = parseSettings(fromFontVariationSettings);
    const to = parseSettings(toFontVariationSettings);
    return Array.from(from.entries()).map(([axis, fromValue]) => ({
      axis,
      fromValue,
      toValue: to.get(axis) ?? fromValue,
    }));
  }, [fromFontVariationSettings, toFontVariationSettings]);

  // Which word begins each rendered line. Pinning those breaks keeps the copy
  // from reflowing line by line while the letter widths change under the pointer.
  useIsoLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let frame = 0;
    let lastWidth = -1;

    const measure = () => {
      frame = 0;
      const words = Array.from(
        root.querySelectorAll<HTMLElement>('[data-vp-word]')
      );
      const breaks = Array.from(root.querySelectorAll<HTMLElement>('br'));
      if (!words.length) return;
      const letters = letterRefs.current.filter(
        (letter): letter is HTMLSpanElement => Boolean(letter)
      );
      const saved = letters.map((letter) => letter.style.fontVariationSettings);
      const wrap = root.style.whiteSpace;
      root.style.whiteSpace = 'normal';
      breaks.forEach((node) => (node.style.display = 'none'));
      letters.forEach(
        (letter) =>
          (letter.style.fontVariationSettings = fromFontVariationSettings)
      );
      const starts: number[] = [];
      let lastTop: number | null = null;
      words.forEach((word, index) => {
        const top = word.getBoundingClientRect().top;
        if (lastTop !== null && top > lastTop + 2) starts.push(index);
        lastTop = top;
      });
      letters.forEach(
        (letter, index) => (letter.style.fontVariationSettings = saved[index])
      );
      breaks.forEach((node) => (node.style.display = ''));
      root.style.whiteSpace = wrap;
      const key = starts.join(',');
      setLineStarts((previous) => (previous === key ? previous : key));
    };

    const queue = (entries?: ResizeObserverEntry[]) => {
      const width = entries?.[0]?.contentRect.width;
      if (width !== undefined) {
        if (Math.abs(width - lastWidth) < 1) return;
        lastWidth = width;
      }
      if (!frame) frame = requestAnimationFrame(measure);
    };

    measure();
    const parent = root.parentElement;
    const observer =
      parent && typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(queue)
        : null;
    if (parent) observer?.observe(parent);
    document.fonts?.ready.then(() => queue());

    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
    };
  }, [label, fromFontVariationSettings]);

  const settingsAt = useCallback(
    (level: number) =>
      axes
        .map(
          ({ axis, fromValue, toValue }) =>
            `'${axis}' ${fromValue + (toValue - fromValue) * level}`
        )
        .join(', '),
    [axes]
  );

  useEffect(() => {
    const levels = levelsRef.current;
    const targets: number[] = [];
    const pointer = { x: 0, y: 0, active: false };
    const written: string[] = [];
    const painted: string[] = [];
    const tinted = Boolean(fromColor || toColor);
    const restColor = fromColor || 'currentColor';
    const nearColor = toColor || 'currentColor';
    const reduced = window.matchMedia?.(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (reduced) return;

    let frame = 0;
    let lastTime = 0;
    let dirty = true;
    let anchorsDirty = true;
    let nearAny = false;

    const measureAnchors = () => {
      const root = rootRef.current;
      if (!root) return;
      const rootRect = root.getBoundingClientRect();
      const anchors: Anchor[] = [];
      letterRefs.current.forEach((letter, index) => {
        if (!letter) return;
        const rect = letter.getBoundingClientRect();
        anchors[index] = {
          x: rect.left + rect.width / 2 - rootRect.left,
          y: rect.top + rect.height / 2 - rootRect.top,
        };
      });
      anchorsRef.current = anchors;
      anchorsDirty = false;
    };

    const measureTargets = () => {
      const root = rootRef.current;
      if (!root) return;
      if (anchorsDirty) measureAnchors();
      const rootRect = root.getBoundingClientRect();
      const anchors = anchorsRef.current;
      targets.length = letterRefs.current.length;
      targets.fill(0);
      nearAny = false;
      if (!pointer.active) return;
      for (let index = 0; index < targets.length; index += 1) {
        const anchor = anchors[index];
        if (!anchor) continue;
        const distance = Math.hypot(
          pointer.x - (rootRect.left + anchor.x),
          pointer.y - (rootRect.top + anchor.y)
        );
        const strength = strengthAt(distance, radius, falloff);
        targets[index] = strength;
        if (strength > 0) nearAny = true;
      }
    };

    const tick = (now: number) => {
      frame = 0;
      const delta = lastTime ? Math.min(now - lastTime, 64) : 16;
      lastTime = now;

      if (dirty) {
        measureTargets();
        dirty = false;
      }

      const ease = smoothing > 0 ? 1 - Math.exp(-delta / (smoothing * 400)) : 1;
      let settling = false;

      letterRefs.current.forEach((letter, index) => {
        if (!letter) return;
        const target = targets[index] ?? 0;
        const current = levels[index] ?? 0;
        let next = current + (target - current) * ease;
        if (Math.abs(target - next) < 0.002) {
          next = target;
        } else {
          settling = true;
        }
        levels[index] = next;

        const settings = next === 0 ? fromFontVariationSettings : settingsAt(next);
        if (written[index] !== settings) {
          written[index] = settings;
          letter.style.fontVariationSettings = settings;
        }

        if (tinted) {
          const paint =
            next === 0
              ? restColor
              : `color-mix(in oklab, ${restColor} ${((1 - next) * 100).toFixed(1)}%, ${nearColor})`;
          if (painted[index] !== paint) {
            painted[index] = paint;
            letter.style.color = paint;
          }
        }
      });

      if (settling) {
        frame = requestAnimationFrame(tick);
      } else {
        lastTime = 0;
      }
    };

    const schedule = () => {
      dirty = true;
      if (!frame) frame = requestAnimationFrame(tick);
    };

    const handleMove = (event: MouseEvent) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.active = true;
      schedule();
    };

    const handleLeave = () => {
      if (!pointer.active) return;
      pointer.active = false;
      schedule();
    };

    const relayout = () => {
      anchorsDirty = true;
      schedule();
    };

    window.addEventListener('mousemove', handleMove, { passive: true });
    window.addEventListener('scroll', relayout, { passive: true });
    window.addEventListener('resize', relayout);
    document.documentElement.addEventListener('mouseleave', handleLeave);
    document.fonts?.ready.then(relayout);
    relayout();

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('scroll', relayout);
      window.removeEventListener('resize', relayout);
      document.documentElement.removeEventListener('mouseleave', handleLeave);
    };
  }, [
    axes,
    falloff,
    fromColor,
    fromFontVariationSettings,
    radius,
    settingsAt,
    smoothing,
    toColor,
  ]);

  const words = label.split(' ');
  const breakSet = new Set(
    lineStarts ? lineStarts.split(',').filter(Boolean).map(Number) : []
  );
  let letterIndex = 0;

  return (
    <span
      ref={rootRef}
      className={className}
      style={{
        display: 'inline',
        ...(lineStarts !== null ? { whiteSpace: 'nowrap' } : {}),
        ...style,
      }}
      {...restProps}
    >
      {words.map((word, wordIndex) => (
        <Fragment key={wordIndex}>
          {breakSet.has(wordIndex) && <br />}
          <span data-vp-word="" className="inline-block whitespace-nowrap">
            {word.split('').map((letter) => {
              const current = letterIndex++;
              return (
                <span
                  key={current}
                  ref={(el) => {
                    letterRefs.current[current] = el;
                  }}
                  aria-hidden="true"
                  style={{
                    display: 'inline-block',
                    fontVariationSettings: fromFontVariationSettings,
                    color: fromColor || undefined,
                    transformOrigin: '50% 80%',
                  }}
                >
                  {letter}
                </span>
              );
            })}
            {wordIndex < words.length - 1 && (
              <span className="inline-block" aria-hidden="true">
                &nbsp;
              </span>
            )}
          </span>
        </Fragment>
      ))}
      <span className="sr-only">{label}</span>
    </span>
  );
}
