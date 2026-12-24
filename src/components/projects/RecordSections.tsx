"use client";

import { useEffect, useRef } from "react";
import type { ReactNode, RefObject } from "react";
import type { ProjectEntry } from "@/content/projects";
import { emphasize } from "@/lib/emphasis";
import { Folio } from "@/components/Folio";
import { Annotated, MarginalNote } from "@/components/bits/MarginalNote";
import { ProgressBand } from "./ProgressBand";
import { WhatIHave } from "./WhatIHave";
import "./records.css";

function PlainList({ items }: { items: string[] }) {
  return (
    <ul className="plain-list">
      {items.map((item, i) => (
        <li key={i} className="text-small">
          <span dir="auto" className="wrap-long">
            {emphasize(item)}
          </span>
        </li>
      ))}
    </ul>
  );
}

type ThreadSection = {
  key: string;
  id: string;
  label: string;
  body: ReactNode;
  note?: ReactNode;
};

/**
 * The written part of a record as the thread: where it stands, what I have of
 * it, the objectives and the work behind them, and what the record will need.
 * A section exists when the entry has something to put in it; a note exists
 * when the record holds a fact the section's own sentence cannot.
 */
function threadSections(entry: ProjectEntry): ThreadSection[] {
  const sections: ThreadSection[] = [];

  if (entry.progress) {
    const slots = entry.progress.slots.length;
    sections.push({
      key: "progress",
      id: "where-it-stands",
      label: "Where it stands",
      body: <ProgressBand entry={entry} />,
      note: (
        <>
          <Annotated mark="ring">{slots}</Annotated> named slots, none filled — the
          next milestone is named when the record reaches one.
        </>
      ),
    });
  } else if (entry.holding || (entry.evidence && entry.evidence.length > 0)) {
    const plates = entry.evidence?.length ?? 0;
    sections.push({
      key: "have",
      id: "what-i-have-of-it",
      label: "What I have of it",
      body: <WhatIHave entry={entry} />,
      note:
        plates === 0
          ? "No photographs or measurements filed yet — the plate slots stay open until a real scan exists."
          : undefined,
    });
  }

  if (entry.motivation) {
    sections.push({
      key: "objective",
      id: "objective",
      label: "Objective",
      body: (
        <p dir="auto" className="wrap-long text-title text-ink">
          {emphasize(entry.motivation)}
        </p>
      ),
    });
  }

  if (entry.overview) {
    sections.push({
      key: "background",
      id: "background",
      label: "Background",
      body: (
        <p dir="auto" className="wrap-long text-small text-ink-secondary">
          {emphasize(entry.overview)}
        </p>
      ),
    });
  }

  if (entry.challenges) {
    sections.push({
      key: "investigation",
      id: "investigation",
      label: "Investigation",
      body: <PlainList items={entry.challenges} />,
    });
  }

  if (entry.decisions) {
    const count = entry.decisions.length;
    sections.push({
      key: "implementation",
      id: "implementation",
      label: "Implementation",
      body: <PlainList items={entry.decisions} />,
      note: (
        <>
          <Annotated mark="ring">{count}</Annotated> decisions filed — each one a
          rule the build itself follows.
        </>
      ),
    });
  }

  if (entry.lessons) {
    sections.push({
      key: "reflection",
      id: "reflection",
      label: "Reflection",
      body: <PlainList items={entry.lessons} />,
    });
  }

  if (entry.nextSteps) {
    const count = entry.nextSteps.length;
    sections.push({
      key: "next",
      id: "next-steps",
      label: "Next steps",
      body: <PlainList items={entry.nextSteps} />,
      note: (
        <>
          <Annotated mark="ring">{count}</Annotated>{" "}
          {count === 1 ? "step" : "steps"} open on the record, none closed by a claim.
        </>
      ),
    });
  }

  if (entry.needed && entry.needed.length > 0) {
    sections.push({
      key: "needed",
      id: "what-the-record-will-need",
      label: "What the record will need",
      body: <PlainList items={entry.needed} />,
    });
  }

  return sections;
}

