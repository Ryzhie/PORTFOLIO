"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { siteConfig } from "@/content/site";
import { useExperienceSettings } from "../ExperienceSettingsProvider";

export function ThermalSlip() {
  const [copied, setCopied] = useState<string | null>(null);
  const { playTick } = useExperienceSettings();

  const copyText = async (label: string, val: string) => {
    playTick(760, 0.025);
    try {
      await navigator.clipboard.writeText(val);
      setCopied(label);
      setTimeout(() => setCopied(null), 1600);
    } catch {
      // clipboard blocked
    }
  };

  return (
    <div className="contact-card relative mx-auto max-w-xl font-mono text-xs text-ink-secondary">
      <div className="contact-card-sheen" aria-hidden="true" />
      <div className="relative p-6 sm:p-8">
        <div className="flex items-start justify-between gap-5 border-b border-rule pb-5">
          <div>
            <p className="text-[10px] uppercase tracking-[0.18em] text-accent">Open to conversation</p>
            <p className="mt-2 font-serif text-3xl text-ink">Say hello.</p>
          </div>
          <span className="contact-status"><span /> ONLINE</span>
        </div>

        <ul className="mt-5 space-y-1">
          {siteConfig.links.map((link) => (
            <li
              key={link.label}
              className="contact-row"
            >
              <span className="uppercase tracking-[0.12em] text-ink-muted">{link.label}</span>
              <button
                type="button"
                onClick={() => copyText(link.label, link.value)}
                className="inline-flex min-w-0 items-center gap-2 text-right text-ink transition-colors hover:text-accent"
              >
                <span className="truncate">{link.value}</span>
                {copied === link.label ? (
                  <Check className="h-3 w-3 text-accent" />
                ) : (
                  <Copy className="h-3 w-3 text-ink-muted" />
                )}
              </button>
            </li>
          ))}
        </ul>

        <div className="mt-6 flex items-center justify-between border-t border-rule pt-4 text-[10px] uppercase tracking-[0.14em] text-ink-muted">
          <span>RYZHE / CONTACT</span>
          <span>Replies welcome</span>
        </div>
      </div>
    </div>
  );
}
