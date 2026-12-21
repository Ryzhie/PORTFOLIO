import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Certificates",
  description: "The RYZHE certificates archive, published only after verification.",
};

const candidates = [
  ["UKMT Intermediate Maths Challenge", "2025", "Bronze"],
  ["UKMT Senior Maths Challenge", "2025", "Bronze"],
  ["UKMT Senior Maths Challenge", "2026", "Bronze"],
  ["UK Bebras", "2024", "Distinction"],
  ["Jack Petchey Speak Out", "—", "Achievement"],
];

export default function CertificatesPage() {
  return (
    <div className="mx-auto max-w-[820px] ed3-rail px-6 py-12 md:px-10 md:py-16">
      <header className="max-w-xl space-y-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent">Archive / evidence</p>
        <h1 className="font-serif text-5xl tracking-tight text-ink">Certificates.</h1>
        <p className="text-sm leading-relaxed text-ink-secondary">
          A quiet index of achievements. Each scan will be published only after the original has been checked and private details have been removed.
        </p>
      </header>

      <section className="mt-12" aria-labelledby="certificate-index">
        <div className="mb-4 flex items-baseline justify-between border-b border-rule pb-3">
          <h2 id="certificate-index" className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">Verification queue</h2>
          <span className="font-mono text-[10px] text-ink-muted">{candidates.length} records</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {candidates.map(([title, year, level], index) => (
            <article key={`${title}-${year}`} className="certificate-card">
              <div className="certificate-halftone" aria-hidden="true" />
              <div className="relative flex min-h-48 flex-col justify-between p-5">
                <div className="flex items-start justify-between gap-4">
                  <span className="font-mono text-[10px] text-accent">0{index + 1}</span>
                  <span className="certificate-lock">NOT YET PUBLISHED</span>
                </div>
                <div>
                  <h3 className="font-serif text-2xl leading-none text-ink">{title}</h3>
                  <div className="mt-4 flex gap-3 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                    <span>{year}</span><span>{level}</span>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
