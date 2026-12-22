# ROUTE-MAP — the canonical production route map

Branch `swarm/architecture-docs`, cut from `origin/swarm/integration` @ `0d20c13a` — the head
production deploys on the project's Vercel alias and serves as `https://ryzhe.me`. Read-only
evidence pass; every claim names its file.
Sources: `src/content/site.ts` (nav, footer, metadata, hues), the page files under
`src/app/(site)/`, `src/app/sitemap.ts`, `src/app/robots.ts`, the audit report (OG table, sitemap
contents), and `scripts/check-{mobile,cursor}.mjs` (the gates' own route lists).

## The spine

One flat list drives the header (`siteConfig.navLinks`, `site.ts:28-37`) and a second list drives
the footer index (`siteConfig.allPages`, `site.ts:39-49`). The two lists already disagree on one
label — `/links` is "Card" in the header and "Links" in the footer (RYZHE-COPY-001).

## Route table

| Route | Purpose (the question it answers) | Header | Footer | Metadata status | Cross-links today |
|---|---|---|---|---|---|
| `/` | Who RYZHE is — pronounced "rise" — and what this record is; the hero answers it in one draw of the portrait and the lede. | wordmark | Home | Full: `metadataFor("/")` (`page.tsx:16`), OG `home.png`. Description 158 chars — over the 155 guide (audit §1.3, flagged not edited). | None in its own markup — only the global chrome and the `Contact` mailto. (`Link` is imported at `page.tsx:2` but never used: dead import.) |
| `/about` | What RYZHE is, how the work gets done, where it is pointed, and why every page ends with a way to write back. | About | About | Full: `metadataFor("/about")`, OG `about.png`, desc 60. | The best-linked page: `about.ts` `identity.links` → `/profile`, `/projects`, `/hobbies`; `direction.links` → `/explorations#bench`, `/profile`; `exchange.link` → `/writing/what-the-timer-measures`. Six outbound links. |
| `/explorations` | Open questions taken to a bench — the four investigations (bench, Kindle, local models, the rice) as an interactive desk. | Explorations | Explorations | **Defect:** the page builds its own metadata and points at the generic card — `images: [shareImage]` (`explorations/page.tsx:27,33`) resolves to `/og/home.png`. `public/og/explorations.png` exists and is unused. Fix is `metadataFor("/explorations")`. | None outbound. Inbound: `/about` links in. |
| `/writing` | What has been finished and written down; the search runs on the server so `?q=` works with JavaScript off (`writing/page.tsx:9-16`). | Writing | Writing | Full: `metadataFor("/writing")`, OG `writing.png`, desc 100. | Inbound from `/about`. Each record links back. |
| `/writing/what-the-timer-measures` | The one finished essay: what a stopwatch single actually measures. | — | — (record pages are reached from their index) | Full: `writingMetadata` (`writing/[slug]/page.tsx:16-24`), OG `writing-what-the-timer-measures.png`, desc 128. | Back to `/writing`; "next entry" link (`[slug]/page.tsx:55-59`). Inbound from `/about` `exchange.link`. |
| `/library` | The books worth keeping and what each left behind — empty on purpose until the reading list exists (`library.ts:21-24`). | Library | Library | Full: `metadataFor("/library")`, OG `library.png`, desc 124. | Outbound: → `/hobbies` ("Reading as a habit sits with the cube, the guitar and the radio…", `library/page.tsx:40-46`). |
| `/hobbies` | The half with no mark scheme — the cube at 15.876 s, the string's harmonics, two drawing certificates, the radio, an empty shelf, empty video slots. | Hobbies | Hobbies | Full: `metadataFor("/hobbies")`, OG `hobbies.png`, desc 168 — over the 155 guide (audit §1.3). | Outbound: → `/profile` (closing line, `hobbies/page.tsx:265-272`). |
| `/projects` | Field notes on the things that were built, each labelled with how far it actually got. | Projects | Projects | Full: `metadataFor("/projects")`, OG `projects.png`, desc 134. | Records link back to `/projects` only. |
| `/projects/strata` | *Placeholder record: "I haven't written it up yet; here is what the record will need" (`projects.ts:80-94`).* | — | — | Full via `projectMetadata`. OG `project-strata.png`. **SLATED FOR REMOVAL** — RYZHE-CONTENT-001. | Back to `/projects`. In sitemap (11 locs include it); in both gate route lists. |
| `/projects/this-archive` | The site's own record — what it is built with and why. | — | — | Full, OG `project-this-archive.png`, desc 96. Holding → `github.com/Ryzhie/PORTFOLIO`. | Back to `/projects`. |
| `/profile` | The formal record: A-levels, GCSEs, work experience, skills at their true level, and 19 of the 21 publishable certificate scans. | Profile | Profile | Full: `metadataFor("/profile")`, OG `profile.png`, desc 92. | None outbound beyond the mail link (`page.tsx:54`). Inbound from `/about` and `/hobbies`. |
| `/links` | The card a phone taps at a networking event: one object, one sentence, every contact route and the four pages worth opening. | **No header** — the route lives outside the `(site)` group | Links (labelled "Card" in the header list) | Full: `metadataFor("/links")`, OG `links.png`, desc 78. Excluded from the sitemap and disallowed in `robots.txt` (audit §1.2 — branch state; the live alias still serves the old files until the next deploy). | Four site rows (`links/page.tsx:34-39`) → `/writing`, `/library`, `/explorations`, `/profile`; vCard download; copy-link. |
| `/gate` | The access component shown working by address — and it keeps nothing out; the copy on the page says so (`gate/page.tsx:8-15`). | Present (it sits inside `(site)`) | **Not listed** — reachable by address only | `robots: { index: false, follow: false }` (`gate/page.tsx:16-19`). Not in the sitemap. | → `/` ("Everything the archive holds is a page in the index"). |

**Source-only routes and endpoints** (in the source, linked from nowhere): `/gate`,
`/links/card.vcf` (the vCard behind "Add to contacts"), `/attachments/[...path]` (file route,
`src/app/attachments/[...path]/route.ts`). **Footer-only:** none — `allPages` and `navLinks`
cover the same nine pages; the only discrepancy between the two lists is the `/links` label.
**Chrome-only routes:** `/not-found` (404, links home and the section list) and the root
`error.tsx` boundary (500, `reset()` and a route home) — both added/verified by the audit (§1.5).

## Machine routes (not pages)

| Path | What it is | Evidence |
|---|---|---|
| `/feed.xml`, `/rss.xml`, `/index.xml` | The one feed at three addresses; linked from every page head and the footer (`site.ts:50-56`). | `src/app/{feed.xml,rss.xml,index.xml}/route.ts` |
| `/sitemap.xml` | 11 `<loc>` entries: the 9 page routes + the 2 records; `/links` excluded (audit §1.2). | `src/app/sitemap.ts` |
| `/robots.txt` | `Allow: /`, `Disallow: /links`, host + sitemap (branch state). | `src/app/robots.ts` |
| `/manifest.webmanifest` | PWA manifest, no install prompt (NOTES, shipped wave). | `src/app/manifest.ts` |
| `/og/*.png` | 12 generated 1200×630 cards, one per route, by `scripts/og/routes.mjs`. | audit §1.3 |
| `/fonts/*.woff2` | Anybody (display) and Bricolage (body) preloaded in the head; JetBrains Mono fetched on first use. | `src/app/layout.tsx:93-106` |

## Special rules

- **`/links` draws no shell.** The `(site)` route group exists so the card is "nothing but the
  card: no rail, no header, no footer index" (`(site)/layout.tsx:4-10`). The absence is enforced
  by the route group, not by a check inside a component.
- **The card route is not chrome-free.** The root layout mounts `FocusRadio`, `Noise`,
  `BootSequence`, `ShellCursor`, `GradualBlur` and `NoContextMenu` for every route including
  `/links` (`layout.tsx:109-156`). The card page's own claim ("the only script is the copy
  button", `links/page.tsx:21-23`) is true of the card's markup, not of what the root layout
  ships around it. RYZHE-UI-001 owns the decision.
- **`/gate` gates nothing.** No middleware reads the `ryzhe_gate` cookie; the copy states it
  (`gate/page.tsx:8-15`). It is a working component on its own address, deliberately unlisted.
- **The route lists that must not drift:** `site.ts` `navLinks`/`allPages`/`routeMeta`/
  `pageKeys`/`shareImages`, `sitemap.ts`, the sitemap's `/links` exclusion, `robots.ts`, the OG
  generator's route map, and the hard-coded route lists in `scripts/check-mobile.mjs:25-28` and
  `scripts/check-cursor.mjs:41-43` — both still name `/projects/strata`, which removal will
  break. One manifest feeding all of them is RYZHE-REPO-001's remaining half.
