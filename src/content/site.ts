import type { Metadata, Viewport } from "next";
import themeColor from "../../theme-color.json";

/**
 * Everything the site says about itself in one place: the name, the canonical
 * origin, the contact routes, and the title and description each route
 * publishes. A route imports from here instead of hard-coding a string, so a
 * change of address or wording is a one-line edit.
 */

export const siteConfig = {
  name: "RYZHE",
  pronunciation: "rise",
  owner: "Rishi Patel",
  title: "RYZHE — Rishi Patel",
  tagline: "A Kindle with the bootloader unlocked, and the write-up.",
  description:
    "Rishi Patel's living archive: a running record of what he is building, reading and measuring across engineering, computing, physics and mathematics.",
  url: "https://ryzhe.vercel.app",
  locale: "en_GB",
  location: "United Kingdom",
  stage: "Year 12 student, Sixth Form",
  // One flat list, one order. The header renders it once as the spine of the
  // site and the footer renders its own index from `allPages`; nothing forks
  // this list into a desktop copy and a mobile copy. `/links` is the card Rishi
  // hands over at a networking event, so it is reachable from here like any
  // page, but the card route itself draws no header at all.
  navLinks: [
    { href: "/about", label: "About" },
    { href: "/explorations", label: "Explorations" },
    { href: "/writing", label: "Writing" },
    { href: "/library", label: "Library" },
    { href: "/hobbies", label: "Hobbies" },
    { href: "/projects", label: "Projects" },
    { href: "/profile", label: "Profile" },
    { href: "/links", label: "Card" },
  ],
  // The complete map, kept in the footer where an index belongs.
  allPages: [
    { href: "/", label: "Home" },
    { href: "/about", label: "About" },
    { href: "/explorations", label: "Explorations" },
    { href: "/writing", label: "Writing" },
    { href: "/library", label: "Library" },
    { href: "/hobbies", label: "Hobbies" },
    { href: "/projects", label: "Projects" },
    { href: "/profile", label: "Profile" },
    { href: "/links", label: "Links" },
  ],
  // The one address that changes when the site does. Linked from every page's
  // head and from the footer; served at /feed.xml, /rss.xml and /index.xml.
  feed: {
    path: "/feed.xml",
    label: "Feed",
    title: "RYZHE — every entry",
  },
  links: [
    {
      label: "Email",
      value: "ryzhe.the.one@gmail.com",
      href: "mailto:ryzhe.the.one@gmail.com",
      verified: true,
    },
    {
      label: "GitHub",
      value: "github.com/Ryzhie",
      href: "https://github.com/Ryzhie",
      verified: true,
    },
    {
      label: "LinkedIn",
      value: "linkedin.com/in/rishi-p-b886333ab",
      href: "https://www.linkedin.com/in/rishi-p-b886333ab",
      verified: true,
    },
    {
      label: "Medium",
      value: "medium.com/@ryzhe",
      href: "https://medium.com/@ryzhe",
      verified: true,
    },
    {
      label: "Instagram",
      value: "instagram.com/ryzhe.the.0ne",
      href: "https://www.instagram.com/ryzhe.the.0ne/",
      verified: true,
    },
    {
      label: "X",
      value: "x.com/ryzhe_the_0ne",
      href: "https://x.com/ryzhe_the_0ne",
      verified: true,
    },
    {
      label: "Spotify",
      value: "open.spotify.com/user/1c8g89zz1yup0okh1a846jf4f",
      href: "https://open.spotify.com/user/1c8g89zz1yup0okh1a846jf4f",
      verified: true,
    },
  ],
} as const;

/**
 * The 1200x630 card at `src/app/opengraph-image.png`: the signature mark, the
 * name, one line of copy, the address. Every route names it explicitly: a page
 * that declares its own `openGraph` replaces the one it would otherwise
 * inherit, so the image has to travel with it.
 */
export const shareImage = {
  url: "/opengraph-image.png",
  width: 1200,
  height: 630,
  alt: "RYZHE, Rishi Patel's signature mark in white on a near-black field, over his name and the line \"A Kindle with the bootloader unlocked, and the write-up.\"",
} as const;

