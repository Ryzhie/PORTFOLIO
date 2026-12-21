import Link from "next/link";
import { siteConfig } from "@/content/site";

export function SiteFooter() {
  return (
    <footer className="relative z-10 pb-20">
      <div className="hatch-band" aria-hidden="true" />
      <div className="mx-auto max-w-[820px] ed3-rail px-6 py-12 md:px-10">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted mb-6">
          Or navigate by audience
        </p>

        <div className="grid gap-8 sm:grid-cols-3 text-sm">
          <div className="space-y-2.5">
            <h2 className="font-medium text-ink">Recruiters</h2>
            <p className="text-xs leading-relaxed text-ink-muted">
              Interested in degree apprenticeships, engineering, computing, and
              physics opportunities.
            </p>
            <div className="pt-1 flex flex-col gap-1.5 text-xs">
              <Link href="/profile" className="link-dotted w-fit text-ink-secondary">
                Open Rishi Patel Profile ↗
              </Link>
              <span className="font-mono text-[10px] text-ink-muted">
                CV PDF: [Add when ready]
              </span>
            </div>
          </div>

          <div className="space-y-2.5">
            <h2 className="font-medium text-ink">Builders &amp; Peers</h2>
            <p className="text-xs leading-relaxed text-ink-muted">
              Always glad to compare notes, learn from capable people, and talk
              through ideas honestly.
            </p>
            <div className="pt-1 flex flex-col gap-1.5 text-xs">
              <Link href="/projects" className="link-dotted w-fit text-ink-secondary">
                Explore Projects ↗
              </Link>
              <Link href="/writing" className="link-dotted w-fit text-ink-secondary">
                Read Writing &amp; Notes ↗
              </Link>
            </div>
          </div>

          <div className="space-y-2.5">
            <h2 className="font-medium text-ink">Elsewhere</h2>
            <ul className="space-y-1.5 text-xs">
              {siteConfig.links.map((link) => (
                <li
                  key={link.label}
                  className="flex items-center justify-between gap-2 text-ink-muted"
                >
                  <span>{link.label}</span>
                  <span className="font-mono text-[10px]">{link.value}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-5 rule-t flex flex-col gap-2 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            {siteConfig.name} ({siteConfig.owner}) © 2026
          </p>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em]">
            Keys: h · p · w · r · a · s · m · t
          </p>
        </div>
      </div>
    </footer>
  );
}
