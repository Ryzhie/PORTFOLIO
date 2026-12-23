"use client";

import { useEffect, useRef } from "react";
import { certificates } from "@/content/certificates";
import { CertificateShelf } from "./CertificateShelf";
import "./cert-index.css";

/**
 * The scans expander: a native <details> whose open panel floats over what
 * follows instead of pushing it down, so nothing below the band ever moves.
 *
 * A floating panel is an overlay, so it carries the overlay's keyboard
 * grammar: Escape closes it, and focus leaving it closes it too — the
 * popover pattern. Without the close-on-focusout, Tab from the panel's last
 * control would drop onto the links it paints over, where the visitor cannot
 * see the focus ring. Closing on the way out removes the float first, so the
 * element that receives focus is the one now on top.
 */
export function ScansExpander() {
  const details = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const node = details.current;
    if (!node) return undefined;
    const close = () => {
      node.open = false;
    };
    const onKeyDown = (event: KeyboardEvent) => {
      /* The scans' own dialog owns Escape while it is open: it closes on its
         own grammar and returns focus into this panel, and closing the panel
         under it would strand the dialog mid-exit (measured: its close
         animation never finishes in a hidden subtree). */
      if (node.querySelector("dialog[open]")) return;
      if (event.key === "Escape") {
        event.preventDefault();
        close();
      }
    };
    const onFocusOut = (event: FocusEvent) => {
      if (!node.open) return;
      const next = event.relatedTarget;
      /* A null related target is the engine's wrap through <body> — from an
         overlay's last control back to its first — and not a handoff: the
         focus that follows decides, and it is already back inside. Only a
         real element landing outside closes the panel. */
      if (!(next instanceof Element)) return;
      if (node.contains(next)) return;
      /* Focus stepping into a scan's modal dialog (top layer) must not tear
         the panel down beneath it: the dialog's own close returns focus to
         the shelf plate that opened it, which lives in this panel. */
      if (next.closest("dialog[open]")) return;
      node.open = false;
    };
    node.addEventListener("keydown", onKeyDown);
    node.addEventListener("focusout", onFocusOut);
    return () => {
      node.removeEventListener("keydown", onKeyDown);
      node.removeEventListener("focusout", onFocusOut);
    };
  }, []);

  return (
    <details ref={details} className="cert-expander">
      <summary className="cert-expander__summary" data-pressable>
        <span className="cert-expander__cross" aria-hidden="true" />
        <span className="text-small text-ink">The scans</span>
        <span className="cert-expander__count font-mono text-caption text-ink-muted">
          {certificates.length}
        </span>
      </summary>
      <div className="cert-expander__panel">
        <CertificateShelf />
      </div>
    </details>
  );
}

/**
 * The certificates, compressed. The record itself is a compact index — one
 * row per certificate, every fact the document prints, its title linking
 * straight to the scan — and the plate wall of scans lives behind the
 * expander below it.
 */
export function CertificateIndex() {
  return (
    <>
      <ul className="cert-index mt-8 grid gap-x-8 sm:grid-cols-2">
        {certificates.map((certificate) => (
          <li
            key={certificate.slug}
            className="border-b border-rule py-2"
          >
            <div className="flex flex-wrap items-baseline gap-x-4">
              <a
                href={`/certificates/${certificate.slug}.webp`}
                target="_blank"
                rel="noreferrer"
                aria-label={`${certificate.title}, the scan`}
                className="tap min-w-0 wrap-long link-dotted page-link text-small text-ink"
              >
                {certificate.title}
              </a>
              <span className="ml-auto shrink-0 text-right text-small text-ink-secondary">
                {certificate.result}
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-baseline gap-x-4">
              <p className="min-w-0 wrap-long text-caption text-ink-muted">
                {certificate.body}
                {certificate.scope && certificate.scope !== certificate.body
                  ? `, ${certificate.scope}`
                  : null}
              </p>
              <span className="ml-auto shrink-0 font-mono text-caption text-ink-muted">
                {certificate.date}
              </span>
            </div>
          </li>
        ))}
      </ul>

      <ScansExpander />
    </>
  );
}