/**
 * The feed link that goes in the head of every route, so a reader can subscribe
 * from any page rather than only from the one that lists the archive.
 */
const feedAlternates = [
  { url: siteConfig.feed.path, title: siteConfig.feed.title },
];

/** A route's canonical address plus the feed, which every route advertises. */
function alternatesFor(path: string) {
  return {
    canonical: path,
    types: { "application/rss+xml": feedAlternates },
  };
}

export type RoutePath =
  | "/"
  | "/projects"
  | "/writing"
  | "/library"
  | "/hobbies"
  | "/profile"
  | "/about"
  | "/links";

export const routeMeta: Record<
  RoutePath,
  { title: string; description: string; priority: number }
> = {
  "/": {
    title: siteConfig.title,
    description: siteConfig.description,
    priority: 1,
  },
  "/projects": {
    title: "Projects",
    description:
      "Field notes on practical work — local language models, an Arch daily driver, a jailbroken Kindle, bench practice — each labelled with how far it actually got.",
    priority: 0.9,
  },
  "/writing": {
    title: "Writing",
    description:
      "Essays and short notes on measurement, learning and the systems I keep building. Published when they are finished.",
    priority: 0.7,
  },
  "/library": {
    title: "Library",
    description:
      "Books Rishi has read, each with his review of it — what it argued, what he kept, where he disagreed — and links to anything he wrote about them.",
    priority: 0.7,
  },
  "/hobbies": {
    title: "Hobbies",
    description:
      "The half of RYZHE with no mark scheme: a cube at 15.876 seconds, a string's harmonics, two drawing certificates, an empty shelf and a five-station radio. Each entry labelled with how good it actually is.",
    priority: 0.7,
  },
  "/profile": {
    title: "Profile",
    description:
      "The formal record: A-Level subjects, GCSE results, work experience, skills and the pathways under consideration.",
    priority: 0.8,
  },
  "/about": {
    title: "About",
    description:
      "What RYZHE is, the interests around it, and what is happening now.",
    priority: 0.6,
  },
  "/links": {
    title: "Links",
    description:
      "Rishi Patel's card: email, GitHub, LinkedIn, Medium, Instagram, X and Spotify, each one tap away.",
    priority: 0.4,
  },
};

export const routePaths = Object.keys(routeMeta) as RoutePath[];

/**
 * The page each route draws its colour from. Every route carries a hue of its
 * own inside one system; the hue itself lives in `globals.css` as `--hue-<key>`
 * and is measured there by `npm run check:contrast`, which reads this map, so a
 * route added without a hue fails the check instead of rendering in the
 * fallback accent. Adding a route means adding a line here and a pair of
 * measured hues there — that is the whole contract.
 */
export const pageKeys = {
  "/": "home",
  "/about": "about",
  "/explorations": "explorations",
  "/writing": "writing",
  "/library": "library",
  "/hobbies": "hobbies",
  "/projects": "projects",
  "/profile": "profile",
  "/links": "links",
} as const;

export type PageKey = (typeof pageKeys)[keyof typeof pageKeys];

/** Longest first, so `/projects/stata` finds `/projects` and never `/`. */
const PAGE_ROUTES = (Object.entries(pageKeys) as [string, PageKey][])
  .filter(([path]) => path !== "/")
  .sort((a, b) => b[0].length - a[0].length);

/** The page a pathname belongs to: a record page keeps the hue of its index. */
export function pageKeyFor(pathname: string): PageKey {
  for (const [path, key] of PAGE_ROUTES) {
    if (pathname === path || pathname.startsWith(`${path}/`)) return key;
  }
  return "home";
}

/** The title a route publishes, with the site name appended. */
export function pageTitle(path: RoutePath): string {
  return path === "/"
    ? siteConfig.title
    : `${routeMeta[path].title} — ${siteConfig.name}`;
}

/**
 * Metadata for one route: its own title and description, its canonical URL,
 * and the Open Graph and Twitter cards that point at the generated image in
 * `src/app/opengraph-image.png`.
 */
