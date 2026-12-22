import type { MetadataRoute } from "next";
import { siteConfig } from "@/content/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // The card page is a personal contact surface — it carries the vCard
        // and the number behind it — so it stays out of the index at its new
        // address, as /links was before it.
        disallow: "/socials",
      },
    ],
    sitemap: new URL("/sitemap.xml", siteConfig.url).toString(),
    host: new URL(siteConfig.url).host,
  };
}
