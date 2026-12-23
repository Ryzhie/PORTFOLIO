# Contributing

The site is one person's archive, so most changes are content and most content is one file. These are the rules that keep it from drifting, and the checks that make the rules real.

## Run it

```bash
npm install
npm run build && npm start     # http://localhost:3000 — judge changes here
```

`npm run dev` is fine for text edits, but it does not reliably hydrate on the machine this is developed on. Anything with a reveal, a transition or a canvas gets checked against the production build.

## The gates

All four must be green before a change is finished.

```bash
npm run check:tokens     # every value on the closed scale
npm run check:contrast   # every ink against every surface, both themes, ≥ 4.5:1
npx tsc --noEmit         # types, including required content fields
npm run build            # runs check:tokens first, then the production build
```

`npm run build` also fails on a `check:tokens` violation, so a broken value cannot reach a deploy.

Three more gates run against a live `next start` and are part of the push battery:

```bash
npm run build && npm start -- -p 3141 &
BASE=http://127.0.0.1:3141 npm run check:mobile   # overflow, tap targets, input font, viewport
BASE=http://127.0.0.1:3141 npm run check:cursor   # every control's pointer promise
BASE=http://127.0.0.1:3141 npm run check:meta     # what a crawler receives, per route
```

For anything visual, also run the browser pass — screenshots at 1440 and 360 in both themes, with the console watched:

```bash
npm run build && npx next start -p 3111 &
OUT=/tmp/shots node scripts/shots.mjs
```

It prints any console error or horizontal overflow. It does not fail the build; read its output.

## Content

Content lives in two places. The records the code renders directly are typed objects in `src/content/`; the writing, the book shelf and the bench notes are markdown in `vault/`, read at build time — [vault/README.md](vault/README.md) is the schema for those, and the loader fails the build on a missing field, a bad date or a broken wikilink.

- **A project** is an object in `projects` in `src/content/projects.ts`. Required: `slug`, `title`, `status`, `pendingDisclosure`, `summary`, `tags`. Optional, each rendered only when present: `category`, `year`, `overview`, `motivation`, `decisions`, `challenges`, `lessons`, `nextSteps`, `evidence`, `holding`, `progress`, `needed`. `category` and `year` are left out when they are genuinely unknown, and the page says so rather than filing a guess. The route, the sitemap entry and the register listing are generated from the array; there is nothing else to update.
- **A piece of writing** is a markdown note in `vault/writing/` with frontmatter (`title`, `slug`, `kind`, `topic`, `date`, `excerpt`); the body is paragraphs, headings, quotes, asides, lists and footnotes.
- **A book** is a note in `vault/library/` (`slug`, `title`, `author`, `section`, and the optional `about`, `read`, `review`, `links`, `cover`, `isbn`, `order`).
- **A bench entry** is a note in `vault/explorations/` (`question`, `state`, `since`, `on`, `tried`, `found`, `open`, `holding`).
- **Metadata** is only written in `src/content/site.ts`. A route calls `metadataFor("/projects")` rather than declaring its own title or description, because the canonical URL, Open Graph card and sitemap all come from that one place.

An entry may be as thin as its evidence. A project with a summary and no overview is a valid entry; a project with an invented overview is not.

## The evidence rule

Everything you write has to be true of what the work actually reached.

- Use the status that is accurate: `completed`, `ongoing`, `experimental`, `planned`. Do not upgrade it because the page looks bare.
- Do not add a date, a measurement, a grade, a certificate detail or a caption that the source does not contain. If the date is unknown, the sentence has no date.
- The evidence slot is always shown. Do not fill it with a stand-in image; leave it saying "Awaiting evidence" until there is evidence.
- Nothing counts up to a number. A figure is printed as text, server-rendered.
- Empty states are invitations, not apologies. The archive is allowed to be short.

See [docs/decisions/0003-evidence-first.md](docs/decisions/0003-evidence-first.md) for what this has already ruled out.

## The chrome ban

Structural marks must encode something true. These do not, and they do not go in:

| Do not use | Use instead |
| --- | --- |
| Eyebrow labels in tracked capitals above a heading | A heading that says what the section is |
| Middle-dot meta strings (`name · role · year`) | A comma, or a full stop |
| Figure numbers (`Fig. 01`) where there is one figure | A plain caption |
| `01 / 02 / 03` on lists that are not sequences | Nothing — a list is a list |
| Arrow glyphs (`→`, `↗`, `←`) on links and buttons | An underline, and words |
| Mono, uppercase, tracked type for decorative labels | The sans face; mono is for real data (grades, times, dates, keys) |
| Traffic-light colours for level or status | A drawn mark plus the word, with the meaning available in place |

The token checker cannot see these — most of them are prose, not values — so they are held in review. The written test: delete the mark, and if nothing is lost, it was decoration.

## Values

Every value is in `src/app/globals.css`. If you need one that is not there, read [the design system](docs/design-system.md#6-changing-the-set) first: the bar for adding a value is that a job exists that the current set cannot do.

## Branches

Work on a branch and open a pull request. `main` is what deploys; the site is verified against a production build before it merges.
