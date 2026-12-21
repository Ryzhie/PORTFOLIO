import { aboutModule } from "@/content/about";

export function AboutModule() {
  return (
    <section aria-labelledby="about-heading" className="grid gap-10 md:grid-cols-12">
      <div className="md:col-span-4 space-y-2">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
          {aboutModule.eyebrow}
        </p>
        <h2 id="about-heading" className="font-serif text-4xl text-ink">
          {aboutModule.title}
        </h2>
        <p className="font-mono text-xs text-ink-muted">
          {aboutModule.pronunciation}
        </p>
      </div>

      <div className="md:col-span-8 space-y-8">
        <div className="space-y-5 max-w-2xl text-base leading-relaxed text-ink-secondary">
          {aboutModule.paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>

        <div className="grid gap-6 sm:grid-cols-2 rule-t pt-8">
          {aboutModule.principles.map((item) => (
            <div key={item.label} className="space-y-1.5">
              <h3 className="font-mono text-xs uppercase tracking-[0.14em] text-ink">
                {item.label}
              </h3>
              <p className="text-sm leading-relaxed text-ink-muted">
                {item.text}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
