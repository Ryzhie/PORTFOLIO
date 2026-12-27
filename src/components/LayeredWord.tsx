import type { CSSProperties, ReactNode } from "react";
import { ghostMark } from "@/content/mark";
import { RyzheMark, type MarkWeight } from "./RyzheMark";

/**
 * The word twice: set in type, with the signature written behind it. The wrapper
 * carries the type styles so the mark inherits the same size, which is what lets
 * the offset stay proportional.
 */
export function LayeredWord({
  children,
  className,
  opacity,
  weight = "display",
}: {
  children: ReactNode;
  className?: string;
  opacity: number;
  weight?: MarkWeight;
}) {
  const ghost: CSSProperties = {
    opacity: `var(--ghost-opacity, ${opacity})`,
    transform: `translate(calc(-50% + ${ghostMark.offsetEm.x}em), calc(-50% + ${ghostMark.offsetEm.y}em))`,
  };

  return (
    <span className={`relative inline-block ${className ?? ""}`}>
      <RyzheMark
        weight={weight}
        className="ghost-mark page-ink pointer-events-none absolute left-1/2 top-1/2"
        style={ghost}
      />
      <span className="relative">{children}</span>
    </span>
  );
}
