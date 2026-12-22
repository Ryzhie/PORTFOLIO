import { nowModule } from "@/content/about";

export function NowModule() {
  return (
    <section
      aria-labelledby="now-heading"
      className="grid gap-8 border-t border-rule pt-16 md:grid-cols-12"
    >
      <div className="space-y-2 md:col-span-4">
        <h2 id="now-heading" className="display text-heading text-ink">
          {nowModule.title}
        </h2>
        <p className="text-small text-ink-muted">{nowModule.updated}</p>
      </div>

      <dl className="divide-y divide-rule border-t border-rule md:col-span-8">
        {nowModule.items.map((item) => (
          <div key={item.label} className="grid gap-2 py-4 sm:grid-cols-12 sm:gap-8">
            <dt className="text-caption text-ink-muted sm:col-span-3">
              {item.label}
            </dt>
            <dd className="text-small text-ink-secondary sm:col-span-9">
              {item.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
