"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { siteConfig } from "@/content/site";
import { LinkMark } from "./LinkMarks";

/**
 * The Elsewhere rows, dynamic by device.
 *
 * On a coarse pointer whose platform hints at a phone, Instagram and X try
 * their app first — the two schemes that are reliable and documented, and the
 * only two this page attempts; no invented scheme, and every other account
 * stays a plain web link because iOS and Android open those sites in the app
 * through universal links anyway. The anchor itself always carries the web
 * URL, so with JavaScript off, on desktop, and wherever the scheme goes
 * unanswered, the visitor lands on the same page they always did — the
 * fallback is the link, not a second code path.
 *
 * Detection is capability-based only: `pointer: coarse` plus the platform
 * hint in the user agent. No device model, no brand sniffing.
 */
const DEEP_LINKS: Record<string, { scheme: (value: string) => string }> = {
  Instagram: {
    scheme: (value) =>
      `instagram://user?username=${value
        .replace(/^https?:\/\/(www\.)?instagram\.com\//, "")
        .replace(/\/$/, "")}`,
  },
  X: {
    scheme: (value) =>
      `x://user?screen_name=${value
        .replace(/^https?:\/\/(www\.)?(x|twitter)\.com\//, "")
        .replace(/\/$/, "")}`,
  },
};

const FALLBACK_MS = 1200;

function wantsAppFirst(): boolean {
  if (typeof window === "undefined") return false;
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const phone =
    /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) &&
    !/Windows NT|Macintosh/i.test(navigator.userAgent);
  return coarse && phone;
}

function SocialRow({
  label,
  href,
  value,
}: {
  label: string;
  href: string;
  value: string;
}) {
  const [phone, setPhone] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    setPhone(wantsAppFirst());
    return () => window.clearTimeout(timer.current);
  }, []);

  const deep = DEEP_LINKS[label];

  const onClick = useCallback(
    (event: React.MouseEvent<HTMLAnchorElement>) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (!phone || !deep) return;
      event.preventDefault();
      window.clearTimeout(timer.current);
      const here = window.location.href;
      window.location.href = deep.scheme(value);
      // If the app answered, this document is hidden or gone. If it did not,
      // the web URL — the anchor's own address — takes the visitor after a
      // beat, so a scheme that goes nowhere still lands somewhere.
      timer.current = window.setTimeout(() => {
        if (!document.hidden && window.location.href === here) {
          window.location.href = href;
        }
      }, FALLBACK_MS);
    },
    [phone, deep, value, href]
  );

  return (
    <a
      href={href}
      onClick={onClick}
      data-pressable=""
      className="links-row"
      {...(href.startsWith("http") && !phone ? { target: "_blank", rel: "noreferrer" } : {})}
    >
      <span className="links-row__head">
        <LinkMark label={label} />
        <span className="text-title text-ink">{label}</span>
      </span>
      <span className="links-value font-mono text-small">
        <bdi>{value}</bdi>
      </span>
    </a>
  );
}

/** The card's Elsewhere list, one row per account in the site's own order. */
export function SocialList() {
  return (
    <>
      {siteConfig.links.map((link) => (
        <li key={link.label}>
          <SocialRow label={link.label} href={link.href} value={link.value} />
        </li>
      ))}
    </>
  );
}
