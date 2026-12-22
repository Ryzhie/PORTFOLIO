"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Check, ChevronDown } from "lucide-react";

export interface GlideOption {
  value: string;
  label: string;
  tag?: string;
}

export interface GlideSelectProps {
  options: (string | GlideOption)[];
  value: string;
  onChange: (value: string, option: GlideOption) => void;
  ariaLabel?: string;
  placeholder?: string;
  align?: "left" | "right";
  className?: string;
  children?: ReactNode;
}

type Phase = "closed" | "open" | "closing";

const ROW = 28;
const GAP = 1;
const POP = 180;
const GLIDE = 220;
const POP_OUT = Math.round((POP * 2) / 3);

const norm = (option: string | GlideOption): GlideOption =>
  typeof option === "string" ? { value: option, label: option } : option;

const typeahead = (items: GlideOption[], from: number, char: string) => {
  const c = char.toLowerCase();
  for (let k = 1; k <= items.length; k += 1) {
    const i = (from + k) % items.length;
    if (items[i].label.toLowerCase().startsWith(c)) return i;
  }
  return from;
};

/**
 * GlideSelect (React Bits) on the site's hairline/Courier language: the menu
 * pops from the trigger's corner and the highlight glides between rows, with
 * scrub, typeahead and full keyboard control kept intact.
 */
