"use client";

import { useEffect, useRef } from "react";
import type { ProjectEntry } from "@/content/projects";
import { Annotated } from "@/components/bits/MarginalNote";
import { StatusArc } from "./StatusArc";
import { readTransit, writeTransit } from "./transit";
import "./records.css";

/**
 * The one sentence on a record the author stands behind (route language:
 * at most one underline, never on a link or a heading). It only ever wraps a
 * phrase the record already says.
 */
const UNDERLINED: Record<string, string> = { "this-archive": "kept in public" };

function Lede({ entry }: { entry: ProjectEntry }) {
  const phrase = UNDERLINED[entry.slug];
  const index = phrase ? entry.summary.indexOf(phrase) : -1;
  if (index === -1) return <>{entry.summary}</>;
  return (
    <>
      {entry.summary.slice(0, index)}
      <Annotated mark="underline">
        <span className="whitespace-nowrap">{phrase}</span>
      </Annotated>
      {entry.summary.slice(index + phrase.length)}
    </>
  );
}

/**
 * The record plate — the page's one mass: the plate ground, the 4px arrival
 * mark, the status level, the display title in the route's ink, the 26px
 * lede and the mono tools line.
 *
 * Arrival: when the register pull handed over a row rect (`ryzhe:ref-transit`)
 * the plate flies from where the row sat to its own rect, the title becomes
 * the title and the content fades in beneath; every WAAPI flight animation is
 * cancelled on settle so `document.getAnimations()` is empty. The reverse
 * (Escape, or the back link) restores the row, the slot and the scroll. With
 * no handoff, reduced motion, or no JS the record is simply there.
 */
