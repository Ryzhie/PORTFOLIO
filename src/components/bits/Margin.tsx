"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useMedia, usePrefs } from "../interaction/prefs";
import "./Margin.css";

/* ─────────────────────────────────────────────────────────────────────────
   The margin creature.

   A cloud body with three light strands pulled through it. It lives in the
   empty gutter outside the page column, which is the one region of the page
   that provably holds no link, button or line of text — so it can never
   cover anything, at any width, in either theme. Where there is no gutter
   (anything under ~1340px, every phone, every tablet) it does not exist.

   It drifts in short bursts and stops. Idle means idle: the frame loop runs
   only while it is actually moving, held, dizzy, or drifting — never at rest,
   never while the tab is hidden. DPR is capped at 2.
   ───────────────────────────────────────────────────────────────────────── */

const KEY = "ryzhe:margin";
const R = 20; // body radius, px
const PAD = 8; // clearance between body and the column edge / viewport edge
const SILL = 64; // sticky header height, re-measured on resize
const LANE = 80; // gutter narrower than this cannot hold it
const GIVE = 0.62; // restitution off a wall
const HARD = 640; // px/s impact that rings its bell
const STILL = 26; // px/s under which it is at rest
const DIZZY = 1150; // ms
const LINE_HOLD = 2800; // ms

type Beat = "grab" | "drop" | "throw" | "hit" | "back";

const LINES: Record<Beat, string> = {
  grab: "Careful.",
  drop: "That was a drop.",
  throw: "Fine.",
  hit: "That was the edge.",
  back: "Still here.",
};

/** The page column is centred, so its margin is the space the creature owns. */
const gutter = () => {
  const w = document.documentElement.clientWidth;
  const declared =
    parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--container-page")) || 1180;
  return Math.max(0, (w - Math.min(declared, w)) / 2);
};

type Palette = { signal: string; data: string; ink: string; light: string; dark: boolean; key: string };

/** The theme of the surface the creature is standing over, not the page's. */
function surfaceTheme(x: number, y: number) {
  let el = document.elementFromPoint(x, y);
  while (el) {
    const theme = (el as HTMLElement).dataset.theme;
    if (theme) return theme;
    el = el.parentElement;
  }
  return document.documentElement.dataset.theme ?? "dark";
}

