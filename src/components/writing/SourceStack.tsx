"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import "./SourceStack.css";

function renderNoteText(text: string) {
  return text.split(/(\[[^\]]+\]\([^)]+\))/g).map((part, i) => {
    const match = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    if (!match) return part;
    const [, label, href] = match;
    const className =
      "underline decoration-rule-strong underline-offset-4 transition-colors hover:text-accent hover:decoration-accent";
    return href.startsWith("/") ? (
      <Link key={`note-link-${i}`} href={href} className={className}>
        {label}
      </Link>
    ) : (
      <a
        key={`note-link-${i}`}
        href={href}
        rel="noreferrer"
        target="_blank"
        className={className}
      >
        {label}
      </a>
    );
  });
}

export interface SourceItem {
  /** Position in the set. The label is a count, so it is a real sequence. */
  id: number;
  /** The note or citation itself. Always rendered; never truncated in markup. */
  text: string;
  /** Where the claim came from, when there is somewhere to point at. */
  source?: {
    label: string;
    /** Absent means there is no address to open: render the label as text. */
    href?: string;
  };
}

function SourceEntry({
  item,
  open,
  onToggle,
  tint,
}: {
  item: SourceItem;
  open: boolean;
  onToggle: () => void;
  tint: string;
}) {
  return (
    <li
      id={`note-${item.id}`}
      className="source-card"
      data-open={open ? "true" : "false"}
      style={{ ["--tint" as string]: tint }}
    >
      <button
        type="button"
        className="source-head"
        aria-expanded={open}
        aria-controls={`note-body-${item.id}`}
        onClick={onToggle}
      >
        <span className="source-count text-caption" aria-hidden="true">
          {item.id}
        </span>
        <span className="source-label text-caption">
          {item.source?.label ?? `Note ${item.id}`}
        </span>
        <span className="source-marker" aria-hidden="true" />
      </button>

      <div className="source-body text-small" id={`note-body-${item.id}`}>
        <p dir="auto" className="wrap-long">
          {renderNoteText(item.text)}
        </p>

        {item.source &&
          (item.source.href ? (
            <a
              className="source-link text-caption"
              href={item.source.href}
              rel="noreferrer"
              target="_blank"
            >
              {item.source.label}
            </a>
          ) : (
            <p className="source-plain text-caption">{item.source.label}</p>
          ))}

        <a className="source-back tap text-caption" href={`#ref-${item.id}`}>
          Return to the text
        </a>
      </div>
    </li>
  );
}

/**
 * The endnotes, stacked until one is opened.
 *
 * Two behaviours worth keeping: every note is complete in the server HTML, so
 * a reader without JavaScript gets the whole set and CSS only collapses it
 * once the component has hydrated; and a link to `#note-2` from the body opens
 * that card rather than scrolling to a closed one.
 */
export function SourceStack({
  items,
  title = "Notes",
}: {
  items: SourceItem[];
  title?: string;
}) {
  const [open, setOpen] = useState<number | null>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    setLive(true);
    const fromHash = () => {
      const match = /^#note-(\d+)$/.exec(window.location.hash);
      if (match) setOpen(Number(match[1]));
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, []);

  if (items.length === 0) return null;

  const heading = items.length === 1 ? title.replace(/s$/, "") : title;

  return (
    <section
      aria-labelledby="notes-heading"
      className="source-stack"
      data-live={live ? "true" : "false"}
    >
      <h2 id="notes-heading" className="text-small text-ink">
        {heading}
        <span className="source-total text-caption">{items.length}</span>
      </h2>

      <ol className="source-list">
        {items.map((item, index) => (
          <SourceEntry
            key={item.id}
            item={item}
            open={open === item.id}
            tint={`color-mix(in oklab, var(--color-signal) ${12 + index * 8}%, var(--border-rule))`}
            onToggle={() => setOpen((current) => (current === item.id ? null : item.id))}
          />
        ))}
      </ol>
    </section>
  );
}
