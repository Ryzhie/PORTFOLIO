import { interestsModule } from "@/content/about";

export function InterestsModule() {
  return (
    <section
      aria-labelledby="interests-heading"
      className="grid gap-10 md:grid-cols-12 rule-t pt-16"
    >
      <div className="md:col-span-4 space-y-2">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
          {interestsModule.eyebrow}
        </p>
        <h2 id="interests-heading" className="font-serif text-4xl text-ink">
          {interestsModule.title}
        </h2>
        <p className="text-xs leading-relaxed text-ink-muted max-w-xs pt-2">
          {interestsModule.note}
        </p>
      </div>

      <div className="md:col-span-8 grid gap-8 sm:grid-cols-2">
        {interestsModule.groups.map((group) => (
          <div key={group.name} className="rule-all bg-surface/50 p-6 space-y-4">
            <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink">
              {group.name}
            </h3>
            <ul className="space-y-2 text-sm text-ink-secondary">
              {group.items.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span className="mt-2 h-1 w-1 rounded-full bg-accent shrink-0" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
