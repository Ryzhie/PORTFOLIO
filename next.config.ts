import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  /* The vault is read from disk at build time and by the dynamic /writing
     route at request time, so its markdown has to travel with the serverless
     function. Without this, a deployed /writing would find an empty folder. */
  outputFileTracingIncludes: {
    "/**": ["./vault/**/*"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  /* The fonts and the hero's image ladder live under /public, so they miss the
     content-hashed immutable caching that /_next/static gets for free. The
     font filenames are stable by design; the image names carry their width. */
  async headers() {
    return [
      {
        source: "/fonts/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/portrait/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=604800" }],
      },
    ];
  },
};

export default nextConfig;
