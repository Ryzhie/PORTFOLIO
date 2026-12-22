import type { MetadataRoute } from "next";
import { routeMeta, routePaths, siteConfig } from "@/content/site";
import { projects } from "@/content/projects";
import { writingEntries } from "@/content/writing";
import { projectsRevised, routeRevised } from "@/lib/updated";

const CHANGE_FREQUENCY: Record<string, "weekly" | "monthly"> = {
  "/": "weekly",
  "/projects": "weekly",
  "/writing": "monthly",
  "/library": "monthly",
  "/hobbies": "monthly",
  "/profile": "monthly",
  "/about": "monthly",
  "/links": "monthly",
};

/**
 * Every route and record the site publishes, with `lastmod` from the day the
 * file behind it changed (see `src/lib/updated.ts`). A sitemap without
 * `lastmod` tells a crawler what exists; one with it also tells a crawler what
 * is worth re-reading.
 *
 * The status-filter routes are gone with the register's apparatus: a filter
 * that only ever showed one record was a URL nobody needed to land on.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const url = (path: string) => new URL(path, siteConfig.url).toString();
  return [
    // `/links` is the personal card Rishi hands over at an event, not a page
    // for a search index, so it is published but never listed here.
    ...routePaths.filter((path) => path !== "/links").map((path) => ({
      url: url(path),
      lastModified: routeRevised(path),
      changeFrequency: CHANGE_FREQUENCY[path],
      priority: routeMeta[path].priority,
    })),
    // `/explorations` publishes one page with an anchor per question, so it
    // carries a single entry here. Its place in `routeMeta` belongs to the
    // thread that owns `src/content/site.ts`.
    {
      url: url("/explorations"),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    },
    ...projects.map((project) => ({
      url: url(`/projects/${project.slug}`),
      lastModified: projectsRevised,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    ...writingEntries.map((entry) => ({
      url: url(`/writing/${entry.slug}`),
      lastModified: entry.dateISO,
      changeFrequency: "yearly" as const,
      priority: 0.5,
    })),
  ];
}
