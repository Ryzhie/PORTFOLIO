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
  async redirects() {
    /* The restructure's redirect table (docs/ROUTE-MAP.md, v2). Every old
       address is a 301 to the master that absorbed it, so no bookmark, feed
       reader or printed card ever meets a 404. The sources are exact paths:
       `/links/card.vcf` — the vCard printed on the physical card — keeps
       serving at the address it always had, and a new twin serves it at
       `/socials/card.vcf`. */
    return [
      { source: "/hobbies", destination: "/explorations#hobbies", statusCode: 301 },
      { source: "/writing", destination: "/gallery", statusCode: 301 },
      { source: "/writing/:slug", destination: "/gallery/writing/:slug", statusCode: 301 },
      { source: "/library", destination: "/gallery#library", statusCode: 301 },
      { source: "/profile", destination: "/journey", statusCode: 301 },
      { source: "/links", destination: "/socials", statusCode: 301 },
    ];
  },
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
        /* The vendored shelf document is framed by the site's own Library
           section. The anti-framing defence holds — the doc narrows DENY to
           SAMEORIGIN, so only this site may frame it, and its policy carries
           the sources the document actually loads (three r165 from the CDN and
           the canvas-lettering fonts the source links) with frame-ancestors
           narrowed to self. */
        source: "/shelf/:path*",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Content-Security-Policy-Report-Only",
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "font-src 'self' https://fonts.gstatic.com",
              "img-src 'self' data: blob:",
              "connect-src 'self' https://fonts.googleapis.com https://fonts.gstatic.com",
              "worker-src 'self' blob:",
              "frame-ancestors 'self'",
              "base-uri 'self'",
              "form-action 'self'",
              "object-src 'none'",
            ].join("; "),
          },
        ],
      },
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
