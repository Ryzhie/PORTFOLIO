"use client";

import { usePathname } from "next/navigation";

/**
 * The seam's seat, until the Top Seam lands.
 *
 * The mài layer's first surface is the Top Seam's underglow — the underglow
 * IS the pulse. The seam component itself is another batch's deliverable
 * (handoffs/top-seam/top-seam-spec.md: one line at top centre, hardware
 * black, faint underglow in the page's complement); this placeholder holds
 * its desktop seat so the prototype's beat has something to breathe under,
 * and the handoff tells that batch what to claim:
 *
 * - delete this component and its rule in `mai.css`,
 * - carry `data-mai-pulse="seam"` on the real seam's line,
 * - keep the underglow on a `::after` reading `var(--page-complement)` —
 *   the breathing rule and amplitudes already exist there.
 *
 * Stand-down rule matches the radio dock's: the card route mounts no chrome,
 * so it mounts no seam.
 */
export function MaiSeam() {
  const pathname = usePathname();
  if (pathname === "/links") return null;
  return (
    <div className="mai-seam" data-mai-pulse="seam" aria-hidden="true">
      <span className="mai-seam__line" />
    </div>
  );
}
