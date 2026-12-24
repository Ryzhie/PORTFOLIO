import type { ReactNode } from "react";

/**
 * The section mark: the 4px rule that opens every section of the thread, and
 * the heading it announces. The rule replaces the eyebrow label the chrome ban
 * forbids — the line does the announcing, so no text has to.
 *
 * The rule is an element rather than a border because it wipes: `scaleX(0)` to
 * `scaleX(1)` on the left edge, once, when the section enters. `ThreadMotion`
 * arms and fires it; with JavaScript off the rule is simply drawn, which is the
 * fail-open state.
 */
export function ThreadMark({ children }: { children: ReactNode }) {
  return (
    <div className="thread-row thread-mark" data-thread-mark>
      <span className="thread-indent" aria-hidden="true" />
      <span className="thread-mark-rule" aria-hidden="true" />
      {children}
    </div>
  );
}
