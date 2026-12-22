import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { css } from "../css";
import { cn } from "../cn";
import { ARTEFACTS } from "../content";
import type { ArtefactId } from "../types";
import { AsciiCube } from "./AsciiCube";
import { DitherWallpaper } from "./DitherWallpaper";
import { useLiveVitals } from "./live";
import { CHIKARA, INK, RICE } from "./ryoku";
import { current } from "./vitals";
import { Terminal } from "./Terminal";

const WORKSPACES = ["Terminal", "Files", "Desktop"];

interface RiceBoxProps {
  /** Leave the desktop and open another artefact. */
  onOpen: (id: ArtefactId) => void;
  onExit: () => void;
}

/** The RYOKU desktop: three workspaces side by side, which slide past as you scroll. */
export function RiceBox({ onOpen, onExit }: RiceBoxProps) {
  const panel = useRef<HTMLDivElement>(null);
  const wall = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const wallpaper = useRef<DitherWallpaper | null>(null);
  /** Position along the strip, in workspaces. Read by anything that moves with it. */
  const at = useRef(0);
  const goal = useRef<number | null>(null);
  const [workspace, setWorkspace] = useState(0);
  useLiveVitals(panel);

  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const paper = (wallpaper.current = new DitherWallpaper(wall.current!, still));
    const el = strip.current!;
    let request = 0;
    let last = performance.now();

    const onScroll = () => {
      const next = el.scrollLeft / Math.max(1, el.clientWidth);
      at.current = next;
      paper.setScroll(next);
      setWorkspace(Math.round(next));
    };

    const tick = (now: number) => {
      const target = goal.current;
      if (target === null) {
        request = 0;
        return;
      }
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      el.style.scrollSnapType = "none";
      const left = still ? target : el.scrollLeft + (target - el.scrollLeft) * (1 - Math.exp(-dt * 11));
      el.scrollLeft = left;
      if (still || Math.abs(target - left) < 1) {
        el.scrollLeft = target;
        el.style.scrollSnapType = "";
        goal.current = null;
        request = 0;
        return;
      }
      request = requestAnimationFrame(tick);
    };

    const settle = () => {
      if (goal.current === null) {
        if (!still) goal.current = Math.round(el.scrollLeft / el.clientWidth) * el.clientWidth;
        else goal.current = Math.round(el.scrollLeft / el.clientWidth) * el.clientWidth;
      }
      if (!request) {
        last = performance.now();
        request = requestAnimationFrame(tick);
      }
    };

    // A wheel moves the strip directly, then it settles on the nearest workspace.
    const onWheel = (e: WheelEvent) => {
      const inner = (e.target as Element).closest<HTMLElement>("[data-scrolls]");
      const vertical = Math.abs(e.deltaY) >= Math.abs(e.deltaX);
      if (inner && vertical) {
        const room = inner.scrollHeight - inner.clientHeight;
        const canScroll = e.deltaY > 0 ? inner.scrollTop < room - 1 : inner.scrollTop > 1;
        if (canScroll) return;
      }
      e.preventDefault();
      const lines = e.deltaMode === 1 ? 32 : 1;
      const delta = (vertical ? e.deltaY : e.deltaX) * lines;
      const from = goal.current ?? el.scrollLeft;
      goal.current = Math.min(el.scrollWidth - el.clientWidth, Math.max(0, from + delta * 1.3));
      if (still) {
        el.scrollLeft = goal.current;
        goal.current = null;
      } else if (!request) {
        last = performance.now();
        request = requestAnimationFrame(tick);
      }
    };

    el.addEventListener("scroll", onScroll, { passive: true });
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      cancelAnimationFrame(request);
      el.removeEventListener("scroll", onScroll);
      el.removeEventListener("wheel", onWheel);
      paper.dispose();
    };
  }, []);

  const goTo = useCallback((index: number) => {
    const el = strip.current!;
    goal.current = index * el.clientWidth;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still) {
      el.scrollLeft = goal.current;
      goal.current = null;
    } else {
      el.style.scrollSnapType = "none";
      el.scrollTo({ left: goal.current, behavior: "smooth" });
      goal.current = null;
    }
  }, []);

  return (
    <div
      ref={panel}
      className="absolute inset-0 overflow-hidden font-mono text-caption"
      style={{ color: INK.text, backgroundColor: css(0x000000) }}
    >
      <div ref={wall} className="absolute inset-0" />
      <Tide />

      <div
        ref={strip}
        className="absolute inset-0 flex snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-contain pt-8 sm:pt-8"
        style={{ scrollbarWidth: "none" }}
      >
        <Workspace name={WORKSPACES[0]}>
          <Window active={workspace === 0} className="w-full md:w-2/3">
            <Terminal onOpen={onOpen} onExit={onExit} />
          </Window>
        </Workspace>

        <Workspace name={WORKSPACES[1]} className="flex-col md:flex-row">
          <Window active={workspace === 1} className="min-h-0 flex-1">
            <Files onOpen={(id) => (id === "laptop" ? goTo(0) : onOpen(id))} onLook={(id) => wallpaper.current?.show(id)} />
          </Window>
          <Window active={false} className="min-h-0 flex-1">
            <AsciiCube at={at} />
          </Window>
        </Workspace>

        <Workspace name={WORKSPACES[2]}>
          <Desktop />
        </Workspace>
      </div>

      <Bar workspace={workspace} onWorkspace={goTo} />
    </div>
  );
}

