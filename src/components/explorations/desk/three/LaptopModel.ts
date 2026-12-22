import {
  type BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  Group,
  InstancedMesh,
  LinearMipmapLinearFilter,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SphereGeometry,
  SRGBColorSpace,
} from "three";
import { css } from "../css";
import { clamp01, smooth } from "../lib/math";
import { CHIKARA, emblemSvg, INK, percentColor, RICE, svgUrl, SWATCHES } from "../rice/ryoku";
import { fuse, rbox, shadows } from "./kit";

const WIDTH = 2.7;
const DEPTH = 1.86;
const LID = 1.78;

type Run = [text: string, color: string, bold?: boolean];
type Line = Run[] | "rule" | "swatches";

/** The desktop as seen on the 3D laptop: the terminal, printing as you scroll. */
class LaptopScreen {
  readonly texture: CanvasTexture;
  private ctx: CanvasRenderingContext2D;
  private emblem = new Image();
  private painted = -1;
  private lines: { line: Line; title?: string }[] = [];

  constructor() {
    const canvas = document.createElement("canvas");
    canvas.width = 1600;
    canvas.height = 1000;
    this.ctx = canvas.getContext("2d")!;
    this.texture = new CanvasTexture(canvas);
    this.texture.colorSpace = SRGBColorSpace;
    this.texture.minFilter = LinearMipmapLinearFilter;
    this.texture.anisotropy = 16;

    this.lines.push(
      { line: [[RICE.user, INK.bone, true], [" @ ", INK.muted], [RICE.host, INK.bone, true]] },
      { line: [["■ ", INK.red], ["■ ", INK.red], [RICE.tagline, INK.muted]] },
    );
    for (const { title, rows } of RICE.sections) {
      this.lines.push({ line: [] }, { line: "rule", title });
      for (const [key, value] of rows) {
        const percent = /^(.*\()(\d+)(%.*)$/.exec(value);
        this.lines.push({
          line: percent
            ? [[key.padEnd(8), INK.red], [percent[1], INK.text], [percent[2] + "%", percentColor(+percent[2])], [percent[3].slice(1), INK.text]]
            : [[key.padEnd(8), INK.red], [value, INK.text]],
        });
      }
    }
    this.lines.push({ line: [] }, { line: "swatches" });

    const repaint = () => {
      const at = this.painted;
      this.painted = -1;
      this.paint(Math.max(0, at) / this.lines.length);
    };
    this.emblem.onload = repaint;
    this.emblem.src = svgUrl(emblemSvg());
    Promise.all([document.fonts?.load('20px "JetBrains Mono"'), document.fonts?.load('bold 20px "JetBrains Mono"')])
      .then(repaint)
      .catch(() => {});
    this.paint(1);
  }

  /** Show the first part of the output. `progress` runs from 0 to 1. */
  paint(progress: number) {
    const count = Math.round(clamp01(progress) * this.lines.length);
    if (count === this.painted) return;
    this.painted = count;
    const { ctx } = this;

    ctx.fillStyle = css(0x000000);
    ctx.fillRect(0, 0, 1600, 1000);
    this.paintBar();

    // The one window, square-cornered and two pixels of border, as it should be.
    ctx.strokeStyle = INK.bone;
    ctx.lineWidth = 3;
    ctx.strokeRect(28, 74, 1544, 898);

    const left = 470;
    const step = 37.5;
    if (this.emblem.complete && this.emblem.naturalWidth) ctx.drawImage(this.emblem, 66, 262, 350, 350);

    ctx.textBaseline = "alphabetic";
    this.lines.slice(0, count).forEach(({ line, title }, i) => {
      const y = 122 + i * step;
      let x = left;
      const dash = (color: string, width: number) => {
        ctx.fillStyle = color;
        ctx.fillRect(x, y - 9, width, 2.5);
        x += width + 12;
      };
      if (line === "rule") {
        dash(INK.red, 28);
        dash(INK.red, 28);
        ctx.font = 'bold 25px "JetBrains Mono", monospace';
        ctx.fillStyle = INK.bone;
        ctx.fillText(title!, x, y);
        x += ctx.measureText(title!).width + 12;
        dash(INK.line, 396);
        dash(INK.line, 60);
      } else if (line === "swatches") {
        for (const color of SWATCHES) {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(x + 10, y - 9, 10, 0, 7);
          ctx.fill();
          x += 32;
        }
      } else {
        for (const [text, color, bold] of line) {
          ctx.font = `${bold ? "bold " : ""}25px "JetBrains Mono", monospace`;
          ctx.fillStyle = color;
          // Drawn rather than typed: the block isn't in every monospace font.
          if (text === "■ ") ctx.fillRect(x, y - 16, 15, 15);
          else ctx.fillText(text, x, y);
          x += ctx.measureText(text).width;
        }
      }
    });

    const y = 122 + Math.min(count, this.lines.length) * step + 6;
    ctx.fillStyle = INK.prompt;
    ctx.font = 'bold 25px "JetBrains Mono", monospace';
    ctx.fillText("λ", count < this.lines.length ? left : 66, count < this.lines.length ? y : 940);
    ctx.fillStyle = INK.bone;
    ctx.fillRect(count < this.lines.length ? left + 28 : 94, (count < this.lines.length ? y : 940) - 21, 3, 27);
    this.texture.needsUpdate = true;
  }

  private paintBar() {
    const { ctx } = this;
    const notch = (x: number, w: number) => {
      ctx.fillStyle = css(0x17171a);
      ctx.beginPath();
      ctx.roundRect(x, -20, w, 66, 14);
      ctx.fill();
    };
    notch(28, 170);
    notch(690, 220);
    notch(1402, 170);
    ctx.save();
    ctx.translate(48, 10);
    ctx.scale(0.26, 0.26);
    ctx.strokeStyle = INK.bone;
    ctx.lineWidth = 11;
    ctx.stroke(new Path2D(CHIKARA));
    ctx.restore();
    ctx.fillStyle = INK.bone;
    ctx.beginPath();
    ctx.roundRect(96, 16, 34, 14, 7);
    ctx.fill();
    ctx.fillStyle = css(0x55534e);
    for (const x of [148, 170]) {
      ctx.beginPath();
      ctx.arc(x, 23, 6, 0, 7);
      ctx.fill();
    }
    const now = new Date();
    ctx.fillStyle = INK.bone;
    ctx.font = 'bold 22px "JetBrains Mono", monospace';
    ctx.textAlign = "center";
    ctx.fillText(now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }), 800, 31);
    ctx.fillStyle = INK.muted;
    ctx.font = '20px "JetBrains Mono", monospace';
    ctx.fillText("kitty", 1487, 30);
    ctx.textAlign = "left";
  }
}

