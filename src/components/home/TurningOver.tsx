"use client";

import { useState } from "react";
import { homeModule } from "@/content/home";
import "./home.css";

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
  const [open, setOpen] = useState<string | null>(
    homeModule.turning.questions[0].id
  );
  const { turning } = homeModule;

  return (
    <section aria-labelledby="turning-heading" className="home-section">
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

          <ul className="mt-16 flex flex-col gap-4 md:mt-32">
            {turning.questions.map((item) => {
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
                    <div className="home-question glass" data-open={isOpen}>
                      <button
                        type="button"
                        id={buttonId}
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => setOpen(isOpen ? null : item.id)}
                        className="home-question-trigger group"
                      >
                        <span
                          className="home-question-title display max-w-brief text-heading text-ink"
                        >
                          {item.question}
                        </span>
                        <span
                          aria-hidden="true"
                          className="home-question-dot"
                          data-open={isOpen}
                        />
                      </button>

                      <div
                        id={panelId}
                        aria-labelledby={buttonId}
                        className="qa-panel"
                        data-open={isOpen}
                        inert={!isOpen}
                      >
                        <div className="qa-panel-inner">
                          <div className="home-moves pt-8 md:pt-16">
                            <dl className="home-moves-grid">
                              {item.moves.map((move) => (
                                <div key={move.label} className="home-move">
                                  <dt className="text-caption text-ink-muted">
                                    {move.label}
                                  </dt>
                                  <dd className="mt-2 max-w-measure text-small text-ink-secondary">
                                    {move.text}
                                  </dd>
                                </div>
                              ))}
                            </dl>
                          </div>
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
