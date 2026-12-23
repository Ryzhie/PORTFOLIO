import { certificates } from "@/content/certificates";
import { CertificateShelf } from "./CertificateShelf";
import "./cert-index.css";

/**
 * The certificates, compressed. The record itself is a compact index — one
 * row per certificate, every fact the document prints, its title linking
 * straight to the scan — and the plate wall of scans lives behind a native
 * <details> expander below it. A closed details keeps the wall out of the
 * way and its scans unfetched; opened, the panel overlays what follows
 * instead of pushing it down, so nothing below the band ever moves.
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

      <details className="cert-expander">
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
    </>
  );
}
