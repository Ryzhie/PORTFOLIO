#!/usr/bin/env node
/**
 * Metadata regression sweep — what a crawler receives, judged from the raw
 * HTML with no scripting, the way a scraper or a messaging app reads the head.
 * Run it against a production build:
 *
 *   npm run build && npm start -- -p 3141
 *   BASE=http://127.0.0.1:3141 npm run check:meta
 *
 * It fails, with a line per failure, when a route:
 *   · ships another route's <title>, description, canonical or OG image
 *     (the bug that had /gallery answering to home's head)
 *   · repeats the brand inside one string — "RYZHE — RYZHE …" — anywhere in
 *     the title or any meta content, alt text included
 *   · carries an og:image whose alt is not the title the og:title publishes
 *
 * The seven masters are asserted against `routeMeta` exactly; the three
 * records (projects, writing) assert title, canonical and image exactly and
 * only require a description that is present and not home's, so a content
 * edit does not false-alarm the gate. When a route's copy changes on purpose,
 * change the row here with it — the list follows the routes, the assertions
 * do not.
 */
const BASE = process.env.BASE || "http://127.0.0.1:3141";

const HOME_TITLE = "Rishi Patel — RYZHE";
const HOME_DESCRIPTION =
  "Rishi Patel's living archive: a running record of what he is building, reading and measuring across engineering, computing, physics and mathematics.";

const ROUTES = [
  {
    path: "/",
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    image: "/og/home.png",
  },
  {
    path: "/about",
    title: "About — RYZHE",
    description: "Who Rishi Patel is, what RYZHE is online, and what is happening now.",
    image: "/og/about.png",
  },
  {
    path: "/explorations",
    title: "Explorations — RYZHE",
    description:
      "Open questions taken to a bench — local models, an Arch daily driver, a jailbroken Kindle — and the hobbies with no mark scheme, from the cube to the radio.",
    image: "/og/explorations.png",
  },
  {
    path: "/gallery",
    title: "Gallery — RYZHE",
    description:
      "The cabinet: essays and short notes on measurement, learning and the systems he keeps building, and the reading list shelved under non-fiction and fiction.",
    image: "/og/gallery.png",
  },
  {
    path: "/journey",
    title: "My Journey — RYZHE",
    description:
      "How Rishi got here: A-Level subjects, GCSE results, experience, skills at their true level and the pathways under consideration.",
    image: "/og/journey.png",
  },
  {
    path: "/socials",
    title: "Socials — RYZHE",
    description:
      "Rishi Patel's card: email, GitHub, LinkedIn, Medium, Instagram, X and Spotify, each one tap away.",
    image: "/og/socials.png",
  },
  {
    path: "/projects",
    title: "Projects — RYZHE",
    description:
      "Field notes on practical work — local language models, an Arch daily driver, a jailbroken Kindle, bench practice — each labelled with how far it actually got.",
    image: "/og/projects.png",
  },
  {
    path: "/projects/krypt-on",
    title: "KRYPT//ON — RYZHE",
    image: "/og/project-krypt-on.png",
  },
  {
    path: "/projects/this-archive",
    title: "This archive — RYZHE",
    image: "/og/project-this-archive.png",
  },
  {
    path: "/gallery/writing/what-the-timer-measures",
    title: "What the timer measures — RYZHE",
    image: "/og/gallery-writing-what-the-timer-measures.png",
  },
  {
    /* The access component is noindex and publishes no card of its own: its
       title is its own and the rest of the head is the root metadata by
       design, so description and canonical are not asserted here. */
    path: "/gate",
    title: "Access component — RYZHE",
    ogTitle: HOME_TITLE,
    image: "/og/home.png",
    inheritHead: true,
  },
];

const decode = (s) =>
  s
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&");

const metaTags = (html) => {
  const tags = [];
  for (const m of html.matchAll(/<meta\b[^>]*>/gi)) {
    const tag = m[0];
    const content = tag.match(/content="([^"]*)"/i)?.[1];
    const key =
      tag.match(/\bproperty="([^"]*)"/i)?.[1] ??
      tag.match(/\bname="([^"]*)"/i)?.[1];
    if (key && content !== undefined) tags.push([key, decode(content)]);
  }
  return tags;
};

let failed = 0;
const log = (ok, msg) => {
  if (!ok) failed += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${msg}`);
};

for (const route of ROUTES) {
  const res = await fetch(BASE + route.path);
  const html = await res.text();
  log(res.status === 200 && html.length > 2000, `${route.path}: serves 200 with real HTML`);

  const titles = [...html.matchAll(/<title>([^<]*)<\/title>/gi)].map((m) => decode(m[1]));
  log(titles.length === 1, `${route.path}: exactly one <title>`, `got ${titles.length}`);
  log(
    titles[0] === route.title,
    `${route.path}: <title> is "${route.title}"`,
    titles[0] ? `got "${titles[0]}"` : "got none",
  );

  const metas = metaTags(html);
  const get = (key) => metas.filter(([k]) => k === key).map(([, v]) => v);
  const ogTitle = get("og:title")[0];
  const wantedOg = route.ogTitle ?? route.title;
  log(ogTitle === wantedOg, `${route.path}: og:title is "${wantedOg}"`, ogTitle ? `got "${ogTitle}"` : "got none");

  if (route.description !== undefined) {
    const description = get("description")[0];
    log(
      description === route.description,
      `${route.path}: description is its own`,
      description ? `got "${description.slice(0, 60)}…"` : "got none",
    );
  } else if (!route.inheritHead) {
    const description = get("description")[0];
    log(
      !!description && description !== HOME_DESCRIPTION,
      `${route.path}: description present and not home's`,
      description ? `got "${description.slice(0, 60)}…"` : "got none",
    );
  }

  if (!route.inheritHead) {
    const canonical = html.match(/<link rel="canonical" href="([^"]*)"/i)?.[1];
    log(
      canonical === `https://ryzhe.me${route.path === "/" ? "" : route.path}`,
      `${route.path}: canonical is its own address`,
      canonical ?? "got none",
    );
  }

  const ogImage = get("og:image")[0];
  log(
    ogImage === `https://ryzhe.me${route.image}`,
    `${route.path}: og:image is ${route.image}`,
    ogImage ?? "got none",
  );

  const alt = get("og:image:alt")[0];
  log(
    !!alt && alt === ogTitle,
    `${route.path}: og:image:alt is the title the card carries`,
    alt ? `got "${alt}"` : "got none",
  );

  for (const [key, value] of metas) {
    log(
      !/RYZHE — RYZHE/.test(value),
      `${route.path}: ${key} does not repeat the brand`,
      /RYZHE — RYZHE/.test(value) ? `got "${value}"` : "",
    );
  }
  log(
    !/RYZHE — RYZHE/.test(titles.join(" ")),
    `${route.path}: <title> does not repeat the brand`,
    /RYZHE — RYZHE/.test(titles.join(" ")) ? `got "${titles[0]}"` : "",
  );
}

console.log(`${ROUTES.length} routes, ${failed} failure${failed === 1 ? "" : "s"}`);
process.exit(failed ? 1 : 0);