export function metadataFor(path: RoutePath): Metadata {
  const { title, description } = routeMeta[path];
  const fullTitle = pageTitle(path);

  return {
    metadataBase: new URL(siteConfig.url),
    title: path === "/" ? { absolute: title } : title,
    description,
    alternates: alternatesFor(path),
    openGraph: {
      type: "website",
      siteName: siteConfig.name,
      locale: siteConfig.locale,
      url: path,
      title: fullTitle,
      description,
      images: [shareImage],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [shareImage],
    },
  };
}

/** Metadata for one field note, so no two project pages share a title. */
export function projectMetadata(project: {
  slug: string;
  title: string;
  summary: string;
}): Metadata {
  const path = `/projects/${project.slug}`;
  const fullTitle = `${project.title} — ${siteConfig.name}`;

  return {
    metadataBase: new URL(siteConfig.url),
    title: project.title,
    description: project.summary,
    alternates: alternatesFor(path),
    openGraph: {
      type: "article",
      siteName: siteConfig.name,
      locale: siteConfig.locale,
      url: path,
      title: fullTitle,
      description: project.summary,
      images: [shareImage],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description: project.summary,
      images: [shareImage],
    },
  };
}

/** Metadata for one piece of writing. */
export function writingMetadata(entry: {
  slug: string;
  title: string;
  excerpt: string;
}): Metadata {
  const path = `/writing/${entry.slug}`;
  const fullTitle = `${entry.title} — ${siteConfig.name}`;

  return {
    metadataBase: new URL(siteConfig.url),
    title: entry.title,
    description: entry.excerpt,
    alternates: alternatesFor(path),
    openGraph: {
      type: "article",
      siteName: siteConfig.name,
      locale: siteConfig.locale,
      url: path,
      title: fullTitle,
      description: entry.excerpt,
      images: [shareImage],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description: entry.excerpt,
      images: [shareImage],
    },
  };
}

/**
 * The root metadata every route inherits. The root layout should export this
 * as its `metadata` so the canonical origin, the site name and the default
 * card are set once.
 */
export const rootMetadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: siteConfig.title,
    template: `%s — ${siteConfig.name}`,
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  authors: [{ name: siteConfig.owner, url: siteConfig.url }],
  creator: siteConfig.owner,
  publisher: siteConfig.owner,
  formatDetection: { telephone: false, address: false, email: false },
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: siteConfig.name,
    statusBarStyle: "black-translucent",
  },
  other: {
    "apple-mobile-web-app-capable": "yes",
  },
  alternates: alternatesFor("/"),
  openGraph: {
    type: "website",
    siteName: siteConfig.name,
    locale: siteConfig.locale,
    url: "/",
    title: siteConfig.title,
    description: siteConfig.description,
    images: [shareImage],
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.title,
    description: siteConfig.description,
    images: [shareImage],
  },
};

/**
 * The two page grounds, for the browser chrome around the page. A `theme-color`
 * meta tag takes a literal, never a CSS variable, so these two values are read
 * from `theme-color.json` rather than restated here.
 */
export const themeColorByTheme = themeColor as { dark: string; paper: string };

/**
 * Viewport settings. The site's theme is a visitor choice stored in
 * `localStorage`, not an OS preference, so the static `theme-color` is the
 * default ground; the theme toggle should update the tag when it switches.
 */
export const siteViewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  /* Pinch-zoom and double-tap zoom are off, as asked. This fails WCAG 1.4.4
     (Resize Text): a low-vision reader's main way to enlarge the page is
     gone, and browser text-size settings are the only route left. The cost is
     recorded in the thread report, not argued here.
     `cover` lets the plate and the page paint under the notch and the home
     indicator; the shell pads its content back out with `env()`. */
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  /* Android shrinks the layout viewport for the keyboard rather than sliding
     the page up behind it, so the field that takes focus stays where the
     screen is. */
  interactiveWidget: "resizes-content",
  colorScheme: "dark light",
  themeColor: themeColorByTheme.dark,
};
