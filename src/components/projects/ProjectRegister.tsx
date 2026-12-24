"use client";

import Link from "next/link";
import { useEffect } from "react";
import type { MouseEvent, ReactNode } from "react";
import type { ProjectEntry } from "@/content/projects";
import { firstSentence } from "@/lib/summary";
import { formatDay } from "@/lib/dates";
import { Annotated, MarginalNote } from "@/components/bits/MarginalNote";
import { StatusArc } from "./StatusArc";
import { FigureCorners } from "./figureCorners";
import { readTransit, writeTransit } from "./transit";
import "./records.css";

/**
 * The marginal fact a row carries: the status behind the sentence, never
 * decoration. Both notes are read from the record's own data.
 */
function registerNote(entry: ProjectEntry): ReactNode {
  if (entry.progress) {
    return (
      <>
        A coursework record, shared while it runs —{" "}
        <Annotated mark="ring">{entry.progress.slots.length}</Annotated> named slots
        wait for evidence, and no stage is claimed before it exists. Last verified{" "}
        <time dateTime={entry.progress.lastVerified}>
          {formatDay(entry.progress.lastVerified)}
        </time>
        .
      </>
    );
  }
  if (entry.holding && "href" in entry.holding && entry.tags.length > 0) {
    return (
      <>
        Filed with <Annotated mark="ring">{entry.tags.length}</Annotated> tools and one
        public holding — {entry.holding.detail}
      </>
    );
  }
  return null;
}

function onRowClick(event: MouseEvent<HTMLAnchorElement>, entry: ProjectEntry) {
  if (
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    event.button !== 0 ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return;
  }
  const link = event.currentTarget;
  const title = link.querySelector<HTMLElement>(".row-title");
  const row = link.closest<HTMLElement>(".register-row");
  if (!title || !row) return;
  event.preventDefault();
  const rect = link.getBoundingClientRect();
  const titleRect = title.getBoundingClientRect();
  writeTransit({
    text: title.textContent ?? entry.title,
    rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
    titleRect: {
      left: titleRect.left,
      top: titleRect.top,
      width: titleRect.width,
      height: titleRect.height,
    },
    rowId: entry.slug,
    scrollY: window.scrollY,
    target: link.getAttribute("href") ?? `/projects/${entry.slug}`,
  });
  /* the slot empties as the plate is pulled, then the document leaves */
  row.dataset.slot = "open";
  window.setTimeout(() => {
    window.location.href = link.getAttribute("href") ?? `/projects/${entry.slug}`;
  }, 90);
}

function RegisterRow({ entry }: { entry: ProjectEntry }) {
  const note = registerNote(entry);
  const link = (
    <Link
      href={`/projects/${entry.slug}`}
      data-record-row={entry.slug}
      className="row-link"
      onClick={(event) => onRowClick(event, entry)}
    >
      <span className="row-head">
        <span className="row-main">
          <span dir="auto" className="row-title wrap-long text-title font-medium">
            {entry.title}
          </span>
          {/* The row carries the record's first sentence only: the rest of
              the summary speaks for the record page the row points into. */}
          <span dir="auto" className="row-desc wrap-long text-small">
            {firstSentence(entry.summary)}
          </span>
          <span className="row-meta-inline font-mono text-caption text-ink-muted">
            {entry.status}
            {entry.category ? `, ${entry.category}` : ""}
            {entry.year ? `, ${entry.year}` : ""}
          </span>
        </span>
        <span className="row-meta">
          <StatusArc status={entry.status} />
          {entry.category && (
            <span className="font-mono text-caption text-ink-muted">{entry.category}</span>
          )}
          {entry.year && (
            <time dateTime={entry.year} className="font-mono text-caption text-ink-muted">
              {entry.year}
            </time>
          )}
        </span>
      </span>
    </Link>
  );

  return (
    <li className="register-row">
      <span className="slot-frame" aria-hidden="true" />
      <span className="row-node" aria-hidden="true" />
      <div className="row-body">
        {note ? <MarginalNote note={note}>{link}</MarginalNote> : link}
      </div>
    </li>
  );
}

/**
 * The register at zero. An empty register is a real state — the site is
 * allowed to file nothing — so it says so rather than padding itself.
 */
function EmptyRegister() {
  return (
    <div className="figure-frame relative mt-8">
      <FigureCorners />
      <div
        aria-hidden="true"
        className="dither-grid pointer-events-none absolute inset-0 text-ink-muted opacity-20"
      />
      <div className="relative space-y-4 px-8 py-16 text-center">
        <p className="page-ink font-mono text-caption uppercase tracking-wide">
          Nothing filed here yet
        </p>
        <p className="mx-auto max-w-brief text-small text-ink-secondary">
          An entry appears here once the work produces something worth
          recording — until then this page says so rather than padding itself.
        </p>
      </div>
    </div>
  );
}

/**
 * The register: a rail through the rows, a node per record, the title, one
 * sentence, the status and the marginal fact behind it. The register pull
 * hands a row's rect to the record plate; on return the slot refills, the
 * scroll position and the focus come back exactly.
 */
export function ProjectRegister({ entries }: { entries: ProjectEntry[] }) {
  useEffect(() => {
    const transit = readTransit();
    if (!transit || !transit.returning) {
      writeTransit(null);
      return;
    }
    const row = document.querySelector<HTMLElement>(
      `[data-record-row="${transit.rowId}"]`,
    );
    const wrap = row?.closest<HTMLElement>(".register-row");
    if (!row || !wrap) {
      writeTransit(null);
      return;
    }
    window.scrollTo({ top: transit.scrollY, behavior: "instant" });
    wrap.dataset.slot = "open";
    row.focus({ preventScroll: true });
    const refill = window.setTimeout(() => {
      wrap.dataset.slot = "refill";
    }, 240);
    const clear = window.setTimeout(() => {
      delete wrap.dataset.slot;
      writeTransit(null);
    }, 720);
    return () => {
      window.clearTimeout(refill);
      window.clearTimeout(clear);
    };
  }, []);

  return (
    <section aria-label="Project register">
      {entries.length === 0 ? (
        <EmptyRegister />
      ) : (
        <div className="register">
          <div className="register-rail" aria-hidden="true" />
          <ol>
            {entries.map((entry) => (
              <RegisterRow key={entry.slug} entry={entry} />
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
