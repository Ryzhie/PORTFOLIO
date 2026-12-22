import { nowModule } from "@/content/about";
import { FadeIn } from "@/components/FadeIn";

export function NowModule() {
  return (
    <section
      aria-labelledby="now-heading"
      className="mt-16 grid gap-8 border-t border-rule pt-16 md:grid-cols-12"
    >
      <FadeIn className="md:col-span-4">
        <div>
          <p className="font-mono text-caption tracking-wide text-accent">
            {nowModule.index}
          </p>
          <h2
            id="now-heading"
            className="display mt-2 text-title text-ink sm:text-heading"
          >
            {nowModule.title}
          </h2>
          <p className="mt-2 font-mono text-caption text-ink-muted">
            {nowModule.updated}
          </p>
        </div>
      </FadeIn>

      <FadeIn delay={0.05} className="md:col-span-8">
        <dl className="divide-y divide-rule border-y border-rule">
          {nowModule.items.map((item) => (
            <div
              key={item.label}
              className="grid gap-2 py-4 sm:grid-cols-12 sm:gap-8"
            >
              <dt className="font-mono text-caption uppercase tracking-wide text-accent sm:col-span-3">
                {item.label}
              </dt>
              <dd className="text-small text-ink-secondary sm:col-span-9">
                {item.value}
              </dd>
            </div>
          ))}
        </dl>
      </FadeIn>
    </section>
  );
}
