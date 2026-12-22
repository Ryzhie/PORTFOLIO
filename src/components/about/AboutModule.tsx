import { aboutModule } from "@/content/about";

export function AboutModule() {
  return (
    <section
      aria-labelledby="identity-heading"
      className="mt-16 grid gap-8 border-t border-rule pt-16 md:grid-cols-12"
    >
      <div className="md:col-span-4">
        <div>
          <h2
            id="identity-heading"
            className="display mt-2 text-title text-ink sm:text-heading"
          >
            {aboutModule.title}
          </h2>
          <p className="mt-2 font-mono text-caption text-ink-muted">
            {aboutModule.pronunciation}
          </p>
        </div>
      </div>

      <div className="md:col-span-8">
        <div className="prose-archive text-small text-ink-secondary">
          {aboutModule.paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>

        <h3 className="mt-8 font-mono text-caption uppercase tracking-wide text-ink-muted">
          {aboutModule.thinking.title}
        </h3>
        <div className="mt-4 grid gap-x-8 gap-y-8 sm:grid-cols-2">
          {aboutModule.thinking.items.map((item) => (
            <div key={item.label} className="border-t border-rule pt-4">
              <h4 className="text-small text-ink">{item.label}</h4>
              <p className="mt-2 max-w-brief text-small text-ink-muted">
                {item.text}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
