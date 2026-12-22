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
    <section aria-labelledby="turning-heading">
      <div className="mx-auto max-w-page px-4 py-16 md:px-8 md:py-32">
        <div className="thread-frame">
          <span className="thread-rail" data-end="open" aria-hidden="true" />

          <div className="thread-row thread-mark">
            <span className="thread-indent" aria-hidden="true" />
            <div className="thread-body">
              <h2
                id="turning-heading"
                className="display max-w-brief text-display text-ink"
              >
                {turning.title}
              </h2>
              <p className="mt-4 max-w-measure text-body text-ink-secondary">
                {turning.lede}
              </p>
            </div>
          </div>

          <ul className="mt-16 md:mt-32">
            {turning.questions.map((item, index) => {
              const isOpen = open === item.id;
              const panelId = `turning-${item.id}-panel`;
              const buttonId = `turning-${item.id}-button`;

              return (
                <li
                  key={item.id}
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
                      onClick={() => setOpen(isOpen ? null : item.id)}
                      className="group block w-full text-left"
                    >
                      <span
                        className={`display max-w-brief text-title transition-colors duration-150 group-hover:text-accent ${
                          isOpen ? "text-accent" : "text-ink"
                        }`}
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
                            {item.moves.map((move) => (
                              <div key={move.label} className="qa-move">
                                <dt className="text-small text-ink-muted">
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
