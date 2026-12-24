import type { Metadata } from "next";
import Link from "next/link";
import DodgeField from "@/components/bits/DodgeField";
import { RyzheMark } from "@/components/RyzheMark";
import { siteConfig } from "@/content/site";

const SECTIONS = [
  { href: "/projects", label: "Projects", note: "SKELETON: index row 01 — the note beside the route." },
  { href: "/gallery", label: "Gallery", note: "SKELETON: index row 02 — the note beside the route." },
  { href: "/explorations", label: "Explorations", note: "SKELETON: index row 03 — the note beside the route." },
  { href: "/journey", label: "Journey", note: "SKELETON: index row 04 — the note beside the route." },
  { href: "/about", label: "About", note: "SKELETON: index row 05 — the note beside the route." },
];

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  const email = siteConfig.links[0];

  return (
    <div className="mx-auto max-w-page px-4 py-16 md:px-8 md:py-32">
      <RyzheMark
        className="h-24 w-auto text-ink-muted"
        weight="medium"
        title="RYZHE"
      />
      <h1 className="display mt-8 max-w-brief text-mega text-ink">
        SKELETON: not-found heading — nothing is filed at this address.
      </h1>

      <p className="mt-8 max-w-brief text-small text-ink-secondary">
        SKELETON: not-found body — the sentence that says why the reader is
        here.
      </p>

      <DodgeField
        className="mt-8 border-y border-rule"
        fieldHeight={132}
        reach={72}
        radius={140}
        patience={4}
      >
        <Link
          href="/"
          className="inline-flex items-center border border-rule-strong bg-surface px-4 py-4 text-small text-ink transition-colors hover:border-accent hover:text-accent"
        >
          Back to the index
        </Link>
      </DodgeField>

      <p className="mt-4 text-caption text-ink-muted">
        SKELETON: dodge-field note — the field the back control sits in.
      </p>

      <ul className="mt-8">
        {SECTIONS.map((section) => (
          <li key={section.href} className="border-b border-rule">
            <Link
              href={section.href}
              className="group flex flex-col gap-1 py-4 md:flex-row md:items-baseline md:gap-x-8"
            >
              <span className="text-title text-ink transition-colors group-hover:text-accent md:w-44 md:shrink-0">
                {section.label}
              </span>
              <span className="max-w-measure text-small text-ink-muted">
                {section.note}
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <p className="mt-16 max-w-brief text-small text-ink-muted">
        SKELETON: not-found footline — the address to write to,{" "}
        <a href={email.href} className="link-dotted break-words text-ink">
          {email.value}
        </a>
        .
      </p>
    </div>
  );
}
