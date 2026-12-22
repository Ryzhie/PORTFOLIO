import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "../cn";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Filled in, for the main thing to do. */
  solid?: boolean;
  pressed?: boolean;
  /** Keyboard shortcut, shown to people with a keyboard. */
  shortcut?: string;
}

export function Button({ solid, pressed, shortcut, className, children, ...rest }: ButtonProps) {
  const filled = solid || pressed;
  return (
    <button
      type="button"
      aria-pressed={pressed}
      className={cn(
        "inline-flex min-h-8 cursor-pointer items-center gap-2 rounded-card px-4 text-small font-medium whitespace-nowrap transition-colors duration-150 select-none",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current disabled:cursor-default disabled:opacity-45",
        filled ? "page-chip" : "border border-rule-strong text-ink enabled:hover:bg-hover",
        className,
      )}
      {...rest}
    >
      {children}
      {shortcut && (
        <kbd className="hidden font-mono text-caption font-normal opacity-65 pointer-fine:inline">{shortcut}</kbd>
      )}
    </button>
  );
}

/** Bottom strip of a box: what to do on the left or above, buttons on the right or below. */
export function Dock({ hint, children }: { hint: ReactNode; children: ReactNode }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col gap-2 p-4 pt-0 sm:p-4 sm:pt-0 lg:flex-row lg:items-end lg:justify-between lg:gap-8">
      <div className="max-w-brief text-small text-pretty sm:text-body">{hint}</div>
      <div className="pointer-events-auto flex flex-wrap gap-2 lg:justify-end">{children}</div>
    </div>
  );
}

/** Copy that differs between a mouse and a finger. */
export const ByPointer = ({ fine, coarse }: { fine: ReactNode; coarse: ReactNode }) => (
  <>
    <span className="pointer-coarse:hidden">{fine}</span>
    <span className="hidden pointer-coarse:inline">{coarse}</span>
  </>
);
