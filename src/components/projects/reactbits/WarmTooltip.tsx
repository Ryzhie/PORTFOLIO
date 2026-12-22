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
  "ticket-card pointer-events-none absolute z-10 w-64 p-2 text-caption text-ink-secondary opacity-0 transition-opacity duration-150 group-hover/evidence:opacity-100 group-focus-within/evidence:opacity-100";

const SIDE: Record<WarmTooltipSide, string> = {
  top: "bottom-full left-0 mb-2",
  bottom: "top-full left-0 mt-2",
  left: "right-full top-0 mr-2",
  right: "left-full top-0 ml-2",
};

export interface WarmTooltipProps {
  content: ReactNode;
  children: ReactElement;
  side?: WarmTooltipSide;
  className?: string;
}

export default function WarmTooltip({
  content,
  children,
  side = "top",
  className,
}: WarmTooltipProps) {
  return (
    <span className={`group/evidence relative inline-flex ${className ?? ""}`.trim()}>
      {children}
      <span
        role="tooltip"
        className={[TOOLTIP, SIDE[side]].join(" ")}
      >
        {content}
      </span>
    </span>
  );
}
