import type { ReactNode } from "react";

/**
 * A branch of the page spine: the node on the datum, the hairline running
 * from it to the section's 4px mark, the slip address and the heading.
 *
 * The address is the slip's live position in the tree (01, 02, …), set beside
 * the heading in the mono register face — never above it and never as a
 * kicker. The rule is the branch's own section mark and it spans the cluster.
 */
export function SlipHead({
  address,
  headingId,
  children,
}: {
  address: string;
  headingId?: string;
  children: ReactNode;
}) {
  return (
    <div className="slip-head">
      <span className="slip-branch-node" aria-hidden="true" />
      <span className="slip-branch-link" aria-hidden="true" />
      <div className="slip-rule" aria-hidden="true" />
      <div className="slip-title">
        <span className="slip-addr font-mono text-caption">{address}</span>
        <h2 id={headingId} className="display text-heading text-ink">
          {children}
        </h2>
      </div>
    </div>
  );
}
