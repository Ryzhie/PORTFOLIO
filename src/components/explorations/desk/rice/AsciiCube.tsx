import { useEffect, useRef } from "react";
import { css } from "../css";

const FACES: [char: string, color: string, axis: number, sign: number][] = [
  ["#", css(0xf3ede1), 1, 1],
  ["$", css(0xe2342a), 0, 1],
  ["%", css(0x7fbf6a), 2, 1],
  ["@", css(0xd9a441), 1, -1],
  ["&", css(0xeca75b), 0, -1],
  ["*", css(0x8aa9cc), 2, -1],
];

/** A cube made of text. `at` is read when the panel is laid out. */
export function AsciiCube({ at }: { at: { current: number } }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current!;
    const ctx = el.getContext("2d")!;
    const ratio = Math.min(2, window.devicePixelRatio);
    const cw = 8;
    const ch = 15;
    let columns = 0;
    let rows = 0;

    const draw = () => {
      if (!columns || !rows) return;
      const yaw = 0.7 + at.current * 3.2;
      const pitch = 0.55 + at.current * 1.1;
      const [sy, cy, sp, cp] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)];
      const depth = new Float32Array(columns * rows);
      const cells = new Array<{ char: string; color: string; light: number } | undefined>(columns * rows);
      const size = Math.min(columns * cw, rows * ch) * 0.295;

      for (const [char, color, axis, sign] of FACES) {
        for (let u = -1; u <= 1.001; u += 0.045) {
          for (let v = -1; v <= 1.001; v += 0.045) {
            const p = [0, 0, 0];
            p[axis] = sign;
            p[(axis + 1) % 3] = u;
            p[(axis + 2) % 3] = v;
            const x = p[0] * cy + p[2] * sy;
            const z0 = -p[0] * sy + p[2] * cy;
            const y = p[1] * cp - z0 * sp;
            const z = p[1] * sp + z0 * cp;
            const near = 1 / (5 - z);
            const column = Math.floor(columns / 2 + (x * near * 5 * size) / cw);
            const row = Math.floor(rows / 2 - (y * near * 5 * size) / ch);
            const i = row * columns + column;
            if (column < 0 || column >= columns || row < 0 || row >= rows || near <= depth[i]) continue;
            depth[i] = near;
            // The gaps between stickers.
            const gap = [u, v].some((n) => Math.abs(Math.abs(n) - 0.34) < 0.045 || Math.abs(n) > 0.96);
            const n = [0, 0, 0];
            n[axis] = sign;
            const facing = n[1] * sp + (-n[0] * sy + n[2] * cy) * cp;
            cells[i] = { char: gap ? "·" : char, color: gap ? css(0x5a554c) : color, light: 0.45 + Math.max(0, facing) * 0.55 };
          }
        }
      }

      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, el.clientWidth, el.clientHeight);
      ctx.font = 'bold 14px "JetBrains Mono", monospace';
      ctx.textBaseline = "top";
      cells.forEach((cell, i) => {
        if (!cell) return;
        ctx.globalAlpha = cell.light;
        ctx.fillStyle = cell.color;
        ctx.fillText(cell.char, (i % columns) * cw, Math.floor(i / columns) * ch);
      });
      ctx.globalAlpha = 1;
    };

    const resize = new ResizeObserver(() => {
      columns = Math.floor(el.clientWidth / cw);
      rows = Math.floor(el.clientHeight / ch);
      el.width = el.clientWidth * ratio;
      el.height = el.clientHeight * ratio;
      draw();
    });
    resize.observe(el);
    return () => resize.disconnect();
  }, [at]);

  return <canvas ref={canvas} className="absolute inset-2 size-full" role="img" aria-label="A Rubik’s cube drawn in text" />;
}
