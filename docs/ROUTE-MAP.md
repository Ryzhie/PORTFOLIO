# ROUTE-MAP — the canonical production route map, v2

Version 2 of this map ships on `swarm/restructure`, based on `origin/swarm/integration` @
`407eb96` with the approved batch merged in (dedup `eda34f3`, library-books `86bcc93`, alive
`3a70e74`, krypton `33b9e24`, hero-mobile `26b86c6`, no-zoom tip). It implements Rishi's
hand-drawn restructure: the masters in the rail with the old collection pages absorbed into
them and every old address kept alive by a 301. **Amended 2026-12-22 on `swarm/mp-rail`
(masterplan P0-2):** Projects joins the rail and the card keeps the footer index — this
supersedes the sketch's card-in-nav note. Sources: `src/content/site.ts` (nav, footer,
metadata, hues), the page files
under `src/app/(site)/` and `src/app/(socials)/`, `next.config.ts` (the redirect table),
`src/app/sitemap.ts`, `src/app/robots.ts`, `scripts/check-{mobile,cursor}.mjs`,
`scripts/audit-{shots,weight,zoom-forced}.mjs`, `scripts/og/routes.mjs`, `src/lib/updated.ts`,
`vault/README.md`.

## The spine

One flat list drives the rail (`siteConfig.navLinks`): **About, Explorations, Gallery,
Journey, Projects** — the four masters with Projects promoted into the slot the card held
(masterplan P0-2). A second list drives the footer index (`siteConfig.allPages`): the five
masters, Home and Projects — unchanged by the amendment, so the card keeps its footer row
and the Elsewhere column beside it carries the destinations the card lists. The rail's
contents read vertically centred with the RYZHE wordmark as a centred mast at its head (the
sketch's "centre this!!" on the wordmark, the "centred" brace on the list).

## Route table

| Route | What it holds | Rail | Footer | Hue | OG card |
|---|---|---|---|---|---|
| `/` | Who RYZHE is; the hero portrait and the lede. | wordmark | Home | home (violet signal) | home.png |
| `/about` | What RYZHE is, how the work gets done, where it is pointed. | About | About | about (ochre) | about.png |
| `/explorations` | The master: the three.js desk (pause on exit unchanged), the notebook, then **the hobbies group** (`#hobbies`) — the cube's 15.876 record and gauge, the guitar's standing-wave words, the two drawing scans, the music section with the Spotify plate, the reading shelf, the video slot, the astronomy open slot. | Explorations | Explorations | explorations (violet — the identity accent) | explorations.png |
| `/gallery` | The master: search bar (`?q=`, server-side, JavaScript-off safe) + subject tag chips (`?tag=`), the writing cards, **the Library as a panel of the same page** (`#library`) with the bookshelf and its two sections, and one archive note where the empty albums stood — "Two more shelves — photographs and curations — appear when there is something real to file." The photograph canvas is wired and hidden: the section renders the day a note lands in `vault/gallery/` (drop-in documented in `vault/README.md`); the Curations slots sit parked in `src/components/gallery/GalleryCurations.tsx` until the lists exist. | Gallery | Gallery | gallery (the rose value the writing page held) | gallery.png |
| `/gallery/writing/<slug>` | One finished piece; record views live under the gallery. | — | — | gallery | gallery-writing-what-the-timer-measures.png |
| `/journey` | **My Journey** — the formal record reframed: the metal record card, education, the path so far, the certificates index — one expander, 19 scans behind it plus the held-back note, closed by default, the skills ledger with its levels, the direction. Nothing deleted. | Journey | Journey | journey (the slate value the profile page held) | journey.png |
| `/socials` | **The card, in the shell.** The rail returns; the footer stands down (its Pages column would list the rail's routes again with this page's own row on top, its Elsewhere column the card's own rows). Plate, letter, Add to contacts, copy-link with a labelled confirmation, the four destination groups (contact / professional / publishing / listening) as stacked keys, site rows (Gallery / Explorations / Journey), address stub. Phone: `instagram://` / `x://` attempted first on a coarse pointer with a platform UA hint, web fallback ~1.2 s. | — | Socials | socials (the blue value the card route held) | socials.png |
| `/projects` | Field notes, each labelled with how far it got. Promoted into the rail by the P0-2 amendment; the footer row stays. | Projects | Projects | projects (cyan) | projects.png |
| `/projects/<slug>` | One record: krypt-on (project 01, ongoing), this-archive. | — | — | projects | project-krypt-on.png, project-this-archive.png |
| `/gate` | The access component shown working by address; gates nothing; `robots: index false`. Unchanged. | Present | Not listed | resolves to home | — |

**Source-only routes and endpoints:** `/links/card.vcf` and `/socials/card.vcf` (the vCard;
`src/lib/vcard.ts` builds both), `/attachments/[...path]`. **Machine routes:**
`/feed.xml`, `/rss.xml`, `/index.xml` (one feed, three addresses — item links now point at
`/gallery/writing/<slug>`), `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest`,
`/og/*.png`, `/fonts/*.woff2`.

## The redirect table (next.config.ts — every row `statusCode: 301`)

| Old URL | Serves | New URL |
|---|---|---|
| `/hobbies` | 301 | `/explorations#hobbies` |
| `/writing` | 301 | `/gallery` |
| `/writing/:slug` | 301 | `/gallery/writing/:slug` |
| `/library` | 301 | `/gallery#library` |
| `/profile` | 301 | `/journey` |
| `/links` | 301 | `/socials` |
| `/links/card.vcf` | **200, unchanged** | keeps serving (the address is on the physical card); a twin serves the same bytes at `/socials/card.vcf` |
| `/gate`, `/`, `/projects`, `/projects/<slug>` | 200 | unchanged |

Fragments never reach the server, so `/library#book-<slug>` arrives at `/gallery#library`;
the bookshelf reads the hash on mount and opens the anchored book, so the link still lands
on the book it named. No old page URL 404s.

## Special rules

- **The vCard is dual-path.** `/socials/card.vcf` is canonical; `/links/card.vcf` keeps
  serving byte-identical output (the redirect sources name `/links` exactly, never
  `/links/:path*`). The vCard's own `URL:` and `NOTE:` fields now point at `/socials`.
- **`/socials` is published but not listed.** robots.txt `Disallow: /socials` (carried from
  `/links`: the card is the personal contact surface and the vCard carries the phone
  number), and the sitemap omits it.
- **The card's shell.** `/socials` sits in its own route group `(socials)`: skip link + rail
  + `#main-content`, no footer. The no-shell rule on `/links` was the standalone-card era;
  as a destination in the site's index the shell returns. The footer's absence is the
  Elsewhere ruling: the footer keeps the one Elsewhere list on every page — but the card's
  list is the page's
  substance here, so the footer yields on this route. The comparison variant (full shell
  incl. footer) is rendered for the Captain's eye.
- **Hues: nine page hues became seven.** `--hue-gallery` takes the rose values
  (`#B37877` dark / `#825958` paper), `--hue-journey` the slate, `--hue-socials` the blue;
  `--hue-library` (brass) and `--hue-hobbies` (magenta) left the token set with their routes
  — the contrast gate fails any hue that belongs to no route, and no new colour was
  introduced. Flagged for Rishi: the design-lock line "nine per-page hues" now reads seven
  because the page count did.
- **Keyboard shortcuts** (`ExperienceSettingsProvider`): `h` `/`, `a` `/about`,
  `e` `/explorations`, `g` `/gallery`, `j` `/journey`, `s` `/socials`, `p` `/projects`,
  `t` theme.
- **Wikilinks.** `[[note]]` from a writing body opens `/gallery/writing/<slug>`; a book
  opens `/gallery#book-<slug>`; an exploration opens `/explorations#<slug>`. The drop-in
  format for gallery photographs is documented in `vault/README.md`.
- **The route lists that must not drift:** `site.ts` `navLinks`/`allPages`/`routeMeta`/
  `pageKeys`/`shareImages`, `next.config.ts` redirects, `sitemap.ts` (+ the `/socials`
  exclusion), `robots.ts`, `src/lib/updated.ts` ROUTE_FILES/VAULT_ROUTES,
  `src/content/revisions.ts` (generated — `npm run dates`), the OG generator's route map,
  and the hard-coded lists in `scripts/check-mobile.mjs`, `scripts/check-cursor.mjs` (+ the
  certificate-scan sample, now `/journey`), `scripts/audit-{shots,weight,zoom-forced}.mjs`
  and `scripts/shots.mjs`.

## Gate expectations on this map

- `check:mobile`: 10 routes × 5 widths × 2 themes = **100 cells** (the route list moved with
  the redirects; the count follows the list, the assertions do not).
- `check:cursor`: 10 routes × 2 widths (101 controls at 1440, 29 at 360); native
  pointer policy — every control answers pointer/text/grab/ew-resize/not-allowed,
  0 reticles mounted, 0 document-root `cursor: none`.
- `check:contrast`: 7 page hues × 2 themes, AA everywhere; orphan hue = failure.
- `check:meta`: 11 routes against a live server; each route carries its own
  `<title>`, `og:title`, canonical and generated card, no string repeats the
  brand ("RYZHE — RYZHE …"), and every `og:image:alt` is the title the
  `og:title` publishes. The seven masters assert `routeMeta` exactly; the
  three records assert title, canonical and image and only require a
  description that is not home's.
