import { aboutModule } from "@/content/about";
import { FadeIn } from "@/components/FadeIn";

export function AboutModule() {
  return (
    <section
      aria-labelledby="identity-heading"
      className="mt-16 grid gap-10 border-t border-rule pt-12 md:grid-cols-12"
    >
      <FadeIn className="md:col-span-4">
        <div>
          <p className="font-mono text-[11px] tracking-[0.14em] text-accent">
            {aboutModule.index}
          </p>
          <h2
            id="identity-heading"
            className="display mt-2 text-2xl text-ink sm:text-3xl"
          >
            {aboutModule.title}
          </h2>
          <p className="mt-2 font-mono text-xs text-ink-muted">
            {aboutModule.pronunciation}
          </p>
        </div>
      </FadeIn>

      <FadeIn delay={0.05} className="md:col-span-8">
        <div className="prose-archive text-[15px] text-ink-secondary">
          {aboutModule.paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>

        <h3 className="mt-10 font-mono text-[10px] uppercase tracking-[0.13em] text-ink-muted">
          {aboutModule.thinking.title}
        </h3>
        <div className="mt-4 grid gap-x-10 gap-y-6 sm:grid-cols-2">
          {aboutModule.thinking.items.map((item, i) => (
            <div key={item.label} className="border-t border-rule pt-4">
              <p className="font-mono text-[10px] text-accent">
                {String(i + 1).padStart(2, "0")}
              </p>
              <h4 className="mt-1.5 text-sm text-ink">{item.label}</h4>
              <p className="mt-1.5 max-w-[42ch] text-[13px] leading-relaxed text-ink-muted">
                {item.text}
              </p>
            </div>
          ))}
        </div>
      </FadeIn>
    </section>
  );
}