/**
 * The thread's three motions and nothing else: the rail fills linearly with
 * the scroll (one passive listener, one write pass), each node fills once
 * when passed, each 4px mark wipes once on entering, each heading fades in
 * on its own line. Observers disconnect after firing; zero rAF; reduced
 * motion leaves everything drawn and starts no observer.
 */
function useThreadMotion(
  threadRef: RefObject<HTMLDivElement | null>,
  railRef: RefObject<HTMLDivElement | null>,
) {
  useEffect(() => {
    const thread = threadRef.current;
    const rail = railRef.current;
    if (!thread || !rail) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const writeRail = () => {
      const rect = thread.getBoundingClientRect();
      const total = rect.height - window.innerHeight * 0.5;
      const progress =
        total > 0
          ? Math.min(1, Math.max(0, (window.innerHeight * 0.5 - rect.top) / total))
          : 1;
      rail.style.transform = `scaleY(${progress.toFixed(4)})`;
    };

    if (reduced) {
      rail.style.transform = "scaleY(1)";
      return;
    }

    writeRail();
    window.addEventListener("scroll", writeRail, { passive: true });

    const observers: IntersectionObserver[] = [];

    const arm = (selector: string, rootMargin: string, threshold: number) => {
      const els = Array.from(thread.querySelectorAll<HTMLElement>(selector));
      if (els.length === 0) return;
      const io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const el = entry.target as HTMLElement;
            el.dataset.state = "shown";
            io.unobserve(el);
          }
        },
        { rootMargin, threshold },
      );
      observers.push(io);
      const height = window.innerHeight;
      for (const el of els) {
        const rect = el.getBoundingClientRect();
        const inView = rect.top < height * 0.96 && rect.bottom > 0;
        if (inView) {
          el.dataset.state = "shown";
        } else {
          el.dataset.state = "armed";
          io.observe(el);
        }
      }
    };

    /* marks and headings: wipe / fade once on entering */
    arm("[data-mark]", "0px 0px -4% 0px", 0);
    arm("[data-head]", "0px 0px -4% 0px", 0);

    /* nodes: hollow until the reading line passes them */
    const nodes = Array.from(thread.querySelectorAll<HTMLElement>("[data-node]"));
    if (nodes.length > 0) {
      const io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const el = entry.target as HTMLElement;
            el.dataset.passed = "true";
            io.unobserve(el);
          }
        },
        { rootMargin: "-50% 0px -50% 0px", threshold: 0 },
      );
      observers.push(io);
      const middle = window.innerHeight * 0.5;
      for (const node of nodes) {
        const rect = node.getBoundingClientRect();
        if (rect.bottom < middle) node.dataset.passed = "true";
        else io.observe(node);
      }
    }

    return () => {
      window.removeEventListener("scroll", writeRail);
      for (const io of observers) io.disconnect();
    };
  }, [threadRef, railRef]);
}

export function RecordSections({ entry }: { entry: ProjectEntry }) {
  const threadRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const sections = threadSections(entry);
  useThreadMotion(threadRef, railRef);

  if (sections.length === 0) return null;

  return (
    <div ref={threadRef} className="thread">
      <div className="thread-rail-wrap" aria-hidden="true">
        <div ref={railRef} className="thread-rail" />
      </div>
      <div className="record-folio">
        <Folio sections={sections.map(({ id, label }) => ({ id, label }))} />
      </div>
      {sections.map((section) => (
        <section key={section.key} className="thread-row" aria-labelledby={section.id}>
          <div className="thread-mark" data-mark aria-hidden="true" />
          <span className="thread-node" data-node aria-hidden="true" />
          <div className="thread-main">
            {section.note ? (
              <MarginalNote note={section.note}>
                <div className="section-head">
                  <h2 id={section.id} data-head className="font-mono text-caption">
                    {section.label}
                  </h2>
                  <div className="section-body">{section.body}</div>
                </div>
              </MarginalNote>
            ) : (
              <div className="section-head">
                <h2 id={section.id} data-head className="font-mono text-caption">
                  {section.label}
                </h2>
                <div className="section-body">{section.body}</div>
              </div>
            )}
          </div>
        </section>
      ))}
    </div>
  );
}
