"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { homeModule } from "@/content/home";
import { useInteraction } from "@/components/interaction/InteractionProvider";
import { SlipHead } from "./SlipHead";
import "./home.css";

const STATE_KEY = "ryzhe:home:open-questions";

/**
 * Branch 04 — the open questions, each an outline-node slip whose four moves
 * tuck under it. Reading a question is easy; the useful part is what happened
 * when it was pushed, so the panel is the thing you open.
 *
 * A panel opens as the page scrolls through its question: the row crossing the
 * reading band opens it once and leaves it open, so the section demonstrates
 * its own disclosure instead of waiting for a click nobody makes. The button is
 * the keyboard path and the override — Enter or Space toggles it as before, and
 * a manual choice sticks while scrolling continues. No frame loop.
 */
export function TurningOver() {
  const { turning } = homeModule;
  const { play } = useInteraction();
  const firstId = turning.questions[0].id;
  const [opened, setOpened] = useState<Record<string, boolean>>({
    [firstId]: true,
  });
  const [manual, setManual] = useState<Record<string, boolean>>({});
  const listRef = useRef<HTMLUListElement>(null);

  /* A12-A return-state: the reader's open/closed questions survive leaving
     the page and coming back. The first question is open by default only
     until the reader has made a choice of their own. */
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(STATE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as Record<string, boolean>;
      if (saved && typeof saved === "object") {
        setManual((prev) => ({ ...saved, ...prev }));
      }
    } catch {
      /* Private mode or corrupted state: fall back to the default row. */
    }
  }, []);

  const choose = (id: string, next: boolean) => {
    setManual((prev) => {
      const updated = { ...prev, [id]: next };
      try {
        sessionStorage.setItem(STATE_KEY, JSON.stringify(updated));
      } catch {
        /* Storage unavailable: the toggle still works for this visit. */
      }
      return updated;
    });
  };

  useEffect(() => {
    const list = listRef.current;
    if (!list || typeof IntersectionObserver === "undefined") return;

    const rows = Array.from(
      list.querySelectorAll<HTMLElement>("[data-question]")
    );
    if (rows.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const id = (entry.target as HTMLElement).dataset.question;
          observer.unobserve(entry.target);
          if (!id) continue;
          setOpened((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
        }
      },
      { rootMargin: "0px 0px -8% 0px" }
    );

    try {
      for (const row of rows) observer.observe(row);
    } catch {
      /* No observer support: the first panel stays open and the buttons toggle. */
    }

    return () => observer.disconnect();
  }, []);

  return (
    <section className="slip-section slip-turning" aria-labelledby="turning-heading">
      <SlipHead address="04" headingId="turning-heading">
        {turning.title}
      </SlipHead>

      <div className="slip-field slip-field--scatter" aria-hidden="true" />

      <ul className="slip-leaves slip-leaves--questions" ref={listRef}>
        {turning.questions.map((item, index) => {
          const isOpen = manual[item.id] ?? opened[item.id] ?? false;
          const panelId = `turning-${item.id}-panel`;
          const buttonId = `turning-${item.id}-button`;

          return (
            <li key={item.id} data-question={item.id} className="slip-leaf slip-leaf--open">
              <span className="slip-leaf-node" aria-hidden="true" />

              <button
                type="button"
                id={buttonId}
                aria-expanded={isOpen}
                aria-controls={panelId}
                data-silent=""
                onClick={() => {
                  play(isOpen ? "close" : "open");
                  choose(item.id, !isOpen);
                }}
                className="slip-question group"
              >
                <span className="slip-leaf-addr font-mono text-caption">
                  {`04-${index + 1}`}
                </span>
                <span className="slip-question-text display text-title">
                  {item.question}
                </span>
              </button>

              <div
                id={panelId}
                aria-labelledby={buttonId}
                className="qa-panel"
                data-open={isOpen}
                inert={!isOpen}
              >
                <div className="qa-panel-inner">
                  <dl className="qa-body">
                    {item.moves.map((move, moveIndex) => (
                      <div
                        key={move.label}
                        className="qa-move"
                        style={{ "--i": moveIndex } as CSSProperties}
                      >
                        <dt className="text-caption text-ink-muted">{move.label}</dt>
                        <dd className="max-w-measure text-body text-ink-secondary">
                          {move.text}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
