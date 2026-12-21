"use client";

import { useState } from "react";

export function BookArtifact() {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  return (
    <div
      className="book-artifact-wrap"
      onPointerMove={(event) => {
        if (event.pointerType === "touch") return;
        const rect = event.currentTarget.getBoundingClientRect();
        setTilt({ x: (event.clientY - rect.top - rect.height / 2) / 18, y: (event.clientX - rect.left - rect.width / 2) / -18 });
      }}
      onPointerLeave={() => setTilt({ x: 0, y: 0 })}
      aria-label="A tactile book artifact for the writing archive"
    >
      <div className="book-artifact" style={{ transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)` }}>
        <div className="book-cover"><span>RYZHE</span><strong>NOTES<br />IN MOTION</strong><small>01 / WRITING ARCHIVE</small></div>
        <div className="book-pages" aria-hidden="true" />
      </div>
    </div>
  );
}