function palette(x: number, y: number): Palette {
  const cs = getComputedStyle(document.documentElement);
  const chan = (name: string) => {
    const h = cs.getPropertyValue(name).trim().replace(/^#/, "");
    const n = parseInt(h.length === 6 ? h : "888888", 16);
    return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
  };
  const dark = surfaceTheme(x, y) !== "paper";
  return {
    signal: chan("--color-signal"),
    data: chan("--accent-data"),
    ink: chan("--text-ink"),
    light: chan("--bg-canvas"),
    dark,
    key: `${chan("--color-signal")}|${chan("--accent-data")}|${dark}`,
  };
}

export function Margin() {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lineRef = useRef<HTMLParagraphElement>(null);
  const fine = useMedia("(pointer: fine) and (hover: hover)");
  const reduced = useMedia("(prefers-reduced-motion: reduce)");
  const { calm } = usePrefs();
  const [kept, setKept] = useState(false);
  const [g, setG] = useState(0);
  const [live, setLive] = useState(false);
  const [beat, setBeat] = useState<string | null>(null);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(KEY) === "1") return;
    } catch {
      // storage blocked: the creature is free to appear
    }
    setKept(true);
  }, []);

  const room = g >= LANE;
  const active = kept && fine && !reduced && !calm && room;

  useEffect(() => {
    if (!kept) return;
    const measure = () => setG(gutter());
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [kept]);

  useEffect(() => {
    if (!active) return;
    const host = hostRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!host || !canvas || !ctx) return; // the still poster stands in

    let w = 0;
    let h = 0;
    let dpr = 1;
    let pal = palette(0, 0);
    let raf = 0;
    let lineTimer = 0;
    let minX = 0;
    let maxX = 0;
    let minY = 0;
    let maxY = 0;

    const s = {
      x: 0,
      y: 0,
      ang: 0,
      sq: 0,
      vx: 0,
      vy: 0,
      tx: 0,
      ty: 0,
      trail: [] as number[],
      held: false,
      mode: "rest" as "rest" | "hold" | "fly" | "dizzy" | "drift",
      dizzy: 0,
      notice: 0,
      near: false,
      wake: 0,
      goal: null as null | { x0: number; y0: number; x1: number; y1: number; t0: number; dur: number },
      taps: [] as number[],
    };

    const place = () => {
      const el = lineRef.current;
      if (el) el.style.transform = `translate3d(0,${Math.round(s.y + R + 8)}px,0)`;
    };

    const say = (key: Beat) => {
      setBeat(LINES[key]);
      place();
      window.clearTimeout(lineTimer);
      lineTimer = window.setTimeout(() => setBeat(null), LINE_HOLD);
    };

    let seen = "";
    const mark = () => {
      const mode = s.held ? "hold" : s.mode;
      if (mode !== seen) {
        seen = mode;
        host.dataset.mode = mode;
      }
    };

    const resize = () => {
      w = document.documentElement.clientWidth;
      h = window.innerHeight;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      /* one lane only: the gutter left of the page column */
      minX = PAD + R;
      maxX = Math.max(minX, gutter() - PAD - R);
      minY = (document.querySelector("header")?.offsetHeight ?? SILL) + PAD + R;
      maxY = h - 96 - R;
      s.x = Math.min(Math.max(s.x, minX), maxX);
      s.y = Math.min(Math.max(s.y, minY), maxY);
      place();
    };

    /* ── drawing ──────────────────────────────────────────────────────── */

    const cloud = (t: number, wob: number) => {
      ctx.beginPath();
      const n = 44;
      for (let i = 0; i <= n; i += 1) {
        const a = (i / n) * Math.PI * 2;
        const k =
          1 +
          0.085 * Math.sin(3 * a + t * 1.9) +
          0.055 * Math.sin(5 * a - t * 1.4) +
          wob * Math.sin(7 * a + t * 9);
        const px = Math.cos(a) * k;
        const py = Math.sin(a) * k;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    };

    const paint = (now: number) => {
      const t = now / 1000;
      const dizzy = now < s.dizzy;
      const wob =
        (dizzy ? 0.1 * Math.sin(now / 38) : 0) +
        (now < s.notice ? 0.06 * Math.sin(now / 24) : 0);

      ctx.clearRect(0, 0, w, h);

      const n = s.trail.length / 2;
      if (n > 1) {
        if (pal.dark) ctx.globalCompositeOperation = "lighter";
        for (let pass = 0; pass < 2; pass += 1) {
          for (let i = 1; i < n; i += 1) {
            const k = (i / n) * (i / n);
            ctx.strokeStyle = `rgba(${pass ? pal.data : pal.signal},${(pass ? 0.7 : 0.18) * k})`;
            ctx.lineWidth = (pass ? 1.6 : 8) * (i / n);
            ctx.beginPath();
            ctx.moveTo(s.trail[(i - 1) * 2], s.trail[(i - 1) * 2 + 1]);
            ctx.lineTo(s.trail[i * 2], s.trail[i * 2 + 1]);
            ctx.stroke();
          }
        }
        ctx.globalCompositeOperation = "source-over";
      }

      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.ang);
      ctx.scale(1 + s.sq, 1 - s.sq);
      ctx.scale(R, R);

      const halo = ctx.createRadialGradient(0, 0, 0.62, 0, 0, 2.2);
      halo.addColorStop(0, `rgba(${pal.signal},${pal.dark ? 0.16 : 0.07})`);
      halo.addColorStop(1, `rgba(${pal.signal},0)`);
      cloud(t, wob);
      ctx.fillStyle = halo;
      ctx.fill();

      /* glass, not a balloon: the edge carries the light and the middle lets
         the page through, which is the only way a soft body survives on a
         page already full of hairlines */
      const fill = ctx.createRadialGradient(-0.3, -0.34, 0.02, 0, 0, 1.02);
      fill.addColorStop(0, `rgba(${pal.signal},${pal.dark ? 0.3 : 0.18})`);
      fill.addColorStop(0.62, `rgba(${pal.signal},${pal.dark ? 0.34 : 0.26})`);
      fill.addColorStop(1, `rgba(${pal.signal},${pal.dark ? 0.55 : 0.42})`);
      cloud(t, wob);
      ctx.fillStyle = fill;
      ctx.fill();

      ctx.save();
      cloud(t, wob);
      ctx.clip();
      ctx.lineWidth = 0.042;
      ctx.lineCap = "round";
      for (let j = 0; j < 3; j += 1) {
        ctx.beginPath();
        for (let i = 0; i <= 24; i += 1) {
          const px = -1.15 + (i / 24) * 2.3;
          const py =
            0.42 * Math.sin(px * 2.3 + t * (dizzy ? 5.5 : 1.7) + j * 1.9) * (0.9 - 0.16 * j);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = `rgba(${j === 1 ? pal.signal : pal.data},${0.8 - j * 0.14})`;
        ctx.stroke();
      }
      /* the one highlight that makes it read as a solid */
      const spec = ctx.createRadialGradient(-0.42, -0.44, 0.01, -0.42, -0.44, 0.36);
      spec.addColorStop(0, `rgba(${pal.dark ? pal.ink : pal.light},${pal.dark ? 0.55 : 0.6})`);
      spec.addColorStop(1, `rgba(${pal.dark ? pal.ink : pal.light},0)`);
      ctx.fillStyle = spec;
      ctx.fillRect(-1.2, -1.2, 2.4, 2.4);
      ctx.restore();

      cloud(t, wob);
      ctx.lineWidth = 0.07;
      ctx.strokeStyle = `rgba(${pal.signal},${pal.dark ? 0.85 : 0.7})`;
      ctx.stroke();
      ctx.restore();

      if (dizzy) {
        const left = (s.dizzy - now) / DIZZY;
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = `rgba(${pal.data},${0.75 * left})`;
        for (let j = 0; j < 3; j += 1) {
          const a = t * 7 + (j * Math.PI * 2) / 3;
          ctx.beginPath();
          ctx.arc(s.x, s.y, R * 1.42 + j, a, a + 0.9);
          ctx.stroke();
        }
      }
    };

    /* ── the frame loop ───────────────────────────────────────────────── */

    const step = (now: number, dt: number): boolean => {
      const px = s.x;
      const py = s.y;

      if (now < s.dizzy) s.mode = "dizzy";
      else if (s.mode === "dizzy") {
        s.mode = "rest";
        s.wake = now + 5200 + Math.random() * 4200;
        say("back");
      }

      if (!s.held && s.mode === "rest" && now > s.wake) {
        const x1 = minX + Math.random() * Math.max(1, maxX - minX);
        const y1 = Math.min(
          maxY,
          Math.max(minY, s.y + (Math.random() - 0.5) * 420)
        );
        const dur = 1100 + Math.hypot(x1 - s.x, y1 - s.y) * 3.4;
        s.goal = { x0: s.x, y0: s.y, x1, y1, t0: now, dur };
        s.mode = "drift";
      }

      if (s.held) {
        s.vx += ((s.tx - s.x) * 220 - s.vx * 24) * dt;
        s.vy += ((s.ty - s.y) * 220 - s.vy * 24) * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
      } else if (s.mode === "drift" && s.goal) {
        const { x0, y0, x1, y1, t0, dur } = s.goal;
        const p = Math.min(1, (now - t0) / dur);
        const e = p < 0.5 ? 2 * p * p : 1 - ((-2 * p + 2) ** 2) / 2;
        s.x = x0 + (x1 - x0) * e;
        s.y = y0 + (y1 - y0) * e + Math.sin(p * Math.PI * 2) * 5;
        if (p >= 1) {
          s.goal = null;
          s.mode = "rest";
          s.trail.length = 0;
          s.wake = now + 5600 + Math.random() * 4400;
        }
      } else if (s.mode === "fly" || s.mode === "dizzy") {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        const damp = Math.exp(-(s.mode === "dizzy" ? 4 : 1.6) * dt);
        s.vx *= damp;
        s.vy *= damp;

        let hit = 0;
        if (s.x < minX) {
          s.x = minX;
          hit = Math.max(hit, -s.vx);
          s.vx = -s.vx * GIVE;
        } else if (s.x > maxX) {
          s.x = maxX;
          hit = Math.max(hit, s.vx);
          s.vx = -s.vx * GIVE;
        }
        if (s.y < minY) {
          s.y = minY;
          hit = Math.max(hit, -s.vy);
          s.vy = -s.vy * GIVE;
        } else if (s.y > maxY) {
          s.y = maxY;
          hit = Math.max(hit, s.vy);
          s.vy = -s.vy * GIVE;
        }
        if (hit > 0) {
          s.sq = -Math.min(0.3, hit / 2400);
          if (hit > HARD && now > s.dizzy) {
            s.dizzy = now + DIZZY;
            s.vx *= 0.25;
            s.vy *= 0.25;
            say("hit");
          }
        }
      }

      s.sq *= Math.exp(-6 * dt);
      const vx = (s.x - px) / dt;
      const vy = (s.y - py) / dt;
      const speed = Math.hypot(vx, vy);
      if (speed > 40) s.ang = Math.atan2(vy, vx);

      if (speed > 60) {
        s.trail.push(s.x, s.y);
        if (s.trail.length > 44) s.trail.splice(0, 2);
      } else if (s.trail.length > 2) {
        s.trail.splice(0, 2);
      }

      if (!s.held && s.mode === "fly" && speed < STILL) {
        s.mode = "rest";
        s.vx = 0;
        s.vy = 0;
        s.trail.length = 0;
        s.sq = 0;
        s.wake = now + 5600 + Math.random() * 4400;
      }

      place();
      mark();
      if (s.mode === "rest" && !s.held) refresh();
      return (
        s.held ||
        s.mode === "fly" ||
        s.mode === "drift" ||
        now < s.dizzy ||
        now < s.notice
      );
    };

    let last = performance.now();

    const frame = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, Math.max(0.008, (now - last) / 1000));
      last = now;
      const alive = step(now, dt);
      paint(now);
      if (alive && !document.hidden) raf = requestAnimationFrame(frame);
      else if (!alive) raf = 0;
    };

    const kick = () => {
      if (!raf && !document.hidden) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };

    /* ── picking it up ────────────────────────────────────────────────── */

    const onBody = (x: number, y: number) =>
      (x - s.x) * (x - s.x) + (y - s.y) * (y - s.y) < (R * 1.3) ** 2;

    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !onBody(e.clientX, e.clientY)) return;
      e.preventDefault();
      s.held = true;
      s.mode = "hold";
      s.goal = null;
      s.taps = [];
      s.tx = e.clientX;
      s.ty = e.clientY;
      say("grab");
      kick();
    };

    const onMove = (e: PointerEvent) => {
      if (!s.held) {
        /* the only hint that it can be picked up: it feels you coming */
        const now = performance.now();
        const near =
          (e.clientX - s.x) * (e.clientX - s.x) + (e.clientY - s.y) * (e.clientY - s.y) < 96 * 96;
        if (near && !s.near && now > s.notice) {
          s.notice = now + 560;
          kick();
        }
        s.near = near;
        return;
      }
      s.tx = Math.min(maxX, Math.max(minX, e.clientX));
      s.ty = Math.min(maxY, Math.max(minY, e.clientY));
      s.taps.push(e.clientX, e.clientY, e.timeStamp);
      if (s.taps.length > 30) s.taps.splice(0, 3);
    };

    const release = (e: PointerEvent) => {
      if (!s.held) return;
      s.held = false;
      let vx = 0;
      let vy = 0;
      const taps = s.taps;
      if (taps.length >= 3) {
        /* the oldest sample inside the last tenth of a second: a flick reads as
           one gesture, not as the gap between its final two events */
        let i = taps.length - 3;
        for (let j = 0; j < taps.length; j += 3) {
          if (e.timeStamp - taps[j + 2] <= 100) {
            i = j;
            break;
          }
        }
        const span = Math.max(1, e.timeStamp - taps[i + 2]) / 1000;
        vx = (e.clientX - taps[i]) / span;
        vy = (e.clientY - taps[i + 1]) / span;
      }
      const speed = Math.hypot(vx, vy);
      const cap = speed > 2400 ? 2400 / speed : 1;
      s.vx = vx * cap;
      s.vy = vy * cap;
      s.mode = "fly";
      s.sq = Math.min(0.28, (speed * cap) / 3000);
      s.taps = [];
      if (speed > 380) say("throw");
      else say("drop");
      kick();
    };

    const onVisibility = () => {
      if (document.hidden) {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
      } else if (s.mode !== "rest" || s.held) kick();
      else paint(performance.now());
    };

    const refresh = () => {
      const next = palette(s.x, s.y);
      if (next.key === pal.key) return;
      pal = next;
      paint(performance.now());
    };
    let scrollAt = 0;
    const onScroll = () => {
      const now = performance.now();
      if (now - scrollAt < 140) return;
      scrollAt = now;
      refresh();
    };

    const themeWatch = new MutationObserver(refresh);
    themeWatch.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
      subtree: true,
    });

    resize();
    s.x = (minX + maxX) / 2;
    s.y = Math.min(maxY, Math.max(minY, window.innerHeight * 0.38));
    place();
    pal = palette(s.x, s.y);
    paint(performance.now());
    setLive(true);
    s.wake = performance.now() + 4200 + Math.random() * 3000;

    window.addEventListener("pointerdown", onDown, true);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    window.addEventListener("resize", resize);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    kick();

    return () => {
      themeWatch.disconnect();
      window.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVisibility);
      window.clearTimeout(lineTimer);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [active]);

  const dismiss = () => {
    try {
      window.localStorage.setItem(KEY, "1");
    } catch {
      // storage blocked: it stays hidden for this page view only
    }
    setKept(false);
  };

  if (!active) return null;

  const style = { "--mq-g": `${g}px`, "--mq-w": `${Math.max(0, g - 16)}px` } as CSSProperties;

  return (
    <div className="mq" ref={hostRef} style={style} data-live={live ? "1" : "0"}>
      {!live && (
        <svg className="mq-poster" viewBox="0 0 40 40" aria-hidden="true" focusable="false">
          <defs>
            <radialGradient id="mq-fill" cx="0.36" cy="0.34" r="0.8">
              <stop offset="0" stopColor="var(--color-signal)" stopOpacity="0.5" />
              <stop offset="1" stopColor="var(--color-signal)" stopOpacity="0.08" />
            </radialGradient>
          </defs>
          <path
            d="M20 3.4c4.6 0 8.4 1.9 9.9 5.4 3.6.9 5.9 3.9 5.9 7.6 0 3.9-2.6 7-6.4 7.7-1.6 4.6-4.9 7.1-9.4 7.1s-7.8-2.5-9.4-7.1C6.8 23.4 4.2 20.3 4.2 16.4c0-3.7 2.3-6.7 5.9-7.6 1.5-3.5 5.3-5.4 9.9-5.4z"
            fill="url(#mq-fill)"
            stroke="var(--color-signal)"
            strokeOpacity="0.5"
            strokeWidth="0.6"
          />
          <path
            d="M9 17.4c3.4-2.6 7.6-3.9 11-2.4 3.2 1.4 6.6.9 10-1.6"
            fill="none"
            stroke="var(--accent-data)"
            strokeOpacity="0.75"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
          <path
            d="M10 22c3.2.6 6.2-1.1 9.4-1.9 3-.8 6.2.1 9.2-1.4"
            fill="none"
            stroke="var(--color-signal)"
            strokeOpacity="0.6"
            strokeWidth="0.9"
            strokeLinecap="round"
          />
        </svg>
      )}
      <canvas ref={canvasRef} className="mq-canvas" aria-hidden="true" />
      <p
        className="mq-line text-caption text-ink-muted"
        ref={lineRef}
        aria-hidden="true"
        data-on={beat ? "1" : "0"}
      >
        {beat}
      </p>
      <button
        type="button"
        className="mq-close text-caption"
        onClick={dismiss}
        aria-label="Dismiss the mascot"
      >
        <span aria-hidden="true">×</span>
      </button>
    </div>
  );
}
