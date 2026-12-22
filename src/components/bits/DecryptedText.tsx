'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * DecryptedText — ReactBits (reactbits.dev/text-animations/decrypted-text).
 *
 * One line of copy only: the string is short enough that the per-character
 * flicker costs a handful of frames, and it is the only place on the site where
 * text is allowed to be unreadable while it settles. Behaviour follows the
 * survey's pick: `effect: scramble`, `animateOn: inViewHover`, and the
 * unsettled glyphs sit in the data colour so the state reads without motion.
 *
 * It fails open twice over: the server renders the finished string, and the
 * animation starts from the finished string, so a browser that never hydrates
 * (or a reader who asked for less motion) sees the sentence, not a cipher.
 */

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/+-_#';

export function DecryptedText({
  text,
  className,
  scrambleColor = 'var(--color-data)',
  speed = 36,
  animateOn = 'inViewHover',
}: {
  text: string;
  className?: string;
  scrambleColor?: string;
  speed?: number;
  animateOn?: 'inView' | 'inViewHover' | 'hover';
}) {
  const [progress, setProgress] = useState(text.length);
  const [glyphs, setGlyphs] = useState<string[]>(() => text.split(''));
  const hostRef = useRef<HTMLSpanElement | null>(null);
  const frameRef = useRef(0);
  const seenRef = useRef(animateOn === 'hover');

  const run = useCallback(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    cancelAnimationFrame(frameRef.current);
    setProgress(0);
    let value = 0;
    let last = 0;

    const step = (now: number) => {
      if (now - last < speed) {
        frameRef.current = requestAnimationFrame(step);
        return;
      }
      last = now;
      value += 0.62;
      const settled = Math.floor(value);
      setProgress(settled);
      setGlyphs(
        text
          .split('')
          .map((char, index) => {
            if (index < settled) return char;
            if (char === ' ') return ' ';
            return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
          })
      );
      if (settled < text.length) frameRef.current = requestAnimationFrame(step);
      else setProgress(text.length);
    };

    frameRef.current = requestAnimationFrame(step);
  }, [speed, text]);

  useEffect(() => {
    if (animateOn === 'hover') {
      seenRef.current = true;
      return undefined;
    }
    const host = hostRef.current;
    if (!host || typeof IntersectionObserver === 'undefined') {
      run();
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting || seenRef.current) return;
        seenRef.current = true;
        observer.disconnect();
        run();
      },
      { rootMargin: '0px 0px -10% 0px' }
    );
    observer.observe(host);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frameRef.current);
    };
  }, [animateOn, run]);

  useEffect(() => () => cancelAnimationFrame(frameRef.current), []);

  return (
    <span
      ref={hostRef}
      className={className}
      onPointerEnter={animateOn === 'hover' || animateOn === 'inViewHover' ? run : undefined}
      style={{ whiteSpace: 'nowrap' }}
    >
      <span aria-hidden="true">
        {glyphs.map((char, index) => (
          <span
            key={index}
            style={index < progress ? undefined : { color: scrambleColor }}
          >
            {char}
          </span>
        ))}
      </span>
      <span className="sr-only">{text}</span>
    </span>
  );
}
