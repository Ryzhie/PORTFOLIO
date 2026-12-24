"use client";

import Link from "next/link";
import { siteConfig } from "@/content/site";

/**
 * The runtime failure boundary. A route that throws while rendering keeps the
 * shell and the visitor, and lands here instead of on the browser's own error
 * page: one sentence in the site's voice, a way to retry, and the pages below
 * so nothing is a dead end. `error.tsx` sits at the app root so it catches
 * every segment under it.
 */
export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const email = siteConfig.links[0];

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-page flex-col justify-center px-4 py-16 md:px-8">
      <p className="text-caption text-ink-muted">
        SKELETON: error kicker — the line above the heading.
      </p>
      <h1 className="display mt-4 max-w-brief text-mega text-ink">
        SKELETON: error heading — the page could not be drawn.
      </h1>
      <p className="mt-8 max-w-brief text-small text-ink-secondary">
        SKELETON: error body — what happened and what to do instead.
      </p>

      <div className="mt-8 flex flex-wrap gap-4">
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center border border-rule-strong bg-surface px-4 py-2 text-small text-ink transition-colors hover:border-accent hover:text-accent"
        >
          Try again
        </button>
        <Link
          href="/"
          className="inline-flex items-center border border-rule bg-surface px-4 py-2 text-small text-ink transition-colors hover:border-accent hover:text-accent"
        >
          Back to the index
        </Link>
      </div>

      <p className="mt-16 max-w-brief text-small text-ink-muted">
        SKELETON: error footline — the address to write to,{" "}
        <a href={email.href} className="link-dotted break-words text-ink">
          {email.value}
        </a>
        .
      </p>
    </main>
  );
}
