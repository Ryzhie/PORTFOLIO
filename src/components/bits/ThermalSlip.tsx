"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { siteConfig } from "@/content/site";
import { useExperienceSettings } from "../ExperienceSettingsProvider";

/**
 * Monospace thermal-receipt styled contact & disclosure slip.
 * Inspired by matthewtrent.me's printed receipt widget—adapted honestly for RYZHE.
 */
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
    <div className="relative mx-auto max-w-md border border-rule-strong bg-surface font-mono text-xs text-ink-secondary shadow-[0_14px_34px_rgba(0,0,0,0.22)]">
      {/* Perforated top strip */}
      <div
        aria-hidden="true"
        className="h-2 w-full border-b border-dashed border-rule-strong"
      />
      <div className="p-6 space-y-4">
        <div className="text-center space-y-1 border-b border-dashed border-rule-strong pb-4">
          <p className="text-sm font-semibold tracking-[0.22em] text-ink">
            *** RYZHE DISPATCH ***
          </p>
          <p className="text-[10px] uppercase tracking-[0.14em] text-ink-muted">
            Personal Identity · Rishi Patel · UK
          </p>
          <p className="text-[10px] text-ink-muted">
            STATUS: LIVING ARCHIVE // OPEN TO CONVERSATION
          </p>
        </div>

        <ul className="space-y-2.5">
          {siteConfig.links.map((link) => (
            <li
              key={link.label}
              className="flex items-center justify-between gap-2"
            >
              <span className="uppercase text-ink-muted">{link.label}</span>
              <span className="dotted-leader" aria-hidden="true" />
              <button
                type="button"
                onClick={() => copyText(link.label, link.value)}
                className="inline-flex items-center gap-1.5 text-ink hover:text-accent transition-colors"
              >
                <span>{link.value}</span>
                {copied === link.label ? (
                  <Check className="h-3 w-3 text-accent" />
                ) : (
                  <Copy className="h-3 w-3 text-ink-muted" />
                )}
              </button>
            </li>
          ))}
        </ul>

        <div className="border-t border-dashed border-rule-strong pt-4 text-center space-y-1.5">
          <p className="text-[10px] text-ink-muted">
            Replace placeholders in <span className="text-ink">src/content/site.ts</span>
          </p>
          <p className="text-[10px] tracking-[0.35em] text-ink-muted/70">
            ||||| || |||| ||| ||||| | ||||
          </p>
        </div>
      </div>
      {/* Perforated bottom strip */}
      <div
        aria-hidden="true"
        className="h-2 w-full border-t border-dashed border-rule-strong"
      />
    </div>
  );
}
