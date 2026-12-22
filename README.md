# RYZHE

Source for [ryzhe.me](https://ryzhe.me), the site I publish under the name RYZHE — pronounced *rise*.

A repository should explain what the project does, why it exists, how it works, what went wrong, how it was checked and what is still missing. This one tries to. The site is the work; this file is the account of it.

## What it is

RYZHE is the name I work under. It started as a variation of my own name, went through Rishi and Ryzhie, and settled into something wider: the place where my maths, my engineering, my reading and my half-finished experiments are allowed to sit next to each other. It is not a company, not a product, and not a collection of trophies.

The identity has two layers, and the site keeps them apart on purpose:

- **RYZHE** — the wider layer. Curiosity, notes, experiments, taste. This is `/` and `/about`.
- **Rishi Patel** — the formal record. Subjects, results, experience, skills. This is `/profile`.

One person in two registers. Blending them into a single "about me" page would produce something that serves neither a reader who wants to know what I am curious about nor one who wants to know what I have done.

### The rule the code is built around

**Every claim sits at the level it actually reached.**

That rule is not a line in a style guide, it is a shape in the data model. A project record carries one of four words — `completed`, `ongoing`, `experimental`, `planned` — drawn as a mark and explained in place, so the word is never decoration. A skill carries `Practised`, `Familiar` or `Exploring` and keeps the evidence sentence for it on the back of the card. The certificate block says the original documents have not been audited against the page. Nothing is described as finished before it is.

The cost is visible: five project records, one essay, evidence slots that are mostly empty. A portfolio would fill them. The archive is sparse because the alternative is inventing things, and an invented measurement is worse than a missing one.

## The routes

| Route | What it is for |
| --- | --- |
| `/` | The entry. The name on a dithered field, one paragraph about who is writing, and the way in. |
| `/about` | RYZHE as an identity: what the name carries, the interests around it, what is happening now. |
| `/explorations` | The master for open questions: the desk, and the hobbies with no mark scheme beneath it — the cube, the radio, the scans, the shelf's neighbours. |
| `/gallery` | The master for the writing and the shelf: one server-side search over essays and books, tag chips from the entries' own topics, the bookshelf as a panel of the same page. |
| `/journey` | The record, reframed as a route: education, GCSE results, experience, certificates, skills, the direction under consideration. |
| `/socials` | The card. One object, one sentence, every destination the site has, with add-to-contacts and copy-link on top. Printed rather than interfaced. |
| `/projects` | The register: field notes on practical work, filterable by status. |
| `/projects/[slug]` | One record in eight parts, with a ruler above it showing which parts are on record and which are still slots. |
| `/projects/status/[status]` | The same register filtered to one level (`completed`, `ongoing`, `experimental`, `planned`). Generated so a filtered view is a real URL. |
| `/gallery/writing/[slug]` | One piece. Long pieces get a section rail and a reading-progress rule; every title is server-rendered text, never revealed by script. |
| `/gate` | The inside view: the parts of the system that are still being built. |

The five masters are `/about`, `/explorations`, `/gallery`, `/journey` and `/projects`; `/socials` is
the card and reaches the rest through the footer. The pre-v2 addresses are 301s and stay that way:
`/hobbies` → `/explorations#hobbies`, `/writing` → `/gallery`, `/writing/[slug]` →
`/gallery/writing/[slug]`, `/library` → `/gallery#library`, `/profile` → `/journey`, `/links` → `/socials`.

The table is the set as it stands; routes and their metadata are declared in `src/content/site.ts`, so adding one is an entry there plus a folder in `src/app/`.

Site copy is not in components. It is in `src/content/`, one typed object per record, and the route, the sitemap entry and the metadata are all generated from it. There is no CMS, no database, and no markdown pipeline: a written piece is an array of typed blocks, so an entry is edited in the same commit as the code that renders it.

## How it works

Next.js App Router with server components by default. Every route is prerendered, dynamic slugs included; only the pieces that answer the pointer — the dithered field, the halftone plates, the theme switch, the sound — are client components.

Three ideas carry most of the site:

**The record structure.** A project is not a prose page. It is eight named parts, and `src/components/projects/RecordRuler.tsx` decides which are on record, which are open slots and which the entry does not have. Sections with nothing in them are not rendered. The evidence slot is always rendered, because "no photograph filed yet" is information a reader is entitled to.

**Two image treatments, both procedural.** The home field is an interference pattern dithered to ink and paper — ordered, noise or line screening, with error diffusion on top — that resolves into colour only near the pointer. Record plates are a halftone screen: dots at a fixed cell size and angle that swell into the real photograph under the cursor. Both read their ink and paper from the design tokens at mount, so a plate inverts with the theme instead of forcing a dark section. Both honour `prefers-reduced-motion` — the automatic wander stops, and the halftone plate skips its entrance as well — and neither takes a pointer event it does not need.

**Two themes, one component set.** Instrument dark and archive paper define the same twelve slots, so a component is written once and works in both. The visitor's choice lives in `localStorage` and is applied by a synchronous script in `<head>`, before the first paint, because a React effect runs too late and a paper reader would get a dark flash on every navigation.

## Stack

| Layer | Choice | Why |
| --- | --- | --- |
| Framework | Next.js 16, App Router, Turbopack, Cache Components | Static prerender for a site that changes when I commit, streamed shell where a section is interactive |
| UI | React 19, TypeScript | Types are how the content model stays honest: a missing field is a compile error, not a blank section |
| Styling | Tailwind 4 with `@theme` in `src/app/globals.css` | The token file is also the utility manifest, so there is one place a value can be defined |
| Type | `next/font` — Bricolage Grotesque, JetBrains Mono | Self-hosted at build, no third-party font request, one grotesque for reading and one mono for real data |
| WebGL | `ogl` | Two shaders, no scene graph; three.js would be most of the page budget for none of the benefit |
| Motion | `motion`, GSAP, Matter.js | Each is used by one or two interactions where a gesture could not be written in CSS, and each is measured before it is adopted. Interface sound is a Web Audio engine written here, not a sampled pack |
| Icons | `lucide-react` | The header needs three: theme, sound, menu |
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
| `npm run check:contrast` | Any ink against any surface below 4.5:1, in either theme |
| `npx tsc --noEmit` | Type errors, including a content entry missing a required field |
| `npm run build` | Runs `check:tokens` first, then the production build |
| `node scripts/shots.mjs` | Not a gate: screenshots every route at 1440 and 360 in both themes and prints any console error or horizontal overflow it saw |

These are static analysis and a browser pass. There is no unit-test suite, and nothing here would catch a component that renders badly while staying on the scale. The browser pass is not optional for that reason.

## The design system, in a paragraph

Every value the site may use is in one file and nowhere else: five type sizes (12/14/16/20/26px) and two display clamps, six spacing steps (4/8/16/32/64/128px), one 2px radius, four measures, two typefaces, and a palette of nine neutral slots plus one accent and one data colour, defined once per theme. It is closed, and it is enforced rather than promised — `check:tokens` walks `src/` and fails the build on an arbitrary Tailwind value, a literal colour, an off-scale size or an alpha modifier, and it is the first step of `npm run build`. Closing the set was the intervention that made the site stop looking machine-made: a documented scale with no check is decoration. The full set, the enforced rules, the contrast floor and the marks the site refuses to use are in [docs/design-system.md](docs/design-system.md).

## What went wrong, and what I did

The problems are more useful than the result, so they are recorded as they happened.

- **Four library components failed measurement, not taste.** A tooltip that touched `window` during render and could not prerender; a counter that server-rendered `0.000s` where a measurement should be; a split-heading effect that shipped the `h1` as `visibility: hidden` until hydration; a noise overlay that repainted the viewport on a permanent animation frame loop. All four were replaced with markup and CSS that keep the content in the HTML. See [ADR 0002](docs/decisions/0002-replacing-four-library-components.md).
- **A reveal hid the whole page.** Entrance animations that start at `opacity: 0` and wait for a scroll observer left content invisible when hydration failed. Reveals now fail open: content is visible by default, the observer only adds the entrance, and a timer removes the class if the observer is starved.
- **The theme flashed.** Fixed with the boot script in `<head>` rather than a React effect.
- **The design scale drifted.** Before it was closed there were 16 type sizes, three radii, five accent colours and 513 off-scale values across 39 files. No amount of taste fixes that; a check does. See [ADR 0001](docs/decisions/0001-closed-token-set.md).
- **Chrome that encoded nothing.** Eyebrow labels, middle-dot meta strings, figure numbers, arrow glyphs on links and mono labels used as decoration all read as generated. They are banned in review, and the reasons are written down in the design system. See [ADR 0003](docs/decisions/0003-evidence-first.md) for the related rule about claims.

## What is not finished

- **One essay.** The writing archive is deliberately allowed to be empty rather than padded.
- **Evidence slots.** All five records have the slot open and no photograph or measurement filed in it yet. The pages say so, in those words.
- **Certificates.** The page shows placeholder placards for the awards; the original documents have not been checked against it, and the page states that too.
- **No test suite.** See the checks above. The gates catch drift in values, types and contrast, not in behaviour.
- **`public/hero-field.png` is 3.2 MB.** It is the largest asset on the site and should be a WebP. It is not a design decision, just an unfinished one.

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
