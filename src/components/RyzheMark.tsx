import { markStrokes, markViewBox, markWeights } from "@/content/mark";

/**
 * The site's mark, drawn inline so it takes `currentColor` from whatever holds
 * it: ink in the header, muted ink in the footer. It is a stroked drawing with
 * no fill and no second colour, so there is no dark-theme and paper-theme copy
 * of it to keep in step.
 *
 * Give it a height, never a width: the aspect ratio is the drawing's.
 */
export function RyzheMark({
  className,
  weight = "display",
  title,
}: {
  className?: string;
  weight?: keyof typeof markWeights;
  title?: string;
}) {
  return (
    <svg
      viewBox={markViewBox}
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={markWeights[weight]}
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
    >
      {title ? <title>{title}</title> : null}
      {markStrokes.map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  );
}
