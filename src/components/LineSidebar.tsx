"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useExperienceSettings } from "./ExperienceSettingsProvider";

const ITEMS = [
  ["/", "Home"],
  ["/projects", "Projects"],
  ["/writing", "Writing"],
  ["/profile", "Profile"],
  ["/about", "About"],
  ["/certificates", "Certificates"],
] as const;

export function LineSidebar() {
  const pathname = usePathname();
  const { playTick } = useExperienceSettings();

  return (
    <aside className="line-sidebar" aria-label="Archive navigation">
      <p className="line-sidebar-title">INDEX</p>
      <nav>
        {ITEMS.map(([href, label], index) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              onClick={() => playTick(520 + index * 28, 0.02)}
              className={`line-sidebar-link ${active ? "is-active" : ""}`}
            >
              <span>{String(index + 1).padStart(2, "0")}</span>
              <i aria-hidden="true" />
              <strong>{label}</strong>
            </Link>
          );
        })}
      </nav>
      <Link href="/#contact" onClick={() => playTick(720, 0.02)} className="line-sidebar-contact">Contact ↗</Link>
    </aside>
  );
}
