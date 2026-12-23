# RYZHE

Source for [ryzhe.me](https://ryzhe.me), the site I publish under the name RYZHE — pronounced *rise*.

A repository should explain what the project does, why it exists, how it works, what went wrong, how it was checked and what is still missing. This one tries to. The site is the work; this file is the account of it.

## What it is

RYZHE is the name I work under. It started as a variation of my own name, went through Rishi and Ryzhie, and settled into something wider: the place where my maths, my engineering, my reading and my half-finished experiments are allowed to sit next to each other. It is not a company, not a product, and not a collection of trophies.

The identity has two layers, and the site keeps them apart on purpose:

- **RYZHE** — the wider layer. Curiosity, notes, experiments, taste. This is `/` and `/about`.
- **Rishi Patel** — the formal record. Subjects, results, experience, skills. This is `/journey`.

One person in two registers. Blending them into a single "about me" page would produce something that serves neither a reader who wants to know what I am curious about nor one who wants to know what I have done.

### The rule the code is built around

**Every claim sits at the level it actually reached.**

That rule is not a line in a style guide, it is a shape in the data model. A project record carries one of four words — `planned`, `ongoing`, `resolved`, `archived` — drawn as a mark and explained in place, so the word is never decoration ([TAXONOMY](docs/TAXONOMY.md)). A skill carries `Practised`, `Familiar` or `Exploring` with the evidence sentence beside it in the ledger, at the level the use supports. The certificate shelf prints the date and school each document itself carries. Nothing is described as finished before it is.

The cost is visible: two project records, one essay, evidence slots that are mostly empty. A portfolio would fill them. The archive is sparse because the alternative is inventing things, and an invented measurement is worse than a missing one.

## The routes

| Route | What it is for |
| --- | --- |
| `/` | The entry. The name on a dithered field, one paragraph about who is writing, and the way in. |
| `/about` | RYZHE as an identity: what the name carries, the interests around it, what is happening now. |
| `/explorations` | The master for open questions: the desk, and the hobbies with no mark scheme beneath it — the cube, the radio, the scans, the shelf's neighbours. |
| `/gallery` | The master for the writing and the shelf: one server-side search over essays and books, tag chips from the entries' own topics, the bookshelf as a panel of the same page. |
| `/journey` | The record, reframed as a route: education, GCSE results, experience, certificates, skills, the direction under consideration. |
| `/socials` | The card. One object, one sentence, every destination the site has, with add-to-contacts and copy-link on top. Printed rather than interfaced. |
| `/projects` | The register: field notes on practical work, each row labelled with how far it actually got. |
| `/projects/[slug]` | One record. The parts with something filed render; the ones that don't are named slots, and a record still being built carries a progress band in place of a half-claimed artefact. |
| `/gallery/writing/[slug]` | One piece. Long pieces get a section rail and a reading-progress rule; every title is server-rendered text, never revealed by script. |
| `/gate` | The access component, running on its own page: six digits checked on the server, a rate window, and nothing behind it — every route is public, and the page says so. |

The five masters are `/about`, `/explorations`, `/gallery`, `/journey` and `/projects`; `/socials` is
the card and reaches the rest through the footer. The pre-v2 addresses are 301s and stay that way:
`/hobbies` → `/explorations#hobbies`, `/writing` → `/gallery`, `/writing/[slug]` →
`/gallery/writing/[slug]`, `/library` → `/gallery#library`, `/profile` → `/journey`, `/links` → `/socials`.

The table is the set as it stands; routes and their metadata are declared in `src/content/site.ts`, so adding one is an entry there plus a folder in `src/app/`.

Site copy is not in components. The records the code renders directly — the projects, the skills, the certificates, the site's own metadata — live in `src/content/`, one typed object per record, and the route, the sitemap entry and the metadata are generated from it. The writing, the book shelf and the bench notes live as markdown in `vault/`, read at build time by a loader that fails the build on a missing field, a bad date or a broken wikilink; [vault/README.md](vault/README.md) is the schema in the author's words. There is no CMS and no database.

## How it works

Next.js App Router with server components by default. Every route is prerendered, dynamic slugs included; only the pieces that answer the pointer — the dithered field, the halftone plates, the theme switch, the sound — are client components.

Three ideas carry most of the site:

**The record structure.** A project is not a prose page. Each part of the record is optional in the data: a part with nothing filed either renders as a named slot or does not render at all. Sections with nothing in them are not rendered. The evidence slot is always rendered, because "no photograph filed yet" is information a reader is entitled to.

**Two image treatments, both procedural.** The home field is an interference pattern dithered to ink and paper — ordered, noise or line screening, with error diffusion on top — that resolves into colour only near the pointer. Record plates are a halftone screen: dots at a fixed cell size and angle that swell into the real photograph under the cursor. Both read their ink and paper from the design tokens at mount, so a plate inverts with the theme instead of forcing a dark section. Both honour `prefers-reduced-motion` — the automatic wander stops, and the halftone plate skips its entrance as well — and neither takes a pointer event it does not need.

**Two themes, one component set.** Instrument dark and archive paper define the same twelve slots, so a component is written once and works in both. The visitor's choice lives in `localStorage` and is applied by a synchronous script in `<head>`, before the first paint, because a React effect runs too late and a paper reader would get a dark flash on every navigation.

## Stack

| Layer | Choice | Why |
| --- | --- | --- |
| Framework | Next.js 16, App Router, Turbopack, Cache Components | Static prerender for a site that changes when I commit, streamed shell where a section is interactive |
| UI | React 19, TypeScript | Types are how the content model stays honest: a missing field is a compile error, not a blank section |
| Styling | Tailwind 4 with `@theme` in `src/app/globals.css` | The token file is also the utility manifest, so there is one place a value can be defined |
| Type | Self-hosted WOFF2 — Anybody, Bricolage Grotesque, JetBrains Mono | Served from `/public` with `@font-face` and preloaded from the document; Anybody carries the wordmark and headings, Bricolage the reading, JetBrains Mono real data. No third-party font request |
| WebGL / 3D | `ogl`, `three` | `ogl` drives the hero's dither field; `three` drives the desk on `/explorations` — the one heavy route, by design. No scene graph anywhere it is not earning its place |
| Motion | CSS transitions and keyframes; hand-written springs where a gesture needs one | No animation library: framer-motion (69 KB gz on every route), GSAP and Matter.js were each removed after nothing that shipped still used them. Interface sound is a Web Audio engine written here, not a sampled pack |
| Icons | `lucide-react` | The dock's play/pause and chevron, the record's tool tiles, the toast's glyph — a handful of marks, nothing decorative |
| Hosting | Vercel | `main` deploys to production; pull requests get their own URL |

## Running it

```bash
npm install
npm run build && npm start   # http://localhost:3000
```

`npm run dev` works, but on my machine it does not reliably hydrate. I judge every change against the production build, because a reveal that fails only after prerendering is exactly the bug this site has already had once.

## The checks

| Command | What it fails on |
| --- | --- |
| `npm run check:tokens` | Any value outside the closed design scale, in any file under `src/` except the token file |
| `npx tsc --noEmit` | Type errors, including a content entry missing a required field |
| `npm run build` | Runs `check:tokens` first, then the production build |
| `npm run check:contrast` | Any ink against any surface below 4.5:1, in either theme, plus every page hue |
| `BASE=http://127.0.0.1:<port> npm run check:mobile` | Horizontal overflow to the pixel, sub-16px inputs on a coarse pointer, controls under 24×24, and the viewport meta — against a running `next start` |
| `BASE=http://127.0.0.1:<port> npm run check:cursor` | Every control's pointer promise, measured with `elementFromPoint` at desktop and phone widths |
| `BASE=http://127.0.0.1:<port> npm run check:meta` | What a crawler receives: one `<title>` per route, its own description and card, no brand repeated inside one string |
| `node scripts/shots.mjs` | Not a gate: screenshots every route at 1440 and 360 in both themes and prints any console error or horizontal overflow it saw |

These are static analysis and a browser pass. There is no unit-test suite, and nothing here would catch a component that renders badly while staying on the scale. The browser pass is not optional for that reason.

## The design system, in a paragraph

Every value the site may use is in one file and nowhere else: five type sizes (12/14/16/20/26px) and two display clamps, six spacing steps (4/8/16/32/64/128px), one 10px squircle radius, four measures, two typefaces, and a palette of nine neutral slots plus one accent and one data colour, defined once per theme. It is closed, and it is enforced rather than promised — `check:tokens` walks `src/` and fails the build on an arbitrary Tailwind value, a literal colour, an off-scale size or an alpha modifier, and it is the first step of `npm run build`. Closing the set was the intervention that made the site stop looking machine-made: a documented scale with no check is decoration. The full set, the enforced rules, the contrast floor and the marks the site refuses to use are in [docs/design-system.md](docs/design-system.md).

## What went wrong, and what I did

The problems are more useful than the result, so they are recorded as they happened.

- **Four library components failed measurement, not taste.** A tooltip that touched `window` during render and could not prerender; a counter that server-rendered `0.000s` where a measurement should be; a split-heading effect that shipped the `h1` as `visibility: hidden` until hydration; a noise overlay that repainted the viewport on a permanent animation frame loop. All four were replaced with markup and CSS that keep the content in the HTML. See [ADR 0002](docs/decisions/0002-replacing-four-library-components.md).
- **A reveal hid the whole page.** Entrance animations that start at `opacity: 0` and wait for a scroll observer left content invisible when hydration failed. Reveals now fail open: content is visible by default, the observer only adds the entrance, and a timer removes the class if the observer is starved.
- **The theme flashed.** Fixed with the boot script in `<head>` rather than a React effect.
- **The design scale drifted.** Before it was closed there were 16 type sizes, three radii, five accent colours and 513 off-scale values across 39 files. No amount of taste fixes that; a check does. See [ADR 0001](docs/decisions/0001-closed-token-set.md).
- **Chrome that encoded nothing.** Eyebrow labels, middle-dot meta strings, figure numbers, arrow glyphs on links and mono labels used as decoration all read as generated. They are banned in review, and the reasons are written down in the design system. See [ADR 0003](docs/decisions/0003-evidence-first.md) for the related rule about claims.

## What is not finished

- **One essay.** The writing archive is deliberately allowed to be empty rather than padded.
- **Evidence slots.** The KRYPT//ON record's evidence slot is open with nothing filed in it yet; the archive record carries its public repository. The pages say so, in those words.
- **Reviews owed.** The books stand on the shelf; the review beside each one is an open slot until it is written.
- **Two certificates held back.** Both say only that a special mention was received and neither names a subject, so neither is captioned until there is something honest to caption it with.
- **No test suite.** See the checks above. The gates catch drift in values, types and contrast, not in behaviour.

## Decisions

Short records of the choices with real tradeoffs:

- [0001 — The token set is closed](docs/decisions/0001-closed-token-set.md)
- [0002 — Replacing four library components with our own](docs/decisions/0002-replacing-four-library-components.md)
- [0003 — Evidence first, and what it forbids](docs/decisions/0003-evidence-first.md)
- [0004 — Halftone and dither as the visual language](docs/decisions/0004-halftone-and-dither.md)

## Using this code

[CONTRIBUTING.md](CONTRIBUTING.md) has the gates, the content rules and the chrome ban. The short version: run the checks, keep every value on the scale, and do not write a sentence the evidence cannot support.

## Contact

Rishi Patel — [ryzhe.the.one@gmail.com](mailto:ryzhe.the.one@gmail.com) · [github.com/Ryzhie](https://github.com/Ryzhie)
