import Link from "next/link";
import { projects } from "@/content/projects";
import { writingEntries } from "@/content/writing";

export function Contents() {
  const published = writingEntries.filter((w) => w.status === "published").length;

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
      <div className="mx-auto max-w-[1180px] px-6 py-16 md:px-10 md:py-24">
        <h2
          id="contents-heading"
          className="display max-w-[24ch] text-[clamp(1.9rem,3.6vw,3rem)] text-ink"
        >
          Start anywhere.
        </h2>
        <p className="mt-5 max-w-[58ch] text-[15px] leading-relaxed text-ink-secondary">
          Three sections that do not depend on each other. The archive runs from
          2025 to now, and everything in it sits at the level it actually
          reached: finished, ongoing, or still an experiment.
        </p>

        <ul className="mt-12 border-t border-rule">
          {doors.map((door) => (
            <li key={door.href} className="border-b border-rule">
              <Link
                href={door.href}
                className="group grid gap-y-3 py-8 md:grid-cols-[15rem_minmax(0,1fr)] md:items-baseline md:gap-x-12"
              >
                <span className="display text-[clamp(1.7rem,2.8vw,2.2rem)] text-ink transition-colors group-hover:text-accent">
                  {door.title}
                </span>
                <span className="max-w-[58ch] text-[15px] leading-relaxed text-ink-secondary">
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
