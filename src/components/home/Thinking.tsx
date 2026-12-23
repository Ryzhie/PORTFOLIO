import { homeModule } from "@/content/home";

/**
 * The heart of the page: four movements on handling a question, in the order
 * they happen. Each one is anchored to a named object — a converter, a log, a
 * power rail, a guitar string — because a category ("hardware experimentation")
 * says nothing about the person doing it.
 *
 * The heading and the blue ball field hold the left column while the four
 * movements scroll past on the right. The rail fills with the page's hue as
 * the section enters; the balls drift on the same scroll timeline. Both are
 * CSS scroll-driven, so the section is still at rest when the visitor stops.
 */
export function Thinking() {
  const { thinking } = homeModule;

  return (
    <section aria-labelledby="thinking-heading" className="home-section">
      <div className="mx-auto max-w-page px-4 py-16 md:px-8 md:py-32">
        <div className="home-thinking-grid">
          <div className="home-thinking-aside">
            <div className="thread-mark">
              <h2
                id="thinking-heading"
                className="display sw-arrive max-w-brief text-display text-ink"
              >
                {thinking.title}
              </h2>
            </div>
            <div className="home-orb-field" aria-hidden="true">
              <span className="home-orb home-orb-a" />
              <span className="home-orb home-orb-b" />
              <span className="home-orb home-orb-c" />
              <span className="home-orb home-orb-d" />
              <span className="home-orb home-orb-e" />
            </div>
          </div>

          <div className="thread-frame home-thinking-list">
            <span className="thread-rail" aria-hidden="true" />

            <ol className="flex flex-col gap-16 md:gap-32">
              {thinking.movements.map((movement, index) => (
                <li key={movement.title} className="thread-row sw-rise">
                  <span aria-hidden="true" className="thread-node mt-1" />
                  <div className="thread-body">
                    <h3 className="display max-w-brief text-heading text-ink">
                      {movement.title}
                    </h3>
                    <p className="mt-4 max-w-measure text-body text-ink-secondary md:mt-2">
                      {movement.body}
                    </p>
                    {index === thinking.movements.length - 1 && (
                      <p className="home-coda mt-8 max-w-measure text-title text-ink">
                        {thinking.coda}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
