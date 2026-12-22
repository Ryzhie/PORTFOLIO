import { interestsModule } from "@/content/about";
import { FadeIn } from "@/components/FadeIn";
import { CuriosityFolder } from "./CuriosityFolder";

export function InterestsModule() {
  return (
    <section
      aria-labelledby="interests-heading"
      className="mt-16 grid gap-10 border-t border-rule pt-12 md:grid-cols-12"
    >
      <FadeIn className="md:col-span-4">
        <div>
          <p className="font-mono text-[11px] tracking-[0.14em] text-accent">
            {interestsModule.index}
          </p>
          <h2
            id="interests-heading"
            className="display mt-2 text-2xl text-ink sm:text-3xl"
          >
            {interestsModule.title}
          </h2>
          <p className="mt-4 max-w-[30ch] text-[13px] leading-relaxed text-ink-muted">
            {interestsModule.note}
          </p>
          <CuriosityFolder />
        </div>
      </FadeIn>

      <FadeIn delay={0.05} className="md:col-span-8">
        <div className="grid gap-8 sm:grid-cols-3">
          {interestsModule.groups.map((group) => (
            <div key={group.name} className="border-t border-rule pt-4">
              <h3 className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink">
                {group.name}
              </h3>
              <ul className="mt-4 space-y-2.5">
                {group.items.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-sm leading-relaxed text-ink-secondary"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-accent"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </FadeIn>
    </section>
  );
}
