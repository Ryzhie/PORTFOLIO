import { interestsModule } from "@/content/about";

export function InterestsModule() {
  return (
    <section
      aria-labelledby="interests-heading"
      className="grid gap-8 border-t border-rule pt-16 md:grid-cols-12"
    >
      <div className="max-w-brief space-y-2 md:col-span-4">
        <h2 id="interests-heading" className="display text-heading text-ink">
          {interestsModule.title}
        </h2>
        <p className="text-small text-ink-muted">{interestsModule.note}</p>
      </div>

      <div className="grid gap-8 md:col-span-8 sm:grid-cols-2">
        {interestsModule.groups.map((group) => (
          <div key={group.name} className="space-y-4">
            <h3 className="text-small font-medium text-ink">{group.name}</h3>
            <ul className="space-y-2 text-small text-ink-secondary">
              {group.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
