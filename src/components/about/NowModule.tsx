import { nowModule } from "@/content/about";

export function NowModule() {
  return (
    <section
      aria-labelledby="now-heading"
      className="grid gap-10 md:grid-cols-12 rule-t pt-16"
    >
      <div className="md:col-span-4 space-y-2">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
          {nowModule.eyebrow}
        </p>
        <h2 id="now-heading" className="font-serif text-4xl text-ink">
          {nowModule.title}
        </h2>
        <p className="font-mono text-[11px] text-ink-muted">
          {nowModule.updated}
        </p>
      </div>

      <div className="md:col-span-8 divide-y divide-rule rule-t rule-b">
        {nowModule.items.map((item) => (
          <div
            key={item.label}
            className="grid gap-2 py-5 sm:grid-cols-12 sm:gap-6"
          >
            <dt className="sm:col-span-3 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted">
              {item.label}
            </dt>
            <dd className="sm:col-span-9 text-sm leading-relaxed text-ink-secondary">
              {item.value}
            </dd>
          </div>
        ))}
      </div>
    </section>
  );
}
