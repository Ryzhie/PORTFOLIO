import type { NextConfig } from "next";
import bundleAnalyzer from "@next/bundle-analyzer";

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
    /* The site boots its theme synchronously from an inline script and paints
       one inline style before the sheet arrives, and Next streams its own
       inline runtime per page. A nonce-based CSP would break that prerender, so
       the policy ships in Report-Only: it names the sources the site actually
       uses and surfaces anything that violates them without blocking a page.
       The rest are enforced. */
    const csp = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self'",
      "media-src 'self' blob:",
      "connect-src 'self'",
      "worker-src 'self' blob:",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
    ].join("; ");

    const security = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      {
        key: "Permissions-Policy",
        value: "camera=(), microphone=(), geolocation=()",
      },
      {
        key: "Strict-Transport-Security",
        value: "max-age=63072000; includeSubDomains; preload",
      },
      { key: "Content-Security-Policy-Report-Only", value: csp },
    ];

    return [
      { source: "/(.*)", headers: security },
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

export default bundleAnalyzer({ enabled: process.env.ANALYZE === "true" })(nextConfig);
