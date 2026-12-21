import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Writing",
  description:
    "Notes and essays by Rishi Patel, published when they are finished rather than to fill a page.",
};

export default function WritingPage() {
  return (
    <div className="mx-auto max-w-[1180px] px-6 py-16 md:px-10 md:py-24">
      <p className="font-mono text-[10px] uppercase tracking-[0.13em] text-ink-muted">
        Notebook
      </p>
      <h1 className="display mt-3 text-[clamp(2.5rem,6vw,4rem)] text-ink">
        Writing
      </h1>
      <p className="mt-5 max-w-[56ch] text-[15px] leading-relaxed text-ink-secondary">
        I would rather have an empty page than a padded one. Essays and notes
        will appear here as they are finished — most likely on how machine
        learning actually works, what a degree apprenticeship is really like,
        and the reading that changes my mind.
      </p>

      <div className="mt-14 border-t border-rule pt-8">
        <p className="text-sm text-ink-muted">
          Nothing published yet. The first entry is being written.
        </p>
        <p className="mt-6 max-w-[46ch] text-sm leading-relaxed text-ink-muted">
          If you would like to argue about something before it is written down,
          the inbox is open.
        </p>
      </div>
    </div>
  );
}
