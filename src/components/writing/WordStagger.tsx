import type { CSSProperties } from "react";

/**
 * The article title, server-rendered.
 *
 * The ported SplitText shipped the h1 as `visibility: hidden` until
 * hydration, which meant a prerendered article had no visible headline.
 * This splits the words at build time and lets CSS do the stagger, so the
 * title is real text in the HTML and the entrance costs no JavaScript.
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
        <span
          key={`${word}-${index}`}
          className="word-rise"
          style={{ "--word-index": index } as CSSProperties}
        >
          {word}
          {index < words.length - 1 ? " " : null}
        </span>
      ))}
    </span>
  );
}
