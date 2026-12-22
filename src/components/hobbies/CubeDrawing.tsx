"use client";

import { useEffect, useRef } from "react";

import { readTokens, watchTheme } from "@/lib/tokens";

type Vec3 = [number, number, number];

type Face = {
  corners: [Vec3, Vec3, Vec3, Vec3];
  normal: Vec3;
  tone: 0 | 1 | 2;
};

/* The six faces of a unit cube, each wound consistently so the projection can
   be filled as a quad. Tone distinguishes the three axes, nothing else. */
const FACES: Face[] = [
  { corners: [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], normal: [0, 0, 1], tone: 0 },
  { corners: [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]], normal: [0, 0, -1], tone: 2 },
  { corners: [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]], normal: [1, 0, 0], tone: 1 },
  { corners: [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]], normal: [-1, 0, 0], tone: 1 },
  { corners: [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]], normal: [0, 1, 0], tone: 2 },
  { corners: [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]], normal: [0, -1, 0], tone: 0 },
];

/* Faces are washes of the site's own ink at three strengths, so the cube reads
   as a drawing in either theme rather than as a coloured object. The edges are
   the ink and the grid one step softer, which keeps the hierarchy edge > grid >
   face in both themes.

   Paper needs a wider spread of the same ink, and it needs the order inverted:
   on dark the ink is the light, so the face that takes the most wash is the
   lit one; on paper the ink is the shadow, so the same face takes the least.
   The cube is then lit from above in both themes. Measured lightness steps
   stay at or above the dark theme's in both directions. */
const COLOUR_TOKENS = ["--text-ink", "--text-muted", "--bg-canvas", "--page-hue"] as const;
const IDLE_SPEED = 0.075; // radians per second, slow enough to read as an object
const WASH_DARK = [0.06, 0.16, 0.3] as const;
const WASH_PAPER = [0.39, 0.23, 0.04] as const;

const PITCH = 0.46;
const QUARTER = Math.PI / 2;

function facing(normal: Vec3, yaw: number, pitch: number) {
  const z1 = normal[0] * Math.sin(yaw) + normal[2] * Math.cos(yaw);
  return normal[1] * Math.sin(pitch) + z1 * Math.cos(pitch) > 0.0001;
}

function project(p: Vec3, yaw: number, pitch: number, scale: number, cx: number, cy: number) {
  const cyaw = Math.cos(yaw);
  const syaw = Math.sin(yaw);
  const x1 = p[0] * cyaw - p[2] * syaw;
  const z1 = p[0] * syaw + p[2] * cyaw;
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const y2 = p[1] * cp - z1 * sp;
  const z2 = p[1] * sp + z1 * cp;
  return { x: cx + x1 * scale, y: cy - y2 * scale, z: z2 };
}

/**
 * A Rubik's cube as an axonometric drawing: six faces, three tones, a 3x3 grid
 * on each. It turns slowly on its own, turns under a drag, and takes a quarter
 * turn from the button so the object is reachable from the keyboard too.
 */
