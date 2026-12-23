"use client";

import type { ProjectEntry } from "@/content/projects";
import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { HalftoneRevealProps } from "@/components/bits/HalftoneReveal";
import { FigureCorners } from "./figureCorners";

/* Client boundary for the lazy plate below: ssr:false needs one, and the
   record's own copy stays server-rendered HTML (client components SSR too). */

/* The halftone plate is canvas code behind an <img> that already carries the
   scan. No record on the register has plates yet, so the component below
   returns null on both of them today — the chunk only fetches the day a
   plate actually renders. */
const HalftoneReveal = dynamic(() => import("@/components/bits/HalftoneReveal"), {
  ssr: false,
  loading: () => null,
}) as ComponentType<HalftoneRevealProps>;

/**
 * The artefact, or the plain admission that there isn't one yet. This is the
 * one block on a record that turns a description into a pointer, so it takes
 * either shape and nothing else: a link a reader can open, or a sentence
 * saying what is not published. Filed photographs, when an entry has any,
 * belong to it too.
 */
export function WhatIHave({ entry }: { entry: ProjectEntry }) {
  const holding = entry.holding;
  const plates = entry.evidence ?? [];

  if (!holding && plates.length === 0) return null;

  return (
    <section aria-labelledby="what-i-have" className="page-section mt-8 space-y-4 pt-8">
      <h2
        id="what-i-have"
        className="font-mono text-caption uppercase tracking-wide text-ink-muted"
      >
        What I have of it
      </h2>

      {holding &&
        ("href" in holding ? (
          <p dir="auto" className="max-w-measure wrap-long text-body text-ink-secondary">
            <a href={holding.href} className="link-dotted text-ink">
              {holding.label}
            </a>
            {" — "}
            {holding.detail}
          </p>
        ) : (
          <p dir="auto" className="max-w-measure wrap-long text-body text-ink-secondary">
            <span className="text-ink">Nothing yet.</span> {holding.missing}
          </p>
        ))}

      {plates.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          {plates.map((item) => (
            <figure key={item.src} className="figure-frame relative">
              <FigureCorners />
              <div className="relative aspect-square">
                <img
                  src={item.src}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 block h-full w-full object-cover grayscale"
                  decoding="async"
                />
                <HalftoneReveal src={item.src} mode="mono" />
              </div>
              <figcaption
                dir="auto"
                className="wrap-long border-t border-rule px-4 py-2 font-mono text-caption uppercase tracking-wide text-ink-muted"
              >
                {item.caption}
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </section>
  );
}
