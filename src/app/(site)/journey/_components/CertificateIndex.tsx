"use client";

import { useEffect, useRef, useState } from "react";
import { certificates, certificateAlt, type Certificate } from "@/content/certificates";
import { CertificateShelf } from "./CertificateShelf";
import "./cert-index.css";

/**
 * One certificate as a row: its scan as a small plate, the title and issuer,
 * the result and the date. The whole row is the control that opens the scan
 * viewer, so the tap target is the row and there is one tab stop per record.
 */
function CertificateRow({
  certificate,
  index,
  onOpen,
}: {
  certificate: Certificate;
  index: number;
  onOpen: (index: number, opener: HTMLElement) => void;
}) {
  return (
    <li className="cert-row">
      <button
        type="button"
        className="cert-row__button"
        aria-haspopup="dialog"
        onClick={(event) => onOpen(index, event.currentTarget)}
      >
        <span className="cert-row__thumb">
          <img
            src={`/certificates/thumb/${certificate.slug}.webp`}
            width={certificate.thumbWidth}
            height={certificate.thumbHeight}
            alt=""
            loading="lazy"
            decoding="async"
          />
        </span>
        <span className="cert-row__body">
          <span className="cert-row__title wrap-long text-title text-ink">
            {certificate.title}
          </span>
          <span className="cert-row__issuer wrap-long text-caption text-ink-muted">
            {certificate.body}
          </span>
        </span>
        <span className="cert-row__meta">
          <span className="cert-row__result wrap-long text-small text-ink-secondary">
            {certificate.result}
          </span>
          <span className="cert-row__date font-mono text-caption text-ink-muted">
            {certificate.date}
          </span>
        </span>
        <span className="sr-only">Open the scan</span>
      </button>
    </li>
  );
}

/**
 * The full-record disclosure: a native <details> whose open panel floats over
 * what follows instead of pushing it down, so nothing below the band ever
 * moves. The panel holds the wall of all nineteen scans; opening one raises
 * the full-size scan in the shared modal <dialog>.
 *
 * A floating panel is an overlay, so it carries the overlay's keyboard
 * grammar: Escape closes it, and focus leaving it closes it too — the
 * popover pattern. Without the close-on-focusout, Tab from the panel's last
 * control would drop onto the links it paints over, where the visitor cannot
 * see the focus ring. Closing on the way out removes the float first, so the
 * element that receives focus is the one now on top.
 */
function AllCertificates({
  onOpen,
}: {
  onOpen: (index: number, opener: HTMLElement) => void;
}) {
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
        <span className="text-small text-ink">
          All {certificates.length} certificates
        </span>
        <span className="cert-expander__count text-caption text-ink-muted">
          The scans
        </span>
      </summary>
      <div className="cert-expander__panel">
        <CertificateShelf onOpen={onOpen} />
      </div>
    </details>
  );
}

/**
 * The certificates, at intake. The newest record is the featured pair above
 * (engraved plate beside its scan); here the selected distinctions sit in a
 * spacious list, and the full record — every scan with every fact the
 * document prints — lives behind the "All 19 certificates" disclosure.
 */
export function CertificateIndex() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const entry = openIndex === null ? null : certificates[openIndex];

  const open = (index: number, opener: HTMLElement) => {
    openerRef.current = opener;
    setOpenIndex(index);
  };

  const close = () => {
    setOpenIndex(null);
    openerRef.current?.focus();
  };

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
       On close, focus returns to the row or plate that opened the dialog. */
    dialog.tabIndex = -1;
    dialog.focus({ preventScroll: true });
  }, [openIndex]);

  const selected = certificates
    .map((certificate, index) => ({ certificate, index }))
    .filter(({ certificate, index }) => index > 0 && certificate.selected);

  return (
    <>
      <div className="cert-selected">
        <h3 className="text-small text-ink-muted">Selected</h3>
        <ul className="cert-list mt-4">
          {selected.map(({ certificate, index }) => (
            <CertificateRow
              key={certificate.slug}
              certificate={certificate}
              index={index}
              onOpen={open}
            />
          ))}
        </ul>
      </div>

      <AllCertificates onOpen={open} />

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
