import { aboutModule } from "@/content/about";
import { FadeIn } from "@/components/FadeIn";

export function AboutModule() {
  return (
    <section
      aria-labelledby="identity-heading"
      className="mt-16 grid gap-8 border-t border-rule pt-16 md:grid-cols-12"
    >
      <FadeIn className="md:col-span-4">
        <div>
          <p className="font-mono text-caption tracking-wide text-accent">
            {aboutModule.index}
          </p>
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
      </FadeIn>

      <FadeIn delay={0.05} className="md:col-span-8">
        <div className="prose-archive text-small text-ink-secondary">
          {aboutModule.paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>

        <h3 className="mt-8 font-mono text-caption uppercase tracking-wide text-ink-muted">
          {aboutModule.thinking.title}
        </h3>
        <div className="mt-4 grid gap-x-8 gap-y-8 sm:grid-cols-2">
          {aboutModule.thinking.items.map((item, i) => (
            <div key={item.label} className="border-t border-rule pt-4">
              <p className="font-mono text-caption text-accent">
                {String(i + 1).padStart(2, "0")}
              </p>
              <h4 className="mt-2 text-small text-ink">{item.label}</h4>
              <p className="mt-2 max-w-brief text-small text-ink-muted">
                {item.text}
              </p>
            </div>
          ))}
        </div>
      </FadeIn>
    </section>
  );
}
