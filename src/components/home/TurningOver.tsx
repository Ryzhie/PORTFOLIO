"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { homeModule } from "@/content/home";
import { ThreadMark } from "./ThreadMark";
import "./home.css";

/**
 * The three questions he has open, each one expandable into the four moves it
 * is currently at. The interaction is the argument: reading a question is easy,
 * and the useful part is what happened when it was pushed — so the panel is
 * the thing you open, and it holds the stage, the change, the cost and what
 * would end it.
 *
 * A panel opens as the page scrolls through its question: the row crossing the
 * reading band opens it once and leaves it open, so the section demonstrates
 * its own disclosure instead of waiting for a click nobody makes. The button is
 * the keyboard path and the override — Enter or Space toggles it as before, and
 * a manual choice sticks while scrolling continues. No frame loop: the
 * observer only fires when a row enters the band, and reduced motion simply
 * drops the panel's transition (the CSS handles that).
 */
export function TurningOver() {
  const { turning } = homeModule;
  const firstId = turning.questions[0].id;
  const [opened, setOpened] = useState<Record<string, boolean>>({
    [firstId]: true,
  });
  const [manual, setManual] = useState<Record<string, boolean>>({});
  const listRef = useRef<HTMLUListElement>(null);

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
      { rootMargin: "-40% 0px -45% 0px" }
    );

    try {
      for (const row of rows) observer.observe(row);
    } catch {
      /* No observer support: the first panel stays open and the buttons toggle. */
    }

    return () => observer.disconnect();
  }, []);

  return (
    <section aria-labelledby="turning-heading">
      <div className="mx-auto max-w-page px-4 py-16 md:px-8 md:py-32">
        <div className="thread-frame">
          <span className="thread-rail" data-end="open" aria-hidden="true" />

          <ThreadMark>
            <h2
              id="turning-heading"
              className="display max-w-brief text-display text-ink"
            >
              {turning.title}
            </h2>
          </ThreadMark>

          <ul className="mt-8 md:mt-16" ref={listRef}>
            {turning.questions.map((item, index) => {
              const isOpen = manual[item.id] ?? opened[item.id] ?? false;
              const panelId = `turning-${item.id}-panel`;
              const buttonId = `turning-${item.id}-button`;

              return (
                <li
                  key={item.id}
                  data-question={item.id}
                  data-zoom
                  className={
                    index === 0
                      ? "thread-row pb-8 md:pb-16"
                      : "thread-row border-t border-rule py-8 md:py-16"
                  }
                >
                  <span
                    aria-hidden="true"
                    className="thread-node mt-1"
                    data-open={isOpen}
                  />
                  <div className="thread-body">
                    <button
                      type="button"
                      id={buttonId}
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() =>
                        setManual((prev) => ({ ...prev, [item.id]: !isOpen }))
                      }
                      className="group -my-2 block w-full py-2 text-left"
                    >
                      <span
                        className="thread-question display max-w-brief text-title"
                        data-open={isOpen}
                      >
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
                        <div className="qa-body pt-8 md:pt-16">
                          <dl>
                            {item.moves.map((move, moveIndex) => (
                              <div
                                key={move.label}
                                className="qa-move"
                                style={{ "--i": moveIndex } as CSSProperties}
                              >
                                <dt className="text-small text-ink-secondary">
                                  {move.label}
                                </dt>
                                <dd className="max-w-measure text-body text-ink-secondary">
                                  {move.text}
                                </dd>
                              </div>
                            ))}
                          </dl>
                        </div>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
