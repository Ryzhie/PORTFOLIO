import { Fragment, type CSSProperties } from "react";

/**
 * The article title, server-rendered.
 *
 * The ported SplitText shipped the h1 as `visibility: hidden` until
 * hydration, which meant a prerendered article had no visible headline.
 * This splits the words at build time and lets CSS do the stagger, so the
 * title is real text in the HTML and the entrance costs no JavaScript.
 *
 * The spaces live between the spans, not inside them: an inline-block trims
 * its trailing whitespace, which ran the title's words together.
 */
export function WordStagger({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const words = text.split(" ");

  return (
    <span className={className}>
      {words.map((word, index) => (
        <Fragment key={`${word}-${index}`}>
          {index > 0 ? " " : null}
          <span
            className="word-rise"
            style={{ "--word-index": index } as CSSProperties}
          >
            {word}
          </span>
        </Fragment>
      ))}
    </span>
  );
}
