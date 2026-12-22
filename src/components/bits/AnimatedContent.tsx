'use client';

import { useEffect, useRef, useState } from 'react';

import './AnimatedContent.css';

/**
 * AnimatedContent — ReactBits (reactbits.dev/animations/animated-content).
 *
 * One wrapper per section entrance, never one per element: the section's own
 * children lift together, staggered by 60ms, and the whole thing is a scroll
 * trigger that fires once.
 *
 * It fails open by construction. The default phase is `idle`, which carries no
 * styles at all — the server HTML and a browser without JavaScript show the
 * section exactly as it is. The hidden phase only exists after this component
 * has mounted, measured itself as below the fold, and armed an observer, so a
 * starved observer or a failed hydration can never strand content at opacity 0.
 * A timer releases it regardless.
 */
export function AnimatedContent({
  children,
  distance = 40,
  duration = 0.7,
  stagger = 0.06,
  className,
}: {
  children: React.ReactNode;
  distance?: number;
  duration?: number;
  stagger?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<'idle' | 'out' | 'in'>('idle');

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    if (el.getBoundingClientRect().top < window.innerHeight * 0.94) {
      setPhase('in');
      return;
    }

    setPhase('out');
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting) return;
        observer.disconnect();
        setPhase('in');
      },
      { rootMargin: '0px 0px -12% 0px' }
    );
    observer.observe(el);

    const release = window.setTimeout(() => setPhase('in'), 2400);
    return () => {
      observer.disconnect();
      window.clearTimeout(release);
    };
  }, []);

  return (
    <div
      ref={ref}
      className={["animated-content", className].filter(Boolean).join(" ")}
      data-phase={phase}
      style={
        {
          '--ac-distance': `${distance}px`,
          '--ac-duration': `${duration}s`,
          '--ac-stagger': `${stagger}s`,
        } as React.CSSProperties
      }
    >
      {children}
    </div>
  );
}
