# RYZHE

A personal archive for Rishi Patel — a running record of what is being built,
read and measured across engineering, computing, physics and mathematics.
Live at [ryzhe.vercel.app](https://ryzhe.vercel.app).

The site holds one rule: **every claim sits at its true level.** Work is
labelled `completed`, `ongoing` or `experimental`, and nothing is described as
finished before it is. That rule is why the writing section can be empty and
why a project page says "familiarity, not a finished robot" where a portfolio
would say "robotics experience".

## Stack

- Next.js 16 (App Router, Turbopack, Cache Components)
- React 19, TypeScript
- Tailwind CSS 4 — design tokens in `src/app/globals.css`
- framer-motion, lucide-react
- Deployed on Vercel

## Running it

```bash
npm install
npm run dev      # http://localhost:3000
npm run build
npm start        # production build
```

`npm run build` must pass and `npx tsc --noEmit` must be clean before a change
is finished.

## How the content is structured

There is no CMS and no database. Every word on the site is a typed object in
`src/content/`, so an entry is edited in the same commit as the code that
renders it.

| File | Holds |
| --- | --- |
| `src/content/site.ts` | The site's identity: name, canonical URL, contact links, and the title and description each route publishes |
| `src/content/projects.ts` | The field notes — one object per project |
| `src/content/writing.ts` | Essays and short notes |
| `src/content/profile.ts` | The formal record: education, results, experience, skills |
| `src/content/about.ts` | The three About modules: identity, interests, now |

`DESIGN.md` documents the tokens, the type scale and the five rules the page
holds itself to. Read it before adding a component.

## Adding a project

Append an object to `projects` in `src/content/projects.ts`:

```ts
{
  slug: "bench-supply",          // becomes /projects/bench-supply
  index: "06",                   // the number printed beside the title
  title: "Bench supply",
  category: "Engineering & Electronics",
  status: "experimental",        // completed | ongoing | experimental | planned
  year: "2026",
  pendingDisclosure: false,
  summary: "One sentence a visitor can act on.",
  overview: "What it is and where it got to.",   // optional
  motivation: "Why it was started.",             // optional
  decisions: ["…"],                              // optional
  challenges: ["…"],                             // optional
  lessons: ["…"],                                // optional
  nextSteps: ["…"],                              // optional
  tags: ["Power", "Measurement"],
  accentTone: "teal",            // iris | teal | amber
}
```

Only `summary` is required beyond the metadata. Every optional section that is
absent is simply not rendered, so a new entry can be honest about how little
there is to say yet. The route, the sitemap entry and the home-page listing are
generated from this array — there is nothing else to update.

## Adding a piece of writing

Append an object to `writingEntries` in `src/content/writing.ts`:

```ts
{
  slug: "what-a-quantised-model-costs",
  title: "What a quantised model costs",
  kind: "article",               // article | note
  date: "March 2026",
  topic: "Local models",
  status: "published",           // published entries are listed in the sitemap
  excerpt: "One sentence that earns the click.",
  readingTime: "6 min",          // optional
  body: ["First paragraph.", "Second paragraph."],
  references: ["Author, Title, Year"],  // optional
}
```

`body` is an array of paragraphs rendered in order. There is no MDX pipeline:
if a piece needs more than paragraphs and a reference list, extend the
`WritingEntry` type and the route at `src/app/writing/[slug]/page.tsx` together.

## Metadata, icons and the 404

- `src/content/site.ts` is the only place a title, description or canonical URL
  is written. Routes call `metadataFor("/projects")` rather than declaring their
  own strings.
- `src/app/opengraph-image.png` is the 1200×630 card used for link previews;
  `src/app/icon.png`, `src/app/apple-icon.png` and `src/app/favicon.ico` are the
  icon set.
- `src/app/sitemap.ts` and `src/app/robots.ts` are generated from the same
  content, so a new project appears in both without an edit.
- `src/app/not-found.tsx` is the 404. It lists what the site actually holds
  instead of apologising.

## Deployment

Pushes to `main` are the production branch. The Vercel project is `ryzhe` and
the production URL is `https://ryzhe.vercel.app`; `siteConfig.url` in
`src/content/site.ts` must match it, because the canonical URLs, the Open Graph
image URL and the sitemap are all built from that value.

## Contact

Rishi Patel — [ryzhe.the.one@gmail.com](mailto:ryzhe.the.one@gmail.com) ·
[github.com/Ryzhie](https://github.com/Ryzhie)
