import Link from "next/link";
import { siteConfig } from "@/content/site";
import { MotionToggle } from "./interaction/MotionToggle";

const COLUMNS = [
  { href: "/projects", label: "Projects" },
  { href: "/writing", label: "Writing" },
  { href: "/profile", label: "Profile" },
  { href: "/about", label: "About" },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-rule">
      <div className="mx-auto max-w-[1180px] px-6 py-12 md:px-10">
        <div className="flex flex-col gap-10 md:flex-row md:justify-between">
          <div className="max-w-[34ch]">
            <p className="font-display text-lg tracking-[-0.03em] text-ink">
              RYZHE
            </p>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              A running record kept by Rishi Patel in Harrow, London. Built to
              stay useful after the applications are over.
            </p>
          </div>

          <div className="flex gap-14">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.13em] text-ink-muted">
                Pages
              </p>
              <ul className="mt-3 space-y-2">
                {COLUMNS.map((c) => (
                  <li key={c.href}>
                    <Link
                      href={c.href}
                      className="text-sm text-ink-secondary transition-colors hover:text-ink"
                    >
                      {c.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.13em] text-ink-muted">
                Elsewhere
              </p>
              <ul className="mt-3 space-y-2">
                {siteConfig.links.map((l) => (
                  <li key={l.label}>
                    <a
                      href={l.href}
                      target={l.href.startsWith("http") ? "_blank" : undefined}
                      rel={l.href.startsWith("http") ? "noreferrer" : undefined}
                      className="text-sm text-ink-secondary transition-colors hover:text-ink"
                    >
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-rule pt-5 text-[11px] text-ink-muted sm:flex-row sm:justify-between">
          <p>© 2026 Rishi Patel · RYZHE</p>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-5">
            <p>
              Press <span className="font-mono">t</span> to switch dark and paper.
            </p>
            <MotionToggle />
          </div>
        </div>
      </div>
    </footer>
  );
}
