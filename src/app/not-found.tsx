import type { Metadata } from "next";
import Link from "next/link";
import DodgeField from "@/components/bits/DodgeField";
import { siteConfig } from "@/content/site";

const SECTIONS = [
  {
    href: "/projects",
    label: "Projects",
    note: "Field notes on practical work, each labelled with how far it got.",
  },
  {
    href: "/writing",
    label: "Writing",
    note: "Essays and short notes, published when they are finished.",
  },
  {
    href: "/profile",
    label: "Profile",
    note: "The formal record: subjects, results, experience and skills.",
  },
  {
    href: "/about",
    label: "About",
    note: "What RYZHE is, the interests around it, and what is happening now.",
  },
];

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  const email = siteConfig.links[0];

  return (
    <div className="mx-auto max-w-[1180px] px-6 py-20 md:px-10 md:py-28">
      <h1 className="display max-w-[18ch] text-[clamp(2.5rem,7vw,4.75rem)] text-ink">
        Nothing is filed at this address.
      </h1>

      <p className="mt-6 max-w-[54ch] text-[15px] leading-relaxed text-ink-secondary">
        The link may be out of date, or the address may have a typo. Everything
        the archive holds is one of the pages below.
      </p>

      <DodgeField
        className="mt-10 border-y border-rule"
        fieldHeight={132}
        reach={64}
        radius={130}
        patience={2}
        fleeDuration={120}
        returnDuration={560}
        inkColor="var(--text-ink)"
        contrastColor="var(--bg-canvas)"
      >
        <Link
          href="/"
          className="inline-flex items-center border border-rule-strong bg-surface px-5 py-3 text-sm text-ink transition-colors hover:border-accent hover:text-accent"
        >
          Back to the index
        </Link>
      </DodgeField>

      <ul className="mt-6">
        {SECTIONS.map((section) => (
          <li key={section.href} className="border-b border-rule">
            <Link
              href={section.href}
              className="group grid gap-1 py-5 md:grid-cols-[11rem_1fr] md:items-baseline md:gap-x-6"
            >
              <span className="text-lg text-ink transition-colors group-hover:text-accent">
                {section.label}
              </span>
              <span className="max-w-[62ch] text-sm leading-relaxed text-ink-muted">
                {section.note}
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <p className="mt-12 max-w-[52ch] text-sm leading-relaxed text-ink-muted">
        If a link on this site sent you here, write to{" "}
        <a href={email.href} className="link-dotted text-ink">
          {email.value}
        </a>
        .
      </p>
    </div>
  );
}
