# Documentation index

The one page to open to find anything in this repository's documentation. Every entry is a real
file, checked against the tree when this index was written; each line says **what the document is,
what it covers, and when to read it** — not just a link. The machine-readable companion is
[`documents.json`](documents.json), which is generated from `scripts/index-docs.mjs` so it cannot
drift from the files it lists.

Eleven documents are in the curated index below: three orientation files, four decision records,
one design system, one taxonomy, a pointer to the design system, and one guide to the vault that
feeds the site. The working docs at the bottom of this page sit beside them.

## If you are looking for…

| you want to know… | read |
| --- | --- |
| what this site is, who it is for, and why it exists | [README.md](../README.md) |
| how to run it and which checks must pass before a change ships | [CONTRIBUTING.md](../CONTRIBUTING.md) |
| which type sizes, spacing, radii and colours are allowed | [docs/design-system.md](design-system.md) |
| which status or level word a badge may carry | [docs/TAXONOMY.md](TAXONOMY.md) |
| why a value or a rule was locked in the first place | [docs/decisions/](decisions/) |
| how to add an essay, a book or an exploration | [vault/README.md](../vault/README.md) |
| where the old design notes went | [DESIGN.md](../DESIGN.md) |
| how an agent should work in this repo | [AGENTS.md](../AGENTS.md) |

## Orientation

- **[README.md](../README.md)** — orientation · *read first.* What RYZHE is, the two-layer identity
  (RYZHE the wide layer, Rishi Patel the record), and the evidence-first rule the whole site is a
  shape of. Explains why the archive is sparse on purpose.
- **[CONTRIBUTING.md](../CONTRIBUTING.md)** — process · *read before changing anything.* How to run
  the site (`npm run build && npm start`, not `next dev` on this machine) and the four gates that
  must be green: `check:tokens`, `check:contrast`, `tsc --noEmit`, `build`.
- **[AGENTS.md](../AGENTS.md)** — agent rules · *read before writing code with an AI agent.*
  Next.js regenerates this file; it points at the installed Next docs and the upgrade-reminder
  workflow. Do not hand-edit; the build re-creates it.

## Decisions

Numbered, chronological, one line each on what the record settles. Read the one whose subject you
are touching; each states the problem, the decision, and the consequences (good and bad).

- **[0001 — The token set is closed](decisions/0001-closed-token-set.md)** — settles that every
  design value is a fixed, machine-checked set, after 513 off-scale values drifted in. *Read when
  tempted to add a size, colour or radius.*
- **[0002 — Replacing four library components with our own](decisions/0002-replacing-four-library-components.md)**
  — settles why a tooltip, counter, split-heading and noise background were rewritten in CSS and
  markup: each failed under prerender as a measurable defect. *Read before adopting a component
  library demo.*
- **[0003 — Evidence first, and what it forbids](decisions/0003-evidence-first.md)** — settles that
  every claim sits at the level it actually reached, and lists the concrete claims the rule has
  already killed. *Read before writing any content that asserts something about Rishi.*
- **[0004 — Halftone and dither as the visual language](decisions/0004-halftone-and-dither.md)** —
  settles that the site's only image language is procedural dither (the field) and halftone
  (documents), driven by the pointer. *Read before adding any imagery.*

## Design system

- **[docs/design-system.md](design-system.md)** — the canonical design document. The closed value
  set (five type sizes, two display clamps, six spacing steps, one 10px squircle radius, twelve
  colour slots, two themes), the rules `scripts/check-tokens.mjs` enforces, the contrast floor, and
  the chrome the site refuses. *Read when building or reviewing any UI.* If this document and the
  code disagree, the code is right and this document is a bug.
- **[docs/TAXONOMY.md](TAXONOMY.md)** — the two badge vocabularies: work status (projects) and
  personal confidence (hobbies and skills), the never-mix rule between them, and the third axis
  (the notebook's open/parked/resolved) that must not be confused with either. *Read before
  rendering or writing any status or level label.*
- **[DESIGN.md](../DESIGN.md)** — a pointer kept because it is the address people already have. It
  forwards to `docs/design-system.md` and carries a one-paragraph summary. *Read only if you
  followed an old link; otherwise go to the design system.*

## Guides

- **[vault/README.md](../vault/README.md)** — how the Obsidian vault at the repo root is the
  build-time content source. Frontmatter schemas for writing, library and explorations; body syntax;
  wikilinks; and the full list of what fails the build. *Read before adding or editing a note.*

## Working docs

Not in the curated index and not regenerated with it: each is a dated record of a pass over the
site, with the branch and commit that produced it in its header. Read them as evidence of why the
site is shaped the way it is, not as a statement of the current state — the current state is the
code, `docs/design-system.md` and `docs/ROUTE-MAP.md`.

- **[docs/ROUTE-MAP.md](ROUTE-MAP.md)** — the v2 route map: every route, its master, its hue and
  its card. The one living doc in this group; the redirects table is the truth for old addresses.
- **[docs/PERFORMANCE-BUDGET.md](PERFORMANCE-BUDGET.md)** — the measured weight of every route and
  the budgets to hold it to (branch audit, `0d20c13a`).
- **[docs/INTERACTION-MATRIX.md](INTERACTION-MATRIX.md)** — every control, its inputs, keyboard,
  reduced-motion and sound behaviour, at the same branch state.
- **[docs/DEVICE-TEST-MATRIX.md](DEVICE-TEST-MATRIX.md)** — what to check on each device class,
  and what only hardware can close.
- **[docs/SOUND-SPEC.md](SOUND-SPEC.md)** — the sound inventory and the policy for it (amended
  in place as rulings land).
- **[docs/CONNECTION-MAP.md](CONNECTION-MAP.md)** — how the routes reference each other, and what
  carries the load when one moves.
- **[docs/KEEP-REMOVE-TABLE.md](KEEP-REMOVE-TABLE.md)** — the duplicate-object inventory behind
  the one-object-one-home rule, with its approval status per row.
- **[docs/SWARM-BOARD.md](SWARM-BOARD.md)** — the crew's working board log for the sweep that
  built v2. History.

---

## This index is generated-adjacent

[`documents.json`](documents.json) is the array of documents as data — `id`, `title`, `kind`,
`path`, `summary`, `status`, `updated` (from git) and `tags`. Rebuild it with:

```bash
node scripts/index-docs.mjs          # repo docs only -> docs/documents.json
node scripts/index-docs.mjs --all    # also the Captain's reports/handoffs/renders/plans
```

The `--all` form reads the crew's working folders by absolute path and is for local use; the
committed `documents.json` covers only documents that live in this repository.
