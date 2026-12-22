import type { MetadataRoute } from "next";
import { routeMeta, routePaths, siteConfig } from "@/content/site";
import { projects } from "@/content/projects";
import { writingEntries } from "@/content/writing";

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
 * Every route and record the site publishes.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const url = (path: string) => new URL(path, siteConfig.url).toString();

  return [
    ...routePaths.map((path) => ({
      url: url(path),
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
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    ...writingEntries.map((entry) => ({
      url: url(`/writing/${entry.slug}`),
      changeFrequency: "yearly" as const,
      priority: 0.5,
    })),
  ];
}
