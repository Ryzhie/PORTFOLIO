import { interestsModule } from "@/content/about";
import { isFilled } from "@/content/shape";
import { CuriosityFolder } from "./CuriosityFolder";

export function InterestsModule() {
  return (
    <section
      aria-labelledby="interests-heading"
      className="mt-16 grid gap-8 border-t border-rule pt-16 md:grid-cols-12"
    >
      <div className="md:col-span-4">
        <div>
          <h2
            id="interests-heading"
            className="display text-title text-ink sm:text-heading"
          >
            {interestsModule.title}
          </h2>
          <p className="mt-4 max-w-brief text-small text-ink-muted">
            {interestsModule.note}
          </p>
          <CuriosityFolder />
        </div>
      </div>

      <div className="md:col-span-8">
        {!isFilled(interestsModule.groups) ? (
          <p className="border-t border-rule pt-4 text-small text-ink-muted">
            Nothing listed yet. The interests that survive a year of being
            written down will appear here; the rest were enthusiasm.
          </p>
        ) : (
        <div className="grid gap-8 sm:grid-cols-3">
          {interestsModule.groups.map((group) => (
            <div key={group.name} className="border-t border-rule pt-4">
              <h3 className="text-small text-ink">
                {group.name}
              </h3>
              <ul className="mt-4 space-y-2">
                {group.items.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2 text-small text-ink-secondary"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-2 h-1 w-1 shrink-0 rounded-card bg-accent"
                    />
                    <span dir="auto" className="wrap-long">
                      {item}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        )}
      </div>
    </section>
  );
}
