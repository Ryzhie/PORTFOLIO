import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";

import { CodeSlots } from "./code-slots";

/**
 * /gate — the six-digit door, mounted on its own route.
 *
 * It is deliberately not in front of the site. The preview Rishi tests from his
 * phone is the site, and gating every route would lock him out of his own build.
 * Putting it in front is a matcher in middleware checking the `ryzhe_gate`
 * cookie this action sets; nothing here has to change.
 */
export const metadata: Metadata = {
  title: "Gate",
  robots: { index: false, follow: false },
};

export default function GatePage() {
  return (
    <div className="mx-auto max-w-page px-4 py-16 md:px-8 md:py-32">
      <h1 className="display max-w-brief text-display text-ink">
        Six digits stand between you and the archive.
      </h1>
      <p className="mt-8 max-w-brief text-small text-ink-secondary">
        The build behind this door is still being worked on. Once the code is
        right the door is remembered on this device for thirty days.
      </p>

      <div className="mt-16">
        <Suspense fallback={<CodeSlots />}>
          <Door />
        </Suspense>
      </div>

      <p className="mt-16 max-w-brief text-small text-ink-muted">
        Looked for this from somewhere else? Everything the archive holds is one
        of the pages in the{" "}
        <Link href="/" className="link-dotted text-ink">
          index
        </Link>
        .
      </p>
    </div>
  );
}

/** Reads the cookie this page's own action sets. Behind Suspense so the shell
 * stays static and the door streams its remembered state. */
async function Door() {
  const open = (await cookies()).get("ryzhe_gate")?.value === "open";
  return <CodeSlots alreadyOpen={open} />;
}
