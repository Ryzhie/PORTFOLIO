import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";

import { CodeSlots } from "./code-slots";

/**
 * /gate — the access component, mounted on its own route and gating nothing.
 *
 * No middleware checks the `ryzhe_gate` cookie this page's action sets, and
 * nothing is stored behind that cookie: every route is public and in the
 * index. The component is here to be shown working, by address, not to keep
 * anything out — which is why the copy on this page claims no protection.
 */
export const metadata: Metadata = {
  title: "Access component",
  robots: { index: false, follow: false },
};

export default function GatePage() {
  return (
    <div className="gate-page mx-auto max-w-page px-4 py-16 md:px-8 md:py-32">
      <h1 className="display max-w-brief text-display text-ink">
        The access component, running on its own page.
      </h1>
      <p className="mt-8 max-w-brief text-small text-ink-secondary">
        Six digits, checked on the server: the code never reaches the browser, a
        wrong guess waits a moment, and eight tries in a minute closes the
        window. An accepted code is remembered on this device for thirty days.
      </p>
      <p className="mt-4 max-w-brief text-small text-ink-secondary">
        Nothing on this site is behind it. Every page is public and linked from
        the index; this one is reachable by address and keeps nothing out. It is
        here because the component exists, and a working example beats a
        description of one.
      </p>

      <div className="gate-door mt-16">
        <Suspense fallback={<CodeSlots />}>
          <Door />
        </Suspense>
      </div>

      <p className="mt-16 max-w-brief text-small text-ink-muted">
        Everything the archive holds is a page in the{" "}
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