export class LaptopModel {
  readonly group = new Group();
  readonly screen = new LaptopScreen();
  private lid = new Group();
  private glow: MeshBasicMaterial;

  constructor() {
    const shell = new MeshPhysicalMaterial({ color: 0x232527, roughness: 0.62, clearcoat: 0.12 });
    const deck = new MeshStandardMaterial({ color: 0x1a1b1d, roughness: 0.78 });

    const base = new Mesh(rbox(WIDTH, 0.1, DEPTH, 0.045, 4).translate(0, 0.055, 0), shell);
    const pad = new Mesh(rbox(0.92, 0.012, 0.46, 0.006).translate(0, 0.105, 0.62), deck);
    this.group.add(base, pad);
    this.addKeyboard();

    const red = new MeshStandardMaterial({ color: 0xe2342a, roughness: 0.7 });
    const nub = new SphereGeometry(0.036, 20, 14).scale(1, 0.75, 1).translate(-0.045, 0.142, -0.07);
    const buttons: BufferGeometry[] = [
      rbox(0.28, 0.006, 0.014, 0.003).translate(-0.31, 0.121, 0.345),
      rbox(0.28, 0.006, 0.014, 0.003).translate(0.31, 0.121, 0.345),
    ];
    this.group.add(new Mesh(fuse([nub, ...buttons]), red));
    this.group.add(new Mesh(rbox(0.92, 0.016, 0.085, 0.008).translate(0, 0.108, 0.33), deck));

    this.lid.position.set(0, 0.1, -DEPTH / 2 + 0.05);
    const back = new Mesh(rbox(WIDTH, LID, 0.05, 0.022, 4).translate(0, LID / 2, 0), shell);
    const bezel = new Mesh(new PlaneGeometry(WIDTH - 0.06, LID - 0.06).translate(0, LID / 2, 0.0262), deck);
    this.glow = new MeshBasicMaterial({ map: this.screen.texture, toneMapped: false });
    const panel = new Mesh(new PlaneGeometry(2.5, 1.5625).translate(0, LID / 2 + 0.045, 0.0275), this.glow);
    const hinge = new Mesh(new CylinderGeometry(0.036, 0.036, WIDTH * 0.72, 20).rotateZ(Math.PI / 2), deck);
    this.lid.add(back, bezel, panel, hinge);
    this.group.add(this.lid);

    shadows(this.group);
    panel.castShadow = panel.receiveShadow = false;
    this.setLid(110);
  }

  private addKeyboard() {
    const unit = 0.158;
    const rows: { widths: number[]; depth: number }[] = [
      { widths: Array(16).fill(15 / 16), depth: 0.6 },
      { widths: [...Array(13).fill(1), 2], depth: 1 },
      { widths: [1.5, ...Array(12).fill(1), 1.5], depth: 1 },
      { widths: [1.75, ...Array(11).fill(1), 2.25], depth: 1 },
      { widths: [2.25, ...Array(10).fill(1), 2.75], depth: 1 },
      { widths: [1.1, 1.1, 1, 1, 5.3, 1, 1, 0.9, 0.87, 0.87, 0.86], depth: 1 },
    ];
    const total = rows.reduce((n, r) => n + r.widths.length, 0);
    const keys = new InstancedMesh(
      rbox(0.94, 0.03, 0.94, 0.012, 2),
      new MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 }),
      total,
    );
    const matrix = new Matrix4();
    const dark = new Color(0x2c2e30);
    const accent = new Color(0xe2342a);
    let index = 0;
    let z = -0.68;
    rows.forEach(({ widths, depth }, r) => {
      let x = -(15 * unit) / 2;
      z += (depth * unit) / 2;
      widths.forEach((w, c) => {
        matrix.makeScale(w * unit, 1, depth * unit);
        matrix.setPosition(x + (w * unit) / 2, 0.118, z);
        keys.setMatrixAt(index, matrix);
        keys.setColorAt(index, r === 0 && c === 0 ? accent : dark);
        x += w * unit;
        index++;
      });
      z += (depth * unit) / 2;
    });
    this.group.add(keys);
  }

  /** Lid angle in degrees: 0 is shut, 90 upright. */
  setLid(degrees: number) {
    this.lid.rotation.x = ((90 - degrees) * Math.PI) / 180;
    this.glow.color.setScalar(smooth(18, 70, degrees));
  }
}
