"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { DitherVeil } from "./EffectPrimitives";

export function PortraitArtifact() {
  const [pointer, setPointer] = useState({ x: 50, y: 50 });
  useEffect(() => {
    const move = (event: PointerEvent) => setPointer({ x: (event.clientX / innerWidth) * 100, y: (event.clientY / innerHeight) * 100 });
    addEventListener("pointermove", move, { passive: true });
    return () => removeEventListener("pointermove", move);
  }, []);
  return (
    <DitherVeil><div className="portrait-artifact" style={{ "--pointer-x": `${pointer.x}%`, "--pointer-y": `${pointer.y}%` } as React.CSSProperties}>
      <Image src="/art/ryzhe-portrait-v2.png" alt="Dithered illustrated portrait of Rishi Patel" fill sizes="(max-width: 640px) 45vw, 220px" priority />
      <div className="portrait-dither" aria-hidden="true" />
      <span className="portrait-label">RYZHE / 001</span>
    </div></DitherVeil>
  );
}