export function RecordPlate({ entry }: { entry: ProjectEntry }) {
  const plateRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const markRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const plate = plateRef.current;
    const h1 = titleRef.current;
    const mark = markRef.current;
    if (!plate || !h1 || !mark) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const transit = readTransit();
    if (!transit || reduced) {
      mark.dataset.state = "shown";
      return;
    }

    const body = document.querySelector<HTMLElement>("[data-record-body]");
    const layer = document.createElement("div");
    layer.className = "flight-layer";

    const plateRect = plate.getBoundingClientRect();
    const h1Rect = h1.getBoundingClientRect();

    const slab = document.createElement("div");
    slab.className = "flight-plate";
    slab.style.left = `${transit.rect.left}px`;
    slab.style.top = `${transit.rect.top}px`;
    slab.style.width = `${transit.rect.width}px`;
    slab.style.height = `${transit.rect.height}px`;
    slab.style.transformOrigin = "top left";

    const clone = document.createElement("div");
    clone.className = "flight-title";
    clone.textContent = transit.text;
    clone.style.left = `${transit.titleRect.left}px`;
    clone.style.top = `${transit.titleRect.top}px`;
    clone.style.fontSize = "20px";
    clone.style.lineHeight = "1.3";

    const string = document.createElement("div");
    string.className = "flight-string";
    string.style.left = "0px";
    string.style.top = `${plateRect.top + plateRect.height / 2}px`;
    string.style.width = `${plateRect.left}px`;

    layer.appendChild(slab);
    layer.appendChild(clone);
    layer.appendChild(string);
    document.body.appendChild(layer);

    /* focus arrives with the morph, keyboard-equal */
    h1.focus({ preventScroll: true });

    /* content beneath fades in while the plate flies */
    if (body) {
      body.style.transition = "opacity 200ms var(--ease-out) 120ms";
      body.style.opacity = "0";
      void body.offsetWidth;
      body.style.opacity = "1";
    }

    const sx = plateRect.width / Math.max(1, transit.rect.width);
    const sy = plateRect.height / Math.max(1, transit.rect.height);
    const tScale = h1Rect.height / Math.max(1, transit.titleRect.height);
    const tdx = h1Rect.left - transit.titleRect.left;
    const tdy = h1Rect.top - transit.titleRect.top;
    const ease = "cubic-bezier(0.23, 1, 0.32, 1)";

    const anims = [
      slab.animate(
        [
          { transform: "translate(0,0) scale(1,1)" },
          {
            transform: `translate(${plateRect.left - transit.rect.left}px,${plateRect.top - transit.rect.top}px) scale(${sx.toFixed(3)},${sy.toFixed(3)})`,
          },
        ],
        { duration: 320, easing: ease, fill: "forwards" },
      ),
      clone.animate(
        [
          { transform: "translate(0,0) scale(1)", opacity: 1 },
          { transform: `translate(${tdx}px,${tdy}px) scale(${tScale.toFixed(3)})`, opacity: 1 },
        ],
        { duration: 320, easing: ease, fill: "forwards" },
      ),
      string.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], {
        duration: 320,
        easing: "linear",
        fill: "forwards",
      }),
      string.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, delay: 220, fill: "forwards" }),
    ];

    /* the real title takes over from the clone in the same window */
    h1.style.opacity = "0";
    h1.style.transition = "opacity 200ms var(--ease-out) 220ms";
    void h1.offsetWidth;
    h1.style.opacity = "1";

    /* the plate's 4px rule draws as the plate lands (360ms --ease-rule, 120ms delay) */
    mark.dataset.state = "armed";
    void mark.offsetWidth;
    mark.dataset.state = "shown";

    let settled = false;
    const settle = () => {
      if (settled) return;
      settled = true;
      for (const anim of anims) {
        try {
          anim.cancel();
        } catch {
          /* already gone */
        }
      }
      layer.remove();
      if (body) {
        body.style.opacity = "";
        body.style.transition = "";
      }
      h1.style.opacity = "";
      h1.style.transition = "";
    };
    const settleTimer = window.setTimeout(settle, 460);

    let reversing = false;
    const reverse = () => {
      if (reversing) return;
      reversing = true;
      const backLink = document.querySelector<HTMLAnchorElement>("[data-back-to-index]");
      const destination = backLink?.getAttribute("href") ?? "/projects";
      const now = plate.getBoundingClientRect();
      const returning = { ...transit, returning: true };
      writeTransit(returning);
      const layer2 = document.createElement("div");
      layer2.className = "flight-layer";
      const slab2 = document.createElement("div");
      slab2.className = "flight-plate";
      slab2.style.left = `${now.left}px`;
      slab2.style.top = `${now.top}px`;
      slab2.style.width = `${now.width}px`;
      slab2.style.height = `${now.height}px`;
      slab2.style.transformOrigin = "top left";
      layer2.appendChild(slab2);
      document.body.appendChild(layer2);
      const rsx = transit.rect.width / Math.max(1, now.width);
      const rsy = transit.rect.height / Math.max(1, now.height);
      const anim = slab2.animate(
        [
          { transform: "translate(0,0) scale(1,1)", opacity: 1 },
          {
            transform: `translate(${transit.rect.left - now.left}px,${transit.rect.top - now.top}px) scale(${rsx.toFixed(3)},${rsy.toFixed(3)})`,
            opacity: 0.4,
          },
        ],
        { duration: 280, easing: ease, fill: "forwards" },
      );
      if (body) {
        body.style.transition = "opacity 180ms linear";
        body.style.opacity = "0.2";
      }
      let gone = false;
      const leave = () => {
        if (gone) return;
        gone = true;
        try {
          anim.cancel();
        } catch {
          /* already gone */
        }
        layer2.remove();
        window.location.href = destination;
      };
      anim.finished.then(leave).catch(leave);
      window.setTimeout(leave, 700);
    };

    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (!settled) window.setTimeout(reverse, 470);
      else reverse();
    };
    document.addEventListener("keydown", onKey);

    const back = document.querySelector<HTMLAnchorElement>("[data-back-to-index]");
    const onBack = (event: Event) => {
      if (reduced) return;
      event.preventDefault();
      reverse();
    };
    back?.addEventListener("click", onBack);

    return () => {
      window.clearTimeout(settleTimer);
      settle();
      document.removeEventListener("keydown", onKey);
      back?.removeEventListener("click", onBack);
    };
  }, []);

  const unfiled = [
    entry.category ? null : "Category",
    entry.year ? null : "year",
  ].filter(Boolean);

  return (
    <header ref={plateRef} className="page-plate relative rule-all p-8">
      <div ref={markRef} className="plate-mark" aria-hidden="true" />
      <div className="flex flex-wrap items-baseline gap-x-8 gap-y-2">
        <StatusArc status={entry.status} />
        {entry.category && <span className="text-caption text-ink-muted">{entry.category}</span>}
        {entry.year && (
          <time
            dateTime={entry.year}
            className="font-mono text-caption tracking-wide text-ink-muted"
          >
            {entry.year}
          </time>
        )}
        {unfiled.length > 0 && (
          <span className="text-caption text-ink-muted">
            {`${unfiled.join(" and ")} not on file`}
          </span>
        )}
      </div>
      <h1
        ref={titleRef}
        tabIndex={-1}
        dir="auto"
        className="plate-title display text-display page-ink wrap-long mt-4 outline-none"
      >
        {entry.title}
      </h1>
      <p dir="auto" className="mt-4 max-w-brief wrap-long text-heading text-ink-secondary">
        <Lede entry={entry} />
      </p>
      {entry.tags.length > 0 && (
        <p className="mt-4 flex flex-wrap items-baseline gap-x-4 gap-y-1 font-mono text-caption tracking-wide">
          <span className="uppercase tracking-wide text-ink-muted">Tools</span>
          <span dir="auto" className="wrap-long text-ink-secondary">
            {entry.tags.join(", ")}
          </span>
        </p>
      )}
    </header>
  );
}
