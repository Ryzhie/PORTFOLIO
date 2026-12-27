"use client";

import { certificates, certificateAlt } from "@/content/certificates";
import { HalftoneScan } from "@/components/certificate/HalftoneScan";
import "./shelf.css";

/**
 * The shelf is a wall of documents, not a gallery of cards: every record is the
 * scanned certificate itself. The dialog that opens a scan lives with the
 * index, so a row and a shelf plate share the same viewer and the same focus
 * return.
 */
export function CertificateShelf({
  onOpen,
}: {
  onOpen: (index: number, opener: HTMLElement) => void;
}) {
  return (
    <ul className="shelf">
      {certificates.map((certificate, index) => (
        <li key={certificate.slug} className="shelf-item">
          <button
            type="button"
            className="shelf-button"
            aria-haspopup="dialog"
            onClick={(event) => onOpen(index, event.currentTarget)}
          >
            <HalftoneScan
              src={`/certificates/thumb/${certificate.slug}.webp`}
              alt={certificateAlt(certificate)}
              width={certificate.thumbWidth}
              height={certificate.thumbHeight}
            />
            <span className="shelf-caption">
              <span className="block text-small text-ink">
                {certificate.result}
              </span>
              <span className="mt-1 block text-caption text-ink-secondary">
                {certificate.title}
              </span>
              <span className="mt-2 flex flex-wrap items-baseline justify-between gap-x-4 text-caption text-ink-muted">
                <span className="min-w-0">{certificate.body}</span>
                <span className="font-mono">{certificate.date}</span>
              </span>
              {certificate.scope && certificate.scope !== certificate.body ? (
                <span className="mt-1 block text-caption text-ink-muted">
                  {certificate.scope}
                </span>
              ) : null}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
