import type { MetadataRoute } from "next";
import { siteConfig, themeColorByTheme } from "@/content/site";

/**
 * The home-screen install manifest. Nothing in the app intercepts the
 * browser's install event or shows an install affordance: the browser's own
 * menu entry is the only way in, and once installed the site opens standalone
 * with no browser chrome. There is deliberately no service worker — modern
 * Chrome, Safari and Firefox install from the manifest and icons alone, and a
 * worker here would only risk serving stale HTML after a deploy.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: siteConfig.title,
    short_name: siteConfig.name,
    description: siteConfig.description,
    lang: "en-GB",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: themeColorByTheme.dark,
    theme_color: themeColorByTheme.dark,
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
