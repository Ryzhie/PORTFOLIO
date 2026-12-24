import type { ReactNode } from "react";

/**
 * The section mark: the 4px rule that opens every section of the thread, and
 * the heading it announces. The rule replaces the eyebrow label the chrome ban
 * forbids — the line does the announcing, so no text has to.
 *
 * The rule is the section's own mark: it is drawn with the page, and the
 * heading shares the scroll zoom every block below it uses.
 */
export function ThreadMark({ children }: { children: ReactNode }) {
  return (
    <div className="thread-row thread-mark">
      <span className="thread-indent" aria-hidden="true" />
      <span className="thread-mark-rule" aria-hidden="true" />
      {children}
    </div>
  );
}
