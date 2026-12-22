import type { MetadataRoute } from "next";
import { routeMeta, routePaths, siteConfig } from "@/content/site";
import { projects } from "@/content/projects";
import { writingEntries } from "@/content/writing";

const CHANGE_FREQUENCY: Record<string, "weekly" | "monthly"> = {
  "/": "weekly",
  "/projects": "weekly",
  "/writing": "monthly",
  "/profile": "monthly",
  "/about": "monthly",
};

/**
 * A writing entry is listed only once it is a real piece. The guard reads
 * `status` as optional so the sitemap keeps building if the field is dropped
 * from the content type.
 */
function isPublished(entry: { status?: string }): boolean {
  return entry.status !== "placeholder";
}

export default function sitemap(): MetadataRoute.Sitemap {
  const url = (path: string) => new URL(path, siteConfig.url).toString();

  return [
    ...routePaths.map((path) => ({
      url: url(path),
      changeFrequency: CHANGE_FREQUENCY[path],
      priority: routeMeta[path].priority,
    })),
    ...projects.map((project) => ({
      url: url(`/projects/${project.slug}`),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    ...writingEntries.filter(isPublished).map((entry) => ({
      url: url(`/writing/${entry.slug}`),
      changeFrequency: "yearly" as const,
      priority: 0.5,
    })),
  ];
}
