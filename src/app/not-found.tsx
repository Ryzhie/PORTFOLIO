import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import DodgeField from "@/components/bits/DodgeField";
import { siteConfig } from "@/content/site";

const SECTIONS = [
  {
    href: "/projects",
    index: "01",
    label: "Projects",
    note: "Field notes on practical work, each labelled with how far it got.",
  },
  {
    href: "/writing",
    index: "02",
    label: "Writing",
    note: "Essays and short notes, published when they are finished.",
  },
  {
    href: "/profile",
    index: "03",
    label: "Profile",
    note: "The formal record: subjects, results, experience and skills.",
  },
  {
    href: "/about",
    index: "04",
    label: "About",
    note: "What RYZHE is, the interests around it, and what is happening now.",
  },
];

export default function NotFound() {
  const email = siteConfig.links[0];

  return (
    <div className="mx-auto max-w-[1180px] px-6 py-20 md:px-10 md:py-28">
      <p className="flex items-center gap-3 font-mono text-[11px] tracking-[0.12em] text-ink-muted">
        <span className="h-px w-8 bg-ink-muted/60" aria-hidden="true" />
        404 · No entry
      </p>

      <h1 className="display mt-6 max-w-[18ch] text-[clamp(2.5rem,7vw,4.75rem)] text-ink">
        Nothing is filed at this address.
      </h1>

      <p className="mt-6 max-w-[54ch] text-[15px] leading-relaxed text-ink-secondary">
        The link may be out of date, or the address may have a typo.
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
          className="group inline-flex items-center gap-2.5 border border-rule-strong bg-surface px-5 py-3 text-sm text-ink transition-colors hover:border-accent hover:text-accent"
        >
          Back to the index
          <ArrowUpRight
            size={14}
            className="transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
          />
        </Link>
      </DodgeField>

      <ul className="mt-6">
        {SECTIONS.map((section) => (
          <li key={section.href} className="border-b border-rule">
            <Link
              href={section.href}
              className="group grid grid-cols-[2.5rem_1fr] items-baseline gap-x-4 gap-y-1 py-5 md:grid-cols-[3rem_11rem_1fr] md:gap-x-6"
            >
              <span className="font-mono text-[11px] text-ink-muted">
                {section.index}
              </span>
              <span className="text-lg text-ink transition-colors group-hover:text-accent">
                {section.label}
              </span>
              <span className="col-start-2 max-w-[62ch] text-sm leading-relaxed text-ink-muted md:col-start-3">
                {section.note}
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <p className="mt-12 max-w-[52ch] text-sm leading-relaxed text-ink-muted">
        If a link on this site sent you here, tell me —{" "}
        <a href={email.href} className="link-dotted text-ink">
          {email.value}
        </a>
        .
      </p>
    </div>
  );
}
