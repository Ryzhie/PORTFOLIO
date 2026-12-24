# 0005 — MARGINALIA: the route language after home

## Problem

The homepage is a plate in a technical dossier (PROT-148 direction; the synthesis head: build B's structure + the wave's cobalt hue + the 26px lede). The routes behind the doors — the record routes, the explorations desk, the gallery — had no shared language of their own beyond the closed token set: each route improvised its own annotation, its own scale marks, its own page furniture. Three measured defects sat in that gap: reading-bearing ticks drawn in rule colours at 1.16–1.95:1 against the 3:1 non-text floor (INSTRUMENT); no shared way for the author to add a fact beside a sentence without inventing chrome; and no production-facts unit or position readout on the site (PRESSWORK).

## Decision

MARGINALIA governs the site-wide route language — the dossier thesis extended by marginal notes that hold facts, with the ring mark as the annotation signature. Adopted regardless of direction:

- **`--annot`** (#A8A39B dark / #55524A paper) — the graphite pen: marginal notes and the three marks. Measured min 6.60:1 dark, 6.01:1 paper across all four surfaces; a new row in `scripts/contrast.mjs`.
- **`--annot-gutter`** (272px) — the note column. Annotated block: `grid-template-columns: var(--container-measure) var(--annot-gutter); column-gap: 32px` at ≥1040px; below 1040px the note sits under its paragraph, full measure, 2px pencil stem, 32px inset. Left-anchored, never hidden, never a tooltip.
- **Three marks, a closed set of SVG paths** — underline (`viewBox="0 0 300 32"`), bracket (`M8.4 2 L2.4 3.6 L2.9 30 L2.4 56.4 L8.4 58`, `viewBox="0 0 10 60"`), ring (`viewBox="0 0 100 40"`); stroke `currentColor` = `--annot`, `fill: none`, `stroke-width: 2`, round caps/joins, `vector-effect: non-scaling-stroke`, `aria-hidden`, `pointer-events: none`. A fourth shape is a new token with a new job.
- **Notes** are `<p class="marginal-note" role="note">` placed after their paragraph in DOM order, Bricolage Grotesque at `--text-small`, no third face, no sixth size.
- **Motion (motion-pattern-library §11):** MN-1 — the bracket stem draws and the note text fades as one block on mount (route arrival), pure CSS, no JS, no rAF; resting drawn state in the base style, keyframes with fill-mode none (a finished forwards/both animation stays in `document.getAnimations()` and leaks the idle count). MN-2 — the ring closes its at-rest ~10% overshoot gap on intent (hover / focus-within), a transition that ends by construction. Reduced motion: animation none, transition none; idle zero.
- **INSTRUMENT's ticks correction (mandatory):** reading-bearing ticks move to `--text-muted` (5.02–8.16:1 everywhere); rule colours stay structural only; major/minor by geometry (2px vs 1px). Applied to `SolveGauge.tsx`.
- **INSTRUMENT's settle** where it fits: `--ease-settle: cubic-bezier(0.22, 1.12, 0.32, 1)` + `needle-settle` keyframes at `--dur-enter`; event-driven, ends; never on prose or the printed number.
- **PRESSWORK's colophon and folio** as standalone furniture: the colophon (footer production-facts panel on `--doc-paper`/`--doc-ink`, mono line `--doc-muted`, 1px `--border-rule`, 10px squircle, 32px padding, static) and the folio (article position readout: JetBrains Mono `text-caption` in `--text-ink-muted`, 2×16px tick in `--page-hue`, computed from the article's own `h2` sequence, one IntersectionObserver per section change, zero rAF, fails open without JS).
- **Cobalt arrives only as a measured `--hue-home` update** — never as the global accent; the one-accent lock holds.
- **Emphasis without the wash:** `.em-mark` drops the shipped 16% hue tint (MARGINALIA §c3 — a fill behind text is a surface the contrast measurement has not seen and that fails on one of the two themes by construction); emphasis is the Fraunces Em italic in full ink.

## Consequences

- The lock holds: five type sizes 12/14/16/20/26, two display clamps, six spacing steps, one 10px squircle radius, one accent, 12 colour slots, 7 page hues. Two tokens added (`--annot`, `--annot-gutter`), one easing (`--ease-settle`), one keyframe set (`needle-settle`), four instrument-face classes (`.hw-scale`, `.hw-tick`, `.hw-needle`, `.hw-readout`).
- Seams compose the marginal-note system, the instrument-face vocabulary, the colophon and the folio; they never re-implement them. The pixel-reference (council/prototype/reference/) is the build-grade reference for the record routes; its §6 flags are triaged in council/build/flags-triage.md (foundations applied: em-mark, annotated block fluid column, folio stick; Seam B: progress band recess, register rail fade, status arc track; Seam D: folio placement; the --page-rule 65% option is parked in council/build/alternates.md for Rishi).
- Refused: a handwriting face, hand-drawn UI chrome, a highlighter wash, paper texture, doodles, tilted type, a pen cursor, hover-revealed notes, mono as annotation chrome, a fourth mark.
