import { homeModule } from "@/content/home";
import "./entrance-thinking.css";

/**
 * The heart of the page: four movements on handling a question, in the order
 * they happen. Each one is anchored to a named object — a converter, a log, a
 * power rail, a guitar string — because a category ("hardware experimentation")
 * says nothing about the person doing it.
 *
 * The heading and the blue ball field hold the left column while the four
 * movements scroll past on the right. The rail fills with the page's hue as
 * the section enters and ends at the coda; the balls drift on the same scroll
 * timeline. Both are CSS scroll-driven, so the section is still at rest when
 * the visitor stops.
 */
export function Thinking() {
  const { thinking } = homeModule;

  return (
    <section aria-labelledby="thinking-heading" className="home-section home-thinking">
      <div className="mx-auto max-w-page px-4 py-16 md:px-8 md:py-32">
        <div className="et-thinking-grid">
          <div className="et-thinking-aside">
            <div className="thread-mark">
              <h2
                id="thinking-heading"
                className="display sw-arrive max-w-brief text-display text-ink"
              >
                {thinking.title}
              </h2>
            </div>
            <div className="et-orb-field" aria-hidden="true">
              <span className="et-orb et-orb-a" />
              <span className="et-orb et-orb-b" />
              <span className="et-orb et-orb-c" />
              <span className="et-orb et-orb-d" />
              <span className="et-orb et-orb-e" />
            </div>
          </div>

          <div className="thread-frame et-thinking-list">
            <span className="thread-rail et-rail" aria-hidden="true" />

            <ol className="et-movements">
              {thinking.movements.map((movement) => (
                <li key={movement.title} className="thread-row sw-rise">
                  <span aria-hidden="true" className="thread-node mt-1" />
                  <div className="thread-body">
                    <h3 className="display max-w-brief text-heading text-ink">
                      {movement.title}
                    </h3>
                    <p className="et-movement-copy max-w-measure text-body text-ink-secondary">
                      {movement.body}
                    </p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="thread-row et-coda-row sw-rise">
              <span aria-hidden="true" className="et-coda-node" />
              <div className="thread-body">
                <p className="et-coda glass max-w-measure text-title text-ink">
                  {thinking.coda}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
