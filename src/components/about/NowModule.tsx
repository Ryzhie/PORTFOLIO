import { nowModule } from "@/content/about";
import { isFilled } from "@/content/shape";

export function NowModule() {
  return (
    <section
      aria-labelledby="now-heading"
      className="mt-16 grid gap-8 border-t border-rule pt-16 md:grid-cols-12"
    >
      <div className="md:col-span-4">
        <div>
          <h2
            id="now-heading"
            className="display text-title text-ink sm:text-heading"
          >
            {nowModule.title}
          </h2>
          <p className="mt-2 font-mono text-caption text-ink-muted">
            {nowModule.updated}
          </p>
        </div>
      </div>

      <div className="md:col-span-8">
        {!isFilled(nowModule.items) ? (
          <p className="border-y border-rule py-4 text-small text-ink-muted">
            Nothing to report this month.
          </p>
        ) : (
        <dl className="divide-y divide-rule border-y border-rule">
          {nowModule.items.map((item) => (
            <div
              key={item.label}
              className="grid gap-2 py-4 sm:grid-cols-12 sm:gap-8"
            >
              <dt className="text-caption text-ink-muted sm:col-span-3">
                {item.label}
              </dt>
              <dd dir="auto" className="wrap-long text-small text-ink-secondary sm:col-span-9">
                {item.value}
              </dd>
            </div>
          ))}
        </dl>
        )}
      </div>
    </section>
  );
}
