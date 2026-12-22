import Link from "next/link";
import { projects } from "@/content/projects";
import { writingEntries } from "@/content/writing";

export function Contents() {
  const published = writingEntries.length;

  const doors = [
    {
      href: "/projects",
      title: "Projects",
      description: `${projects.length} field notes on what I have taken apart, each one labelled by how far it actually got.`,
    },
    {
      href: "/writing",
      title: "Writing",
      description:
        published === 0
          ? "Nothing published yet. Essays and notes go up when they are finished, not to fill the page."
          : `${published} published so far, with more going up as they are finished.`,
    },
    {
      href: "/profile",
      title: "Profile",
      description:
        "The formal layer underneath all of this: four A-Levels in progress, the GCSE record, the work I have been paid or asked to do, and an honest level for every skill.",
    },
  ];

  return (
    <section aria-labelledby="contents-heading" className="border-b border-rule">
      <div className="mx-auto max-w-page px-8 py-16 md:px-8 md:py-32">
        <h2
          id="contents-heading"
          className="display max-w-brief text-display text-ink"
        >
          Start anywhere.
        </h2>
        <p className="mt-4 max-w-measure text-small text-ink-secondary">
          Three sections that do not depend on each other. The archive runs from
          2025 to now, and everything in it sits at the level it actually
          reached: finished, ongoing, or still an experiment.
        </p>

        <ul className="mt-16 border-t border-rule">
          {doors.map((door) => (
            <li key={door.href} className="border-b border-rule">
              <Link
                href={door.href}
                className="group flex flex-col gap-4 py-8 md:flex-row md:items-baseline md:gap-x-16"
              >
                <span className="display text-display text-ink transition-colors group-hover:text-accent md:w-60 md:shrink-0">
                  {door.title}
                </span>
                <span className="max-w-measure text-small text-ink-secondary">
                  {door.description}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
