'use client';

import { Fragment, useEffect, useRef } from 'react';
import type { CSSProperties, HTMLAttributes } from 'react';

/**
 * VariableProximity — ReactBits (reactbits.dev/r/VariableProximity-TS-TW), forked.
 *
 * Two forks the survey required, and one the measurement forced:
 *
 * 1. No injected Google font. The original `@import`s Roboto Flex, which both
 *    overrides the page's Bricolage and adds a font round-trip on the critical
 *    path. The copy here inherits the page's own variable face.
 * 2. Pointer-fine only. On a coarse pointer there is no cursor to be near, so
 *    the listener and its frame loop never install.
 * 3. The weight change is paint, not layout. The library writes
 *    `font-variation-settings` per letter per frame; each write reshapes the
 *    glyphs, changes their advance widths, and reflows the whole line. Measured
 *    on a 4× throttled CPU that cost a median 150ms a frame (13 frames in 2.4s)
 *    across one line of 55 letters. A centred stroke in `currentColor`
 *    thickens the letters in place — the same read at a distance, no reflow at
 *    all — and the same sweep now sits inside the frame budget. The accessible
 *    copy stays a plain string, so assistive tech never sees per-letter spans.
 */

type Falloff = 'linear' | 'exponential' | 'gaussian';

interface VariableProximityProps
  extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  label: string;
  radius?: number;
  falloff?: Falloff;
  smoothing?: number;
  /** Extra stroke at the pointer, in px. 0.6 reads as roughly a hundred and
   *  fifty weight units on Bricolage at body size; past 1px it looks outlined. */
  thickness?: number;
  fromColor?: string;
  toColor?: string;
  className?: string;
  style?: CSSProperties;
}

const GAUSSIAN_EDGE = Math.exp(-2);

const strengthAt = (distance: number, radius: number, falloff: Falloff) => {
  if (distance >= radius) return 0;
  const norm = 1 - distance / radius;
  if (falloff === 'exponential') return norm * norm;
  if (falloff === 'linear') return norm;
  return (
    (Math.exp(-2 * (distance / radius) ** 2) - GAUSSIAN_EDGE) /
    (1 - GAUSSIAN_EDGE)
  );
};

export default function VariableProximity({
  label,
  radius = 90,
  falloff = 'gaussian',
  smoothing = 0.22,
  thickness = 0.6,
  fromColor,
  toColor,
  className = '',
  style,
  ...restProps
}: VariableProximityProps) {
  const rootRef = useRef<HTMLSpanElement | null>(null);
  const letterRefs = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const precise = window.matchMedia?.('(hover: hover) and (pointer: fine)');
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!precise?.matches || reduce?.matches) return undefined;

    const letters = letterRefs.current.filter(
      (letter): letter is HTMLSpanElement => Boolean(letter)
    );
    if (!letters.length) return undefined;

    const centres: { x: number; y: number }[] = [];
    const levels = letters.map(() => 0);
    const written = letters.map(() => -1);
    const tinted = Boolean(fromColor || toColor);
    const restColor = fromColor ?? 'currentColor';
    const nearColor = toColor ?? 'currentColor';

    let frame = 0;
    let last = 0;
    let moveX = 0;
    let moveY = 0;
    let active = false;
    let settled = true;

    // Anchors in viewport space, re-measured on scroll, resize and font load —
    // never per frame. Nothing here changes the layout, so a measurement stays
    // true until the page itself moves.
    const locate = () => {
      letters.forEach((letter, index) => {
        const rect = letter.getBoundingClientRect();
        centres[index] = {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
        };
      });
    };

    const tick = (now: number) => {
      frame = 0;
      const delta = last ? Math.min(now - last, 64) : 16;
      last = now;
      const ease = smoothing > 0 ? 1 - Math.exp(-delta / (smoothing * 400)) : 1;
      let busy = false;

      for (let index = 0; index < letters.length; index += 1) {
        const centre = centres[index];
        const target =
          active && centre
            ? strengthAt(
                Math.hypot(moveX - centre.x, moveY - centre.y),
                radius,
                falloff
              )
            : 0;
        const current = levels[index];
        let next = current + (target - current) * ease;
        if (Math.abs(target - next) < 0.004) next = target;
        else busy = true;
        levels[index] = next;

        if (Math.abs(next - written[index]) < 0.01) continue;
        written[index] = next;
        const letter = letters[index];
        letter.style.webkitTextStrokeWidth = next
          ? `${(next * thickness).toFixed(2)}px`
          : '0px';
        if (tinted) {
          letter.style.color = next
            ? `color-mix(in oklab, ${restColor} ${(
                (1 - next) *
                100
              ).toFixed(0)}%, ${nearColor})`
            : restColor;
        }
      }

      if (busy) {
        frame = requestAnimationFrame(tick);
      } else {
        last = 0;
        settled = true;
      }
    };

    const wake = () => {
      settled = false;
      if (!frame) frame = requestAnimationFrame(tick);
    };

    const onMove = (event: PointerEvent) => {
      moveX = event.clientX;
      moveY = event.clientY;
      active = true;
      wake();
    };

    const onLeave = () => {
      if (!active) return;
      active = false;
      wake();
    };

    const relayout = () => {
      locate();
      if (!settled) wake();
    };

    locate();
    document.fonts?.ready.then(relayout);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('resize', relayout);
    window.addEventListener('scroll', relayout, { passive: true });
    document.addEventListener('pointerleave', onLeave);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('resize', relayout);
      window.removeEventListener('scroll', relayout);
      document.removeEventListener('pointerleave', onLeave);
    };
  }, [falloff, fromColor, radius, smoothing, thickness, toColor]);

  const words = label.split(' ');
  let letterIndex = 0;

  return (
    <span
      ref={rootRef}
      className={className}
      style={style}
      data-proximity=""
      {...restProps}
    >
      <span aria-hidden="true">
        {words.map((word, wordIndex) => (
          <Fragment key={wordIndex}>
            <span className="inline-block whitespace-nowrap">
              {word.split('').map((letter) => {
                const index = letterIndex++;
                return (
                  <span
                    key={index}
                    ref={(el) => {
                      letterRefs.current[index] = el;
                    }}
                    style={{
                      display: 'inline-block',
                      WebkitTextStrokeColor: 'currentColor',
                      WebkitTextStrokeWidth: '0px',
                      paintOrder: 'stroke fill',
                      color: fromColor || undefined,
                    }}
                  >
                    {letter}
                  </span>
                );
              })}
            </span>
            {wordIndex < words.length - 1 ? (
              <span className="inline-block">&nbsp;</span>
            ) : null}
          </Fragment>
        ))}
      </span>
      <span className="sr-only">{label}</span>
    </span>
  );
}
