"use client";

import { useEffect, useRef, useState } from "react";
import { certificates, certificateAlt } from "@/content/certificates";
import { HalftoneScan } from "@/components/certificate/HalftoneScan";
import "./shelf.css";

/**
 * The shelf is a wall of documents, not a gallery of cards: every record is the
 * scanned certificate itself, and opening one raises the full-size scan in a
 * modal <dialog> — native focus trapping, native Escape, focus returned to the
 * plate that opened it.
 */
export function CertificateShelf() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openers = useRef<(HTMLButtonElement | null)[]>([]);
  const entry = openIndex === null ? null : certificates[openIndex];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (openIndex === null) {
      if (dialog.open) dialog.close();
      return;
    }
    if (!dialog.open) dialog.showModal();
    /* The dialog takes focus itself, so a screen reader announces the dialog
       by its name and Tab walks its few controls from the top (the engine's
       own dialog focusing steps land on the last control here, measured).
       On close, focus returns to the plate that opened the dialog. */
    dialog.tabIndex = -1;
    dialog.focus({ preventScroll: true });
  }, [openIndex]);

  const close = () => {
    const index = openIndex;
    setOpenIndex(null);
    if (index !== null) openers.current[index]?.focus();
  };

  return (
    <>
      <ul className="shelf">
        {certificates.map((certificate, index) => (
          <li key={certificate.slug} className="shelf-item">
            <button
              ref={(node) => {
                openers.current[index] = node;
              }}
              type="button"
              className="shelf-button"
              aria-haspopup="dialog"
              onClick={() => setOpenIndex(index)}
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

      <dialog
        ref={dialogRef}
        className="cert-dialog"
        aria-labelledby="certificate-viewer-title"
        onClose={close}
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
      >
        {entry ? (
          <div className="cert-viewer">
            <figure className="cert-viewer-figure">
              <img
                className="cert-viewer-scan"
                src={`/certificates/${entry.slug}.webp`}
                width={entry.width}
                height={entry.height}
                alt={certificateAlt(entry)}
                decoding="async"
              />
            </figure>
            <div className="cert-viewer-facts">
              <div>
                <h3
                  id="certificate-viewer-title"
                  className="display text-title text-ink"
                >
                  {entry.title}
                </h3>
                <p className="mt-2 text-small text-ink-secondary">
                  {entry.body}
                </p>
              </div>
              <dl className="divide-y divide-rule border-y border-rule">
                <div className="flex items-baseline justify-between gap-4 py-2">
                  <dt className="text-caption text-ink-muted">Award</dt>
                  <dd className="text-right text-small text-ink">
                    {entry.result}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 py-2">
                  <dt className="text-caption text-ink-muted">Date printed</dt>
                  <dd className="font-mono text-caption text-ink">
                    {entry.date}
                  </dd>
                </div>
                {entry.scope ? (
                  <div className="flex items-baseline justify-between gap-4 py-2">
                    <dt className="text-caption text-ink-muted">Where</dt>
                    <dd className="text-right text-small text-ink-secondary">
                      {entry.scope}
                    </dd>
                  </div>
                ) : null}
              </dl>
              <div className="mt-auto flex items-baseline justify-between gap-4">
                <a
                  href={`/certificates/${entry.slug}.webp`}
                  className="link-dotted text-small text-ink-secondary"
                  target="_blank"
                  rel="noreferrer"
                >
                  Open the scan in a new tab
                </a>
                <button
                  type="button"
                  className="rule-all bg-surface px-4 py-2 text-small text-ink transition-colors hover:bg-hover"
                  onClick={close}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </dialog>
    </>
  );
}
