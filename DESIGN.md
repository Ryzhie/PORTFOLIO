# Design notes — moved

The design system now lives in **[docs/design-system.md](docs/design-system.md)**. It is the canonical document: the closed value set, the rules `npm run check:tokens` enforces, the two themes and their contrast floor, and the chrome the site refuses to use.

This file is kept as a pointer because it is the address people already have.

## In one paragraph

Every value the site may use is defined once, in `src/app/globals.css`: five type sizes and two display clamps, six spacing steps, one 10px squircle radius, four measures, two faces, and twelve colour slots — nine neutrals, one accent, one data colour — defined identically in both themes. It is closed and enforced: `scripts/check-tokens.mjs` runs as the first step of `npm run build` and fails on any arbitrary value, literal colour, off-scale size, foreign radius, alpha modifier or shadow, naming the file and line. Contrast is checked separately (`npm run check:contrast`): every ink against every surface, both themes, 4.5:1 floor, worst current pair 4.69:1. Marks that encode nothing — eyebrow labels, middle-dot meta strings, figure numbers, numbering on non-sequences, arrow glyphs on links, mono as decoration — are banned in review.

## Where things are now

| Topic | Document |
| --- | --- |
| Values, checks, themes, chrome ban | [docs/design-system.md](docs/design-system.md) |
| Why the set is closed | [docs/decisions/0001-closed-token-set.md](docs/decisions/0001-closed-token-set.md) |
| Why the claim rule forbids things | [docs/decisions/0003-evidence-first.md](docs/decisions/0003-evidence-first.md) |
| The image language | [docs/decisions/0004-halftone-and-dither.md](docs/decisions/0004-halftone-and-dither.md) |
| The gates and the content rules | [CONTRIBUTING.md](CONTRIBUTING.md) |
