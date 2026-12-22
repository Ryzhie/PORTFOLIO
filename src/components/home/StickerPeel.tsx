'use client';

import { useRef, useState } from 'react';

import './StickerPeel.css';

/**
 * StickerPeel — ours, not the registry's.
 *
 * The survey measured the library at 41 KB of inline WebGL with no server
 * content and a pretend source page behind the peel. This is a die-cut sticker
 * in CSS: 120px, gloss, draggable, and the corner really lifts. What it peels
 * back to is not a mock — it is the real repository this build is served from,
 * a real anchor with a real URL that the server renders.
 *
 * Three ways in, because a sticker that only answers a mouse is a decoration:
 * press it to peel and re-stick it, drag it off, or tab to the link underneath
 * (focus lifts the sticker, so the keyboard is never trapped behind it).
 */
const SOURCE_URL = 'https://github.com/Ryzhie/PORTFOLIO';

const PEEL_DISTANCE = 56;

export function StickerPeel({ className }: { className?: string }) {
  const [peeled, setPeeled] = useState(false);
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const origin = useRef<{ x: number; y: number } | null>(null);
  const dragged = useRef(false);

  const onDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    origin.current = { x: event.clientX, y: event.clientY };
    dragged.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (!origin.current) return;
    const dx = event.clientX - origin.current.x;
    const dy = event.clientY - origin.current.y;
    if (!dragged.current && Math.hypot(dx, dy) < 5) return;
    dragged.current = true;
    setDrag({ x: dx, y: dy });
  };

  const onUp = () => {
    if (origin.current && dragged.current) {
      const far = drag ? Math.hypot(drag.x, drag.y) > PEEL_DISTANCE : false;
      if (far !== peeled) setPeeled(far);
      setDrag(null);
    } else if (!dragged.current) {
      setPeeled((value) => !value);
    }
    origin.current = null;
    dragged.current = false;
  };

  return (
    <div
      className={["sticker", className].filter(Boolean).join(" ")}
      data-peeled={peeled ? 'true' : 'false'}
      data-dragging={drag ? 'true' : 'false'}
    >
      <a
        className="sticker-under"
        href={SOURCE_URL}
        target="_blank"
        rel="noreferrer noopener"
      >
        <span className="sticker-under-name text-title">Ryzhie/PORTFOLIO</span>
        <span className="sticker-under-note text-caption">
          The source this build is served from. It is public.
        </span>
      </a>

      <button
        type="button"
        className="sticker-face"
        aria-expanded={peeled}
        aria-label={
          peeled
            ? 'Re-stick the sticker over the source link'
            : 'Peel the sticker: the source of this build is underneath'
        }
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        style={
          drag
            ? {
                transform: `translate(${drag.x}px, ${drag.y}px) rotate(${
                  Math.max(-16, Math.min(16, drag.x / 6))
                }deg)`,
              }
            : undefined
        }
      >
        <span className="sticker-print">
          <span className="sticker-word text-title">RYZHE</span>
          <span className="sticker-line text-caption">
            The whole thing is open source. Peel the corner.
          </span>
        </span>
        <span className="sticker-curl" aria-hidden="true" />
      </button>
    </div>
  );
}
