import type { Metadata } from "next";
import { writingEntries } from "@/content/writing";
import { WritingFilterClient } from "@/components/WritingFilterClient";

export const metadata: Metadata = {
  title: "Writing",
  description:
    "Long-form essays, technical reflections, and shorter notes or observations.",
};

export default function WritingPage() {
  return (
    <div className="mx-auto max-w-[820px] ed3-rail px-6 py-12 md:px-10 md:py-16 space-y-10">
      <header className="space-y-3">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent">
          Notebook
        </p>
        <h1 className="font-serif text-5xl text-ink">Writing</h1>
        <p className="max-w-xl text-sm leading-relaxed text-ink-secondary">
          Supports both long-form articles and shorter, dated notes or
          observations. Editable template slots are shown until real drafts are
          ready.
        </p>
      </header>

      <WritingFilterClient items={writingEntries} />
    </div>
  );
}
