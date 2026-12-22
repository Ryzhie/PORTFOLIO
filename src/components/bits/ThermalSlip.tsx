"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { siteConfig } from "@/content/site";
import { useExperienceSettings } from "../ExperienceSettingsProvider";

/**
 * Contact slip, set like a printed receipt: monospace, dashed perforations,
 * no elevation. The typeface is the object here, not decoration.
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
    <div className="mx-auto max-w-brief border border-rule-strong bg-surface font-mono text-small text-ink-secondary">
      <div aria-hidden="true" className="h-2 w-full border-b border-dashed border-rule-strong" />
      <div className="space-y-4 p-8">
        <div className="space-y-2 border-b border-dashed border-rule-strong pb-4 text-center">
          <p className="text-body font-semibold text-ink">RYZHE DISPATCH</p>
          <p className="text-caption text-ink-muted">
            Personal identity, Rishi Patel, United Kingdom
          </p>
        </div>

        <ul className="space-y-2">
          {siteConfig.links.map((link) => (
            <li key={link.label} className="flex items-center gap-2">
              <span className="text-ink-muted">{link.label}</span>
              <span className="dotted-leader" aria-hidden="true" />
              <button
                type="button"
                onClick={() => copyText(link.label, link.value)}
                className="inline-flex items-center gap-2 text-ink transition-colors hover:text-accent"
              >
                <span className="break-all text-left">{link.value}</span>
                {copied === link.label ? (
                  <Check className="h-3 w-3 shrink-0 text-accent" />
                ) : (
                  <Copy className="h-3 w-3 shrink-0 text-ink-muted" />
                )}
              </button>
            </li>
          ))}
        </ul>

        <p className="border-t border-dashed border-rule-strong pt-4 text-center text-caption text-ink-muted">
          Open to conversation.
        </p>
      </div>
      <div aria-hidden="true" className="h-2 w-full border-t border-dashed border-rule-strong" />
    </div>
  );
}
