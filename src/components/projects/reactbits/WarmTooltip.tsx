import type { ReactElement, ReactNode } from "react";

/**
 * Evidence-level explanation, rendered as static markup.
 *
 * The ported ReactBits version portal-mounted its bubble after hydration and
 * touched `window` on the server, so it could not prerender. This one is a
 * `span` pair: the text is always in the document (so it survives prerender,
 * reads to assistive technology, and survives a failed hydration) and CSS
 * moves it into view on hover or focus.
 */

export type WarmTooltipSide = "top" | "bottom" | "left" | "right";

export interface WarmTooltipGroupProps {
  children?: ReactNode;
  /** Kept for call-site compatibility; the CSS tooltip needs no warm-up. */
  delay?: number;
}

export function WarmTooltipGroup({ children }: WarmTooltipGroupProps) {
  return <>{children}</>;
}

const TOOLTIP =
  "ticket-card evidence-bubble pointer-events-none absolute z-10 p-2 text-caption text-ink-secondary opacity-0 transition-opacity duration-150 group-hover/evidence:opacity-100 group-focus-within/evidence:opacity-100";

/* `end` hangs the bubble off the trigger's right edge instead of its left, so a
   status sitting in a right-hand column cannot push the page wider. */
const sideClass = (side: WarmTooltipSide, align: "start" | "end") => {
  const edge = align === "end" ? "right-0" : "left-0";
  switch (side) {
    case "top":
      return `bottom-full ${edge} mb-2`;
    case "bottom":
      return `top-full ${edge} mt-2`;
    case "left":
      return "right-full top-0 mr-2";
    default:
      return "left-full top-0 ml-2";
  }
};

export interface WarmTooltipProps {
  content: ReactNode;
  children: ReactElement;
  side?: WarmTooltipSide;
  align?: "start" | "end";
  className?: string;
}

export default function WarmTooltip({
  content,
  children,
  side = "top",
  align = "start",
  className,
}: WarmTooltipProps) {
  return (
    <span className={`group/evidence relative inline-flex ${className ?? ""}`.trim()}>
      {children}
      <span
        role="tooltip"
        className={[TOOLTIP, sideClass(side, align)].join(" ")}
      >
        {content}
      </span>
    </span>
  );
}
