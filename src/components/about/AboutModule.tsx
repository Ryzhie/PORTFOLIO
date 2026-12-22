import { aboutModule } from "@/content/about";

export function AboutModule() {
  return (
    <section aria-labelledby="about-heading" className="grid gap-8 md:grid-cols-12">
      <div className="space-y-2 md:col-span-4">
        <h2 id="about-heading" className="display text-heading text-ink">
          {aboutModule.title}
        </h2>
        <p className="text-small text-ink-muted">
          {aboutModule.pronunciation}
        </p>
      </div>

      <div className="space-y-8 md:col-span-8">
        <div className="max-w-measure space-y-4 text-body text-ink-secondary">
          {aboutModule.paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>

        <div className="grid gap-8 border-t border-rule pt-8 sm:grid-cols-2">
          {aboutModule.principles.map((item) => (
            <div key={item.label} className="space-y-2">
              <h3 className="text-small font-medium text-ink">{item.label}</h3>
              <p className="text-small text-ink-muted">{item.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