function Workspace({ name, className, children }: { name: string; className?: string; children: ReactNode }) {
  return (
    <section
      aria-label={name}
      className={cn("flex h-full w-full shrink-0 snap-center gap-2 px-2 pb-2 sm:px-4 sm:pb-4", className)}
    >
      {children}
    </section>
  );
}

function Window({ active, className, children }: { active: boolean; className?: string; children: ReactNode }) {
  return (
    <div
      className={cn("relative border-2 rounded-card transition-colors duration-300", className)}
      style={{
        borderColor: active ? INK.bone : css(0x45413a),
        backgroundColor: css(0x000000, 0.78),
      }}
    >
      {children}
    </div>
  );
}

const useNow = () => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  return now;
};

function Bar({ workspace, onWorkspace }: { workspace: number; onWorkspace: (index: number) => void }) {
  const now = useNow();
  const notch = "flex h-8 items-center px-4 sm:h-8 rounded-card";
  const memory = `${current().memoryPercent}%`;
  const disk = /(\d+%)/.exec(RICE.sections[0].rows[4][1])?.[1];
  return (
    <div
      className="pointer-events-none absolute inset-x-0 top-0 grid items-start text-caption"
      style={{ color: INK.bone, gridTemplateColumns: "1fr auto 1fr" }}
    >
      <div
        className={cn(notch, "pointer-events-auto gap-2 justify-self-start")}
        style={{ backgroundColor: css(0x141416) }}
      >
        <svg viewBox="0 0 100 100" className="size-4" fill="none" stroke="currentColor" strokeWidth="12" role="img" aria-label="Ryoku">
          <path d={CHIKARA} />
        </svg>
        <div className="flex items-center" role="group" aria-label="Workspaces">
          {WORKSPACES.map((name, i) => (
            <button
              key={name}
              type="button"
              aria-label={name}
              aria-current={workspace === i}
              onClick={() => onWorkspace(i)}
              className="group grid h-8 cursor-pointer place-items-center px-1 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ink"
            >
              <i
                className={cn("h-2 rounded-card transition-all duration-300 ease-out", workspace === i ? "w-6" : "w-2")}
                style={{ backgroundColor: workspace === i ? INK.bone : css(0x5d584f) }}
              />
            </button>
          ))}
        </div>
      </div>
      <div className={cn(notch, "gap-2")} style={{ backgroundColor: css(0x141416) }}>
        <b className="tabular-nums">{now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</b>
        <span className="hidden sm:inline" style={{ color: INK.muted }}>
          {now.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}
        </span>
      </div>
      {/* Stops short of the corner, where the box has its close button. */}
      <div
        className={cn(notch, "mr-16 hidden gap-4 justify-self-end lg:flex")}
        style={{ color: INK.muted, backgroundColor: css(0x141416) }}
      >
        <span>
          mem <span data-vital="mempct" style={{ color: INK.bone }}>{memory}</span>
        </span>
        <span>
          disk <span style={{ color: INK.bone }}>{disk}</span>
        </span>
      </div>
    </div>
  );
}

function Files({ onOpen, onLook }: { onOpen: (id: ArtefactId) => void; onLook: (id: ArtefactId) => void }) {
  const [selected, setSelected] = useState<ArtefactId>("hand");
  const current = ARTEFACTS.find((a) => a.id === selected)!;
  const look = (id: ArtefactId) => {
    setSelected(id);
    onLook(id);
  };
  return (
    <div
      data-scrolls
      className="absolute inset-0 flex flex-col overflow-y-auto overscroll-contain p-2 sm:p-4"
      style={{ lineHeight: 1.6, scrollbarWidth: "none" }}
    >
      <p>
        <b style={{ color: INK.prompt }}>~/artefacts</b>
      </p>
      <ul className="mt-2">
        {ARTEFACTS.map(({ id, short, action }) => (
          <li key={id}>
            <button
              type="button"
              onPointerEnter={() => look(id)}
              onFocus={() => look(id)}
              onClick={() => onOpen(id)}
              className="flex w-full cursor-pointer items-center justify-between gap-4 px-1 py-1 text-left outline-none"
              style={{
                backgroundColor: selected === id ? INK.bone : undefined,
                color: selected === id ? css(0x000000) : INK.bone,
              }}
            >
              <span className="flex items-center gap-2">
                <i className="inline-block size-2" style={{ backgroundColor: INK.red }} />
                {short.toLowerCase()}
              </span>
              <span className={selected === id ? "opacity-70" : "opacity-0"}>{id === "laptop" ? "you’re here" : action.toLowerCase()}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-4 max-w-measure text-pretty" style={{ color: INK.muted }}>
        {current.about}
      </p>
    </div>
  );
}

/** An empty workspace: just the clock, the calendar and the wallpaper. */
function Desktop() {
  const now = useNow();
  const time = now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  const [digits, half] = time.split(/\s/);
  const year = now.getFullYear();
  const month = now.getMonth();
  const lead = (new Date(year, month, 1).getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();

  return (
    <div className="relative flex grow flex-col justify-between" style={{ color: css(0xa9a498) }}>
      <div className="pt-4 pl-2 sm:pt-8 sm:pl-4">
        <p className="display text-display tracking-tight tabular-nums" style={{ lineHeight: 1 }}>
          {digits}
          <span className="ml-2 text-small">{half}</span>
        </p>
        <p className="mt-2 pl-1 text-small">{now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</p>
      </div>
      <div
        className="self-end border-2 rounded-card p-4"
        style={{ borderColor: css(0x45413a), backgroundColor: css(0x000000, 0.78) }}
      >
        <p className="mb-2" style={{ color: INK.bone }}>
          {now.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}
        </p>
        <div className="grid grid-cols-7 text-center tabular-nums">
          {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => (
            <span key={d} className="px-1 py-0" style={{ color: INK.muted }}>
              {d}
            </span>
          ))}
          {Array.from({ length: lead }, (_, i) => (
            <span key={`lead-${i}`} />
          ))}
          {Array.from({ length: days }, (_, i) => (
            <span
              key={i}
              className={cn("px-1 py-0", i + 1 === now.getDate() && "font-bold")}
              style={i + 1 === now.getDate() ? { backgroundColor: INK.red, color: INK.bone } : undefined}
            >
              {i + 1}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/** The bright line along the bottom edge, drawn once. */
function Tide() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current!;
    const ctx = el.getContext("2d")!;
    const ratio = Math.min(2, window.devicePixelRatio);
    const draw = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      el.width = w * ratio;
      el.height = h * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, w, h);
      for (const [wave, alpha, width] of [
        [210, 0.95, 2.4],
        [320, 0.4, 5],
        [140, 0.22, 9],
      ] as const) {
        ctx.beginPath();
        for (let x = 0; x <= w + 8; x += 8) {
          const taper = Math.sin((Math.PI * x) / w);
          const y = h - 12 + Math.sin(x / wave) * Math.sin(x / (wave * 0.37)) * 2 * taper;
          ctx.lineTo(x, y);
        }
        ctx.strokeStyle = css(0xf3ede1, alpha);
        ctx.lineWidth = width;
        ctx.stroke();
      }
    };
    const resize = new ResizeObserver(draw);
    resize.observe(el);
    draw();
    return () => resize.disconnect();
  }, []);
  return <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-16 w-full" />;
}
