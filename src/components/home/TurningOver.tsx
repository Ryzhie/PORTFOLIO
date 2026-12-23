"use client";

import { useState } from "react";
import { homeModule } from "@/content/home";
import "./turning-contact.css";

/**
 * The three questions he has open, each one expandable into the four moves it
 * is currently at. The interaction is the argument: reading a question is easy,
 * and the useful part is what happened when it was pushed — so the panel is
 * the thing you open, and it holds the stage, the change, the cost and what
 * would end it.
 *
 * One is open on first paint, because a closed row with no indicator is a
 * wall; the first one teaches the pattern. Everything else stays still: no
 * idle animation, no reveal that fails closed, and under reduced motion the
 * panel simply appears.
 */
export function TurningOver() {
  const { turning } = homeModule;
  const questions = turning.questions;
  const [open, setOpen] = useState<string | null>(questions[0].id);

  const moveFocus = (from: number, to: number) => {
    const count = questions.length;
    const next = ((to % count) + count) % count;
    if (next === from && to !== from) return;
    document.getElementById(`turning-${questions[next].id}-button`)?.focus();
  };

  return (
    <section aria-labelledby="turning-heading" className="home-section to-section">
      <div className="mx-auto max-w-page px-4 py-16 md:px-8 md:py-32">
        <div className="thread-frame">
          <span className="thread-rail" data-end="open" aria-hidden="true" />

          <div className="thread-row thread-mark">
            <span className="thread-indent" aria-hidden="true" />
            <div className="thread-body">
              <h2
                id="turning-heading"
                className="display sw-arrive max-w-brief text-display text-ink"
              >
                {turning.title}
              </h2>
              <p className="mt-8 max-w-measure text-body text-ink-secondary">
                {turning.lede}
              </p>
            </div>
          </div>

          <ul className="to-list mt-16 flex flex-col gap-4 md:mt-32">
            {questions.map((item, index) => {
              const isOpen = open === item.id;
              const panelId = `turning-${item.id}-panel`;
              const buttonId = `turning-${item.id}-button`;

              return (
                <li key={item.id} className="thread-row sw-rise">
                  <span
                    aria-hidden="true"
                    className="thread-node mt-1"
                    data-open={isOpen}
                  />
                  <div className="thread-body">
                    <div className="to-card glass" data-open={isOpen}>
                      <h3 className="to-question">
                        <button
                          type="button"
                          id={buttonId}
                          aria-expanded={isOpen}
                          aria-controls={panelId}
                          onClick={() => setOpen(isOpen ? null : item.id)}
                          onKeyDown={(event) => {
                            if (event.key === "ArrowDown") {
                              event.preventDefault();
                              moveFocus(index, index + 1);
                            } else if (event.key === "ArrowUp") {
                              event.preventDefault();
                              moveFocus(index, index - 1);
                            } else if (event.key === "Home") {
                              event.preventDefault();
                              moveFocus(index, 0);
                            } else if (event.key === "End") {
                              event.preventDefault();
                              moveFocus(index, questions.length - 1);
                            }
                          }}
                          className="to-trigger"
                        >
                          <span className="to-title display max-w-brief text-heading text-ink">
                            {item.question}
                          </span>
                          <span
                            aria-hidden="true"
                            className="to-mark"
                            data-open={isOpen}
                          />
                        </button>
                      </h3>

                      <div
                        id={panelId}
                        role="region"
                        aria-labelledby={buttonId}
                        className="to-panel"
                        data-open={isOpen}
                        inert={!isOpen}
                      >
                        <div className="to-panel-inner">
                          <dl className="to-moves">
                            {item.moves.map((move) => (
                              <div key={move.label} className="to-move">
                                <dt className="to-move-label text-caption text-ink-muted">
                                  {move.label}
                                </dt>
                                <dd className="to-move-text mt-2 max-w-measure text-small text-ink-secondary">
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
