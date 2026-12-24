import type { MetadataRoute } from "next";
import { siteConfig } from "@/content/site";

/**
 * The skeleton build asks every crawler to keep out. This is a design-testing
 * site hosted away from production: nothing on it is a record, everything is
 * a labelled slot, and no page of it should stand in for the real site in an
 * index. The production robots rules return when the skeleton does.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", disallow: "/" }],
    sitemap: new URL("/sitemap.xml", siteConfig.url).toString(),
    host: new URL(siteConfig.url).host,
  };
}