export function GlideSelect({
  options,
  value,
  onChange,
  ariaLabel = "Filter",
  placeholder = "All",
  align = "left",
  className = "",
}: GlideSelectProps) {
  const items = options.map(norm);
  const selected = items.findIndex((item) => item.value === value);
  const [phase, setPhase] = useState<Phase>("closed");
  const [active, setActive] = useState<number | null>(null);
  const [side, setSide] = useState<"top" | "bottom">("bottom");
  const [instant, setInstant] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLSpanElement>(null);
  const scrub = useRef<{ id: number; top: number } | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const id = useId();

  const step = ROW + GAP;

  useEffect(() => {
    if (phase !== "open") return;
    const el = menu.current;
    const base = root.current;
    if (!el || !base) return;
    const rect = base.getBoundingClientRect();
    const need = el.offsetHeight + 6;
    setSide(rect.bottom + need > window.innerHeight ? "top" : "bottom");
    el.style.transitionDuration = instant ? "0ms" : "";
    el.dataset.state = "closed";
    void el.offsetHeight;
    el.dataset.state = "open";
    const p = pill.current;
    if (p) {
      p.style.transition = "none";
      p.style.transform = `translateY(${Math.max(0, selected) * step}px)`;
      p.style.opacity = "0";
      void p.offsetHeight;
      p.style.transition = "";
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  useEffect(() => {
    const p = pill.current;
    if (!p || phase !== "open") return;
    if (active === null) {
      p.style.opacity = "0";
      return;
    }
    const jump = instant || p.style.opacity !== "1";
    p.style.transitionDuration = jump ? "0ms, 150ms" : "";
    p.style.transform = `translateY(${active * step}px)`;
    p.style.opacity = "1";
    setInstant(false);
  }, [active, phase, step, instant]);

  const open = (viaKey: boolean) => {
    if (!items.length) return;
    clearTimeout(closeTimer.current);
    setInstant(viaKey);
    setActive(selected >= 0 ? selected : 0);
    setPhase("open");
  };

  const close = (mode: "instant" | "pop") => {
    setActive(null);
    clearTimeout(closeTimer.current);
    const el = menu.current;
    if (mode === "instant" || !el) {
      setPhase("closed");
      return;
    }
    el.style.transitionDuration = "";
    el.dataset.state = "closed";
    setPhase("closing");
    closeTimer.current = setTimeout(() => setPhase("closed"), POP_OUT + 20);
  };

  const pick = (index: number, viaKey: boolean) => {
    const item = items[index];
    if (item && item.value !== value) onChange(item.value, item);
    close(viaKey ? "instant" : "pop");
    trigger.current?.focus({ preventScroll: true });
  };

  const onTriggerKey = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    const key = event.key;
    const count = items.length;
    const current = active ?? Math.max(0, selected);
    if (phase !== "open") {
      if (key === "Enter" || key === " " || key === "ArrowDown" || key === "ArrowUp") {
        event.preventDefault();
        open(true);
      }
      return;
    }
    const go = (i: number) => {
      event.preventDefault();
      setInstant(true);
      setActive(Math.min(count - 1, Math.max(0, i)));
    };
    if (key === "ArrowDown" || key === "ArrowUp") go(current + (key === "ArrowDown" ? 1 : -1));
    else if (key === "Home" || key === "End") go(key === "Home" ? 0 : count - 1);
    else if (key === "Enter" || key === " ") {
      event.preventDefault();
      pick(current, true);
    } else if (key === "Escape" || key === "Tab") {
      if (key === "Escape") event.preventDefault();
      close("instant");
    } else if (key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey) {
      go(typeahead(items, current, key));
    }
  };

  useEffect(() => {
    if (phase === "closed") return undefined;
    const onDown = (event: PointerEvent) => {
      if (root.current && !root.current.contains(event.target as Node)) close("pop");
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  useEffect(() => () => clearTimeout(closeTimer.current), []);

  const rowAt = (y: number) => {
    const s = scrub.current;
    if (!s) return null;
    const i = Math.floor((y - s.top) / step);
    return i >= 0 && i < items.length ? i : null;
  };

  const onListDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (scrub.current || event.button !== 0 || !event.isPrimary) return;
    event.preventDefault();
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // capture is optional for scrub
    }
    scrub.current = { id: event.pointerId, top: event.currentTarget.getBoundingClientRect().top };
    setInstant(true);
    const i = rowAt(event.clientY);
    if (i !== null) setActive(i);
  };

  const onListMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!scrub.current || scrub.current.id !== event.pointerId) return;
    const i = rowAt(event.clientY);
    if (i !== null && i !== active) setActive(i);
  };

  const onListUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!scrub.current || scrub.current.id !== event.pointerId) return;
    const i = event.type === "pointerup" ? rowAt(event.clientY) : null;
    scrub.current = null;
    if (i !== null) pick(i, false);
  };

  return (
    <div ref={root} className={`group relative inline-block ${className}`}>
      <button
        ref={trigger}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={phase === "open"}
        aria-controls={`${id}-list`}
        aria-activedescendant={active !== null ? `${id}-${active}` : undefined}
        aria-label={ariaLabel}
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          event.currentTarget.focus({ preventScroll: true });
          if (phase === "open") close("pop");
          else open(false);
        }}
        onClick={(event) => {
          if (event.detail !== 0) return;
          if (phase === "open") close("instant");
          else open(true);
        }}
        onKeyDown={onTriggerKey}
        className="flex h-8 cursor-pointer items-center gap-2 border border-rule bg-transparent px-2.5 text-[12px] text-ink-secondary transition-colors hover:border-rule-strong hover:text-ink aria-expanded:border-accent/60 aria-expanded:text-ink"
      >
        <span className={selected < 0 ? "text-ink-muted" : "text-ink"}>
          {selected >= 0 ? items[selected].label : placeholder}
        </span>
        <ChevronDown
          aria-hidden="true"
          className="h-3 w-3 text-ink-muted transition-transform duration-200 group-aria-expanded:rotate-180"
        />
      </button>

      {phase !== "closed" && (
        <div
          ref={menu}
          data-state="open"
          data-side={side}
          className={[
            "absolute z-30 min-w-full border border-rule-strong bg-canvas p-1 opacity-0",
            "origin-top scale-95 transition-[opacity,scale] duration-[var(--gs-pop)] ease-out",
            "data-[state=open]:scale-100 data-[state=open]:opacity-100",
            "data-[state=closed]:pointer-events-none",
            "data-[side=bottom]:top-[calc(100%+6px)] data-[side=top]:bottom-[calc(100%+6px)]",
            align === "right" ? "right-0 origin-top-right" : "left-0 origin-top-left",
            "shadow-[0_18px_40px_rgba(0,0,0,0.35)]",
          ].join(" ")}
          style={{ "--gs-pop": `${POP}ms` } as CSSProperties}
        >
          <div
            id={`${id}-list`}
            role="listbox"
            aria-label={ariaLabel}
            className="relative grid touch-none gap-px"
            onPointerDown={onListDown}
            onPointerMove={onListMove}
            onPointerUp={onListUp}
            onPointerCancel={onListUp}
            onLostPointerCapture={onListUp}
            onPointerOver={(event) => {
              if (event.pointerType === "touch" || scrub.current) return;
              const row = (event.target as HTMLElement).closest<HTMLElement>("[data-index]");
              if (!row) return;
              const i = Number(row.dataset.index);
              if (i !== active) setActive(i);
            }}
          >
            <span
              ref={pill}
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 opacity-0 bg-surface-elevated transition-[transform,opacity] duration-[var(--gs-glide)] ease-out"
              style={{ height: ROW }}
            />
            {items.map((item, i) => (
              <div
                key={item.value}
                id={`${id}-${i}`}
                role="option"
                aria-selected={i === selected}
                data-index={i}
                onClick={(event) => {
                  if (event.detail === 0) pick(i, true);
                }}
                className={[
                  "relative z-[1] flex cursor-pointer items-center gap-2 px-2 text-[12px] select-none",
                  i === selected ? "text-ink" : "text-ink-secondary",
                ].join(" ")}
                style={{ height: ROW }}
              >
                <span className="min-w-0 flex-1 truncate">{item.label}</span>
                {item.tag && (
                  <span className="shrink-0 font-mono text-[10px] text-ink-muted">
                    {item.tag}
                  </span>
                )}
                <Check
                  aria-hidden="true"
                  className={`h-3 w-3 shrink-0 text-accent ${i === selected ? "visible" : "invisible"}`}
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
