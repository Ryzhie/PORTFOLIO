import type { MetadataRoute } from "next";
import { routeMeta, routePaths, siteConfig } from "@/content/site";
import { projects, projectStatuses } from "@/content/projects";
import { writingEntries } from "@/content/writing";
import { projectsRevised, routeRevised } from "@/lib/updated";

const CHANGE_FREQUENCY: Record<string, "weekly" | "monthly"> = {
  "/": "weekly",
  "/projects": "weekly",
  "/writing": "monthly",
  "/hobbies": "monthly",
  "/profile": "monthly",
  "/about": "monthly",
};

/**
 * Every route and record the site publishes, with `lastmod` from the day the
 * file behind it changed (see `src/lib/updated.ts`). A sitemap without
 * `lastmod` tells a crawler what exists; one with it also tells a crawler what
 * is worth re-reading.
 *
 * Status filters with nothing filed under them are left out: a crawlable URL
 * whose page says "no entries carry this status" is a page nobody should land
 * on from a search result.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const url = (path: string) => new URL(path, siteConfig.url).toString();
  const filedStatuses = projectStatuses.filter(
    (status) =>
      status !== "All" && projects.some((project) => project.status === status),
  );

  return [
    ...routePaths.map((path) => ({
      url: url(path),
      lastModified: routeRevised(path),
      changeFrequency: CHANGE_FREQUENCY[path],
      priority: routeMeta[path].priority,
    })),
    ...filedStatuses.map((status) => ({
      url: url(`/projects/status/${status}`),
      lastModified: projectsRevised,
      changeFrequency: "monthly" as const,
      priority: 0.5,
    })),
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
