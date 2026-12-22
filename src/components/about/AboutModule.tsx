import { aboutModule } from "@/content/about";
import { isFilled } from "@/content/shape";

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
            className="display text-title text-ink sm:text-heading"
          >
            {aboutModule.title}
          </h2>
        </div>
      </div>

      <div className="md:col-span-8">
        <div className="prose-archive wrap-long text-small text-ink-secondary">
          {aboutModule.paragraphs.map((p, i) => (
            <p key={i} dir="auto">
              {p}
            </p>
          ))}
        </div>

        <h3 className="mt-8 text-title text-ink">
          {aboutModule.thinking.title}
        </h3>
        {!isFilled(aboutModule.thinking.items) ? (
          <p className="mt-8 border-t border-rule pt-4 text-small text-ink-muted">
            Nothing written here yet.
          </p>
        ) : (
          <div className="mt-4 grid gap-x-8 gap-y-8 sm:grid-cols-2">
            {aboutModule.thinking.items.map((item) => (
              <div key={item.label} className="border-t border-rule pt-4">
                <h4 dir="auto" className="wrap-long text-small text-ink">
                  {item.label}
                </h4>
                <p dir="auto" className="mt-2 max-w-brief wrap-long text-small text-ink-muted">
                  {item.text}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
