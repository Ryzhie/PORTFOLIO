import type { MetadataRoute } from "next";
import { routeMeta, routePaths, siteConfig } from "@/content/site";
import { projects } from "@/content/projects";
import { writingEntries } from "@/content/writing";
import { projectsRevised, routeRevised } from "@/lib/updated";

const CHANGE_FREQUENCY: Record<string, "weekly" | "monthly"> = {
  "/": "weekly",
  "/projects": "weekly",
  "/gallery": "monthly",
  "/journey": "monthly",
  "/explorations": "monthly",
  "/about": "monthly",
};

/**
 * Every route and record the site publishes, with `lastmod` from the day the
 * file behind it changed (see `src/lib/updated.ts`). A sitemap without
 * `lastmod` tells a crawler what exists; one with it also tells a crawler what
 * is worth re-reading.
 *
 * `/socials` is the card Rishi hands over at an event — one footer row away
 * on every page, but a personal contact surface, so it is published and never
 * listed here (the same rule `/links` had, carried to the new address).
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const url = (path: string) => new URL(path, siteConfig.url).toString();
  return [
    ...routePaths.filter((path) => path !== "/socials").map((path) => ({
      url: url(path),
      lastModified: routeRevised(path),
      changeFrequency: CHANGE_FREQUENCY[path],
      priority: routeMeta[path].priority,
    })),
    ...projects.map((project) => ({
      url: url(`/projects/${project.slug}`),
      lastModified: projectsRevised,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    ...writingEntries.map((entry) => ({
      url: url(`/gallery/writing/${entry.slug}`),
      lastModified: entry.dateISO,
      changeFrequency: "yearly" as const,
      priority: 0.5,
    })),
  ];
}
