"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ReactNode, type ComponentType } from "react";
import type { HalftoneRevealProps } from "@/components/bits/HalftoneReveal";
import { readTokens, watchTheme } from "@/lib/tokens";
import "./halftone-scan.css";

/* Same reasoning as the plates on the records: the scan is the <img>, the
   WebGL plate mounts near the viewport only, so its chunk waits for that
   mount instead of shipping with the route. */
const HalftoneReveal = dynamic(() => import("@/components/bits/HalftoneReveal"), {
  ssr: false,
  loading: () => null,
}) as ComponentType<HalftoneRevealProps>;

/**
 * A document as a halftone plate: the real scan prints as a dot screen, and the
 * dots swell open into the scan itself under a pointer or a tap.
 *
 * The scan is an <img> in the server HTML and stays there for good — with
 * JavaScript off, before hydration and on any machine without WebGL2 the
 * visitor reads the document. The plate only covers it with the screen once the
 * browser has proved it can draw one, the plate is near the viewport, and the
 * visitor has not asked for reduced motion.
 */

const INK = "--doc-ink";
const PAPER = "--doc-paper";

type Colours = { ink: string; paper: string };

let webgl2: boolean | null = null;

const canReveal = () => {
  if (webgl2 === null) {
    const probe = document.createElement("canvas").getContext("webgl2");
    webgl2 = !!probe;
    probe?.getExtension("WEBGL_lose_context")?.loseContext();
  }
  return webgl2;
};

/**
 * Browsers drop the oldest WebGL context once a page holds too many (Chromium's
 * ceiling is sixteen), and a dropped context leaves an empty plate where a
 * document should be. Nineteen plates will reach that ceiling in a tall window,
 * so plates share a fixed pool and a plate without a slot stays a plain scan.
 * Measured peak before the pool: eighteen live contexts at 1280x1600.
 */
const SLOTS = 12;
let live = 0;
const waiting = new Set<() => void>();

const takeSlot = () => {
  if (live >= SLOTS) return false;
  live += 1;
  return true;
};

const releaseSlot = () => {
  live = Math.max(0, live - 1);
  for (const retry of [...waiting]) queueMicrotask(retry);
};

export function HalftoneScan({
  src,
  alt,
  width,
  height,
  aspect,
  className,
  children,
}: {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  aspect?: string;
  className?: string;
  children?: ReactNode;
}) {
  const hostRef = useRef<HTMLSpanElement>(null);
  const nearRef = useRef(false);
  const holdsRef = useRef(false);
  const introRef = useRef(false);
  const [armed, setArmed] = useState(false);
  // A record can name a scan that is not on disk — a slug typed before the file
  // was cleaned, or a file renamed. The browser would print a broken-image
  // glyph inside the plate; say so instead.
  const [missing, setMissing] = useState(false);
  const [colours, setColours] = useState<Colours | null>(null);
  const [printed, setPrinted] = useState(false);

  // The server HTML can carry a scan that failed before hydration, and an
  // error that fires before React attaches its handler is never delivered.
  useEffect(() => {
    const img = hostRef.current?.querySelector("img");
    if (img && img.complete && img.naturalWidth === 0) setMissing(true);
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const wants = () => nearRef.current && !still.matches && canReveal();

    /* The reveal is awaited on the decoded bitmap: the plate's first frame
       uploads the scan into a texture, and a decode that lands inside that
       mount is the long task the scroll feels. decode() here schedules the
       wait into the arming path instead, where nothing visible depends on
       this frame, and the plate mounts on a scan the browser has already
       decoded. A scan that cannot be decoded keeps the plain <img> — the
       broken-src state below already owns that story. */
    const armAfterDecode = async () => {
      const img = hostRef.current?.querySelector("img");
      if (!img) {
        holdsRef.current = false;
        releaseSlot();
        return;
      }
      try {
        await img.decode();
      } catch {
        holdsRef.current = false;
        releaseSlot();
        return;
      }
      if (!holdsRef.current || !wants()) return;
      setArmed(true);
    };

    const sync = () => {
      if (wants() && !holdsRef.current) {
        if (!takeSlot()) return;
        holdsRef.current = true;
        void armAfterDecode();
      } else if (!wants() && holdsRef.current) {
        holdsRef.current = false;
        setArmed(false);
        releaseSlot();
      }
    };

    const retry = () => sync();
    waiting.add(retry);

    const enter = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        nearRef.current = true;
        sync();
      },
      { rootMargin: "0px" }
    );
    const leave = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) return;
        nearRef.current = false;
        sync();
      },
      { rootMargin: "120px 0px" }
    );
    enter.observe(host);
    leave.observe(host);
    still.addEventListener("change", sync);

    return () => {
      enter.disconnect();
      leave.disconnect();
      still.removeEventListener("change", sync);
      waiting.delete(retry);
      if (holdsRef.current) {
        holdsRef.current = false;
        releaseSlot();
      }
    };
  }, []);

  useEffect(() => {
    if (!armed) return;
    const read = () => setColours({ ink: readTokens([INK], "black")[0], paper: readTokens([PAPER], "white")[0] });
    read();
    introRef.current = true;
    // A WebGL canvas is opaque black until its first frame, so the screen stays
    // hidden for that frame and the document keeps the plate until there is a
    // print to put over it.
    const first = requestAnimationFrame(() => setPrinted(true));
    const unwatch = watchTheme(read);
    return () => {
      cancelAnimationFrame(first);
      unwatch();
    };
  }, [armed]);

  return (
    <span
      ref={hostRef}
      className={["scan", className].filter(Boolean).join(" ")}
      style={aspect ? { aspectRatio: aspect } : undefined}
    >
      {missing ? (
        <span className="scan-missing text-caption">Scan not filed</span>
      ) : (
        <img
          className="scan-image"
          src={src}
          alt={alt}
          width={width}
          height={height}
          loading="lazy"
          decoding="async"
          onError={() => setMissing(true)}
        />
      )}
      {!missing && armed && colours ? (
        <span className="scan-print" data-printed={printed ? "on" : undefined}>
          <HalftoneReveal
            src={src}
            fit="contain"
            mode="mono"
            shape="dot"
            cellSize={2.5}
            angle={45}
            revealRadius={160}
            softness={0.6}
            linger={1.2}
            inkColor={colours.ink}
            paperColor={colours.paper}
            intro={!introRef.current}
          />
        </span>
      ) : null}
      {children}
    </span>
  );
}
