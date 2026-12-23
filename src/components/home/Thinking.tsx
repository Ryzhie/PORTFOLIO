import { homeModule } from "@/content/home";

/**
 * The heart of the page: four movements on handling a question, in the order
 * they happen. Each one is anchored to a named object — a converter, a log, a
 * power rail, a guitar string — because a category ("hardware experimentation")
 * says nothing about the person doing it.
 *
 * The violet rail is the page's own hue, at full strength. It starts one
 * section up, at the entry-point moment, and runs through this one.
 */
export function Thinking() {
  const { thinking } = homeModule;

  return (
    <section aria-labelledby="thinking-heading">
      <div className="mx-auto max-w-page px-4 py-16 md:px-8 md:py-32">
        <div className="thread-frame">
          <span className="thread-rail" aria-hidden="true" />

          <div className="thread-row thread-mark">
            <span className="thread-indent" aria-hidden="true" />
            <h2
              id="thinking-heading"
              className="display sw-arrive max-w-brief text-display text-ink"
            >
              {thinking.title}
            </h2>
          </div>

          <ol className="mt-16 flex flex-col gap-16 md:mt-32">
            {thinking.movements.map((movement, index) => (
              <li key={movement.title} className="thread-row">
                <span
                  aria-hidden="true"
                  className="thread-node mt-1"
                />
                <div className="thread-body">
                  <h3 className="display sw-arrive max-w-brief text-heading text-ink">
                    {movement.title}
                  </h3>
                  <p className="mt-4 max-w-measure text-body text-ink-secondary md:mt-2">
                    {movement.body}
                  </p>
                  {index === thinking.movements.length - 1 && (
                    <p className="mt-4 max-w-measure text-body text-ink-secondary md:mt-2">
                      {thinking.coda}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