export function CubeDrawing() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrapper = wrapperRef.current;
    if (!canvas || !wrapper) return;

    const context = canvas.getContext("2d");
    if (!context) return;

    let colours = readTokens(COLOUR_TOKENS, "transparent", canvas);

    /** Paper carries a warm near-white surface; dark a tinted near-black. */
    const lightSurface = (hex: string) => {
      const value = hex.replace("#", "");
      const full = value.length === 3 ? value.split("").map((c) => c + c).join("") : value;
      if (full.length < 6) return false;
      const r = parseInt(full.slice(0, 2), 16);
      const g = parseInt(full.slice(2, 4), 16);
      const b = parseInt(full.slice(4, 6), 16);
      return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.5;
    };

    let wash: readonly number[] = WASH_DARK;
    const retone = () => {
      wash = lightSurface(colours[2]) ? WASH_PAPER : WASH_DARK;
    };
    let width = 0;
    let height = 0;
    let dpr = 1;

    let yaw = -0.62;
    let target: number | null = null;
    let dragging = false;
    let lastX = 0;
    let visible = true;
    let reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let previous = performance.now();

    const resize = () => {
      const rect = wrapper.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };

    const draw = () => {
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.clearRect(0, 0, width, height);
      const scale = Math.min(width, height) * 0.31;
      const cx = width / 2;
      const cy = height / 2;

      const projected = FACES.filter((face) => facing(face.normal, yaw, PITCH))
        .map((face) => {
          const points = face.corners.map((corner) => project(corner, yaw, PITCH, scale, cx, cy));
          const depth = points.reduce((total, p) => total + p.z, 0) / 4;
          return { face, points, depth };
        })
        .sort((a, b) => a.depth - b.depth);

      for (const { face, points } of projected) {
        context.beginPath();
        context.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < 4; i += 1) context.lineTo(points[i].x, points[i].y);
        context.closePath();
        context.fillStyle = colours[0];
        context.globalAlpha = wash[face.tone];
        context.fill();
        context.globalAlpha = 1;

        // The 3x3 grid of a cube face, drawn between opposite edges.
        const at = (u: number, v: number) => {
          const top = {
            x: points[0].x + (points[1].x - points[0].x) * u,
            y: points[0].y + (points[1].y - points[0].y) * u,
          };
          const bottom = {
            x: points[3].x + (points[2].x - points[3].x) * u,
            y: points[3].y + (points[2].y - points[3].y) * u,
          };
          return {
            x: top.x + (bottom.x - top.x) * v,
            y: top.y + (bottom.y - top.y) * v,
          };
        };

        context.strokeStyle = colours[1];
        context.lineWidth = 1;
        for (const k of [1 / 3, 2 / 3]) {
          const a = at(k, 0);
          const b = at(k, 1);
          context.beginPath();
          context.moveTo(a.x, a.y);
          context.lineTo(b.x, b.y);
          context.stroke();
          const c = at(0, k);
          const d = at(1, k);
          context.beginPath();
          context.moveTo(c.x, c.y);
          context.lineTo(d.x, d.y);
          context.stroke();
        }

        context.strokeStyle = colours[3];
        context.lineWidth = 1.5;
        context.beginPath();
        context.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < 4; i += 1) context.lineTo(points[i].x, points[i].y);
        context.closePath();
        context.stroke();
      }
    };

    /* The drawing turns on its own when it is on screen and the tab is in
       front, and stops the moment either is untrue. An off-screen object owes
       the machine nothing, and a background tab owes it less. */
    const spinning = () => visible && !reduced && document.visibilityState === "visible";

    const tick = (now: number) => {
      frame = 0;
      const dt = Math.min(0.05, (now - previous) / 1000);
      previous = now;

      if (target === null && !dragging && spinning()) yaw += IDLE_SPEED * dt;

      if (target !== null) {
        const step = QUARTER * Math.min(1, dt / 0.09);
        if (Math.abs(target - yaw) <= step) {
          yaw = target;
          target = null;
        } else {
          yaw += Math.sign(target - yaw) * step;
        }
      }

      if (visible) draw();
      if (target !== null || dragging || spinning()) frame = requestAnimationFrame(tick);
    };

    const wake = () => {
      if (frame) return;
      previous = performance.now();
      frame = requestAnimationFrame(tick);
    };

    const onPointerDown = (event: PointerEvent) => {
      dragging = true;
      lastX = event.clientX;
      target = null;
      canvas.setPointerCapture(event.pointerId);
      canvas.style.cursor = "grabbing";
      wake();
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!dragging) return;
      yaw += (event.clientX - lastX) * 0.012;
      lastX = event.clientX;
      wake();
    };

    const endDrag = (event: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      draw();
      canvas.style.cursor = "grab";
      if (canvas.hasPointerCapture(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }
    };

    const quarterTurn = () => {
      const from = target ?? yaw;
      target = from + QUARTER;
      if (reduced) {
        yaw = target;
        target = null;
        draw();
        return;
      }
      wake();
    };

    const button = buttonRef.current;

    const resizeObserver = new ResizeObserver(() => {
      resize();
      draw();
    });
    resizeObserver.observe(wrapper);

    const intersection = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) visible = entry.isIntersecting;
        // arriving on screen starts the turn; leaving it parks the loop
        if (visible) {
          wake();
        } else {
          cancelAnimationFrame(frame);
          frame = 0;
        }
      },
      { rootMargin: "80px" }
    );
    intersection.observe(wrapper);

    const onVisibility = () => {
      if (document.visibilityState === "visible") wake();
    };
    document.addEventListener("visibilitychange", onVisibility);

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    retone();
    const onMotionChange = () => {
      reduced = motionQuery.matches;
      if (reduced) {
        target = null;
        draw();
      }
    };
    motionQuery.addEventListener("change", onMotionChange);

    retone();
    const unwatch = watchTheme(() => {
      colours = readTokens(COLOUR_TOKENS, "transparent", canvas);
      retone();
      draw();
    });

    canvas.style.cursor = "grab";
    canvas.style.touchAction = "pan-y";
    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);
    button?.addEventListener("click", quarterTurn);

    resize();
    draw();

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersection.disconnect();
      motionQuery.removeEventListener("change", onMotionChange);
      document.removeEventListener("visibilitychange", onVisibility);
      unwatch();
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", endDrag);
      canvas.removeEventListener("pointercancel", endDrag);
      button?.removeEventListener("click", quarterTurn);
    };
  }, []);

  return (
    <div className="flex h-full flex-col">
      <div ref={wrapperRef} className="relative min-h-0 flex-1">
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          data-cursor="grab"
          className="block h-full w-full touch-pan-y select-none"
        />
      </div>
      <div className="mt-4 flex items-center justify-between gap-4">
        <p className="text-caption text-ink-muted">
          Drag it, or take a quarter turn.
        </p>
        <button
          ref={buttonRef}
          type="button"
          className="page-edge-hover inline-flex min-h-11 items-center rounded-card border border-rule-strong px-4 py-2 text-small text-ink-secondary transition-colors hover:text-ink"
        >
          Quarter turn
        </button>
      </div>
    </div>
  );
}
