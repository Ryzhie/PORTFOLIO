# The design system

The site uses 5 type sizes, 6 spacing steps, 1 radius, 12 colour slots and 2 themes. Each of those numbers is a budget, and the budget is the point: the failure mode this design system exists to prevent is drift, not ugliness.

Everything here is enforced by `scripts/check-tokens.mjs`, which runs as the first step of `npm run build`. If a value in this document and a value in the code disagree, the code is right and this document is a bug.

## 1. The problem the closed set solves

The first full pass of this site had 16 type sizes (8, 9, 9.5, 10, 11, 12, 13, 14, 15, 16, 17, 18, 24, 30, 36, 48px), three radii, five accent colours, ten white alphas and an ad-hoc set of near-blacks. None of those values was wrong on its own. Together they produced a page where nothing quite matched anything else, which is the visual signature of machine-made design: every element plausible, no two of them related.

The fix was not a better palette. It was a short list of allowed values plus a program that checks the list. A documented scale with no check is decoration — it survives exactly as long as everyone remembers it, and nobody remembers it.

Measured on the branch before the lockdown, against the rules below: **513 off-scale values across 30 files**. On the current tree: 0, over 106 files.

```
$ git show origin/swarm/spine:src/app/globals.css > /dev/null   # the branch before the lock
$ node scripts/check-tokens.mjs                                  # run there
check:tokens — 513 value(s) off the scale.
```

## 2. The set

### Type — five sizes, two clamps

| Utility | Size | Line height | Use |
| --- | --- | --- | --- |
| `text-caption` | 12px | 1.4 | metadata, dates, status words, fine print |
| `text-small` | 14px | 1.55 | dense body copy, interface text, list summaries |
| `text-body` | 16px | 1.65 | article and narrative body |
| `text-title` | 20px | 1.3 | row titles, project and entry names |
| `text-heading` | 26px | 1.15 | section headings (`h2`) |
| `text-display` | `clamp(2.5rem, 5vw, 3.75rem)` | 1.02 | route `h1` |
| `text-mega` | `clamp(3.5rem, 13vw, 7.5rem)` | 0.92 | the home wordmark, once |

Line height belongs to the size token. That is why `leading-*` is a build failure rather than a style question: a size and its leading are one decision, and splitting them is how you get 14px text with three different rhythms on one page.

Nothing is smaller than 12px. There is no caption-of-a-caption, and if a label cannot survive at 12px it is not worth printing.

Two faces: **Anybody** (`font-display`) for the wordmark and every heading, **Bricolage Grotesque** (`font-sans`) for everything readable, **JetBrains Mono** (`font-mono`) for real data — grades, times, dates, keys, addresses. Mono is the data face. It is not a decoration for labels; see the chrome ban in §5. Weights: normal, medium, semibold, bold. Letter-spacing: `tighter`, `tight`, `normal`, `wide`, with display tracking owned by `.display`.

### Space — six steps

4, 8, 16, 32, 64, 128px. Tailwind's `--spacing` unit is 4px, and the checker restricts padding, margin, gap, `space-*` and `inset` utilities to multipliers of 1, 2, 4, 8, 16 and 32.

`p-3`, `gap-6`, `mt-1.5`, `py-14` are all build failures, and that is the intention: the difference between 12px and 16px of padding is not a design decision, it is a rounding error with a preference. Widths and heights are not spacing and are set per element.

### Shape — one radius, no elevation

`rounded-card` is 10px, drawn as a squircle with `corner-shape: squircle` (a plain circular radius where the browser does not support it). There is no second radius and there are no pills. Page surfaces stay flat and are separated by hairlines at `border-rule`, with `border-rule-strong` where a plate edge has to read as an edge.

**One exception, added 22 Dec: the control face is metal.** Paper and ink are flat; a control that a hand meets on a device is a machined plate, and a machined plate carries light on its top edge and shade in its cavities. That light and shade is the `.hw-*` layer described in §2.1, and it is the only box-shadow on the site. There is no drop shadow, no blur and no elevation on any content surface; nothing floats, and nothing gains a shadow because it is "above" something else.

### The metal — one material, six primitives

Aluminium is the only material the site adds, and it is drawn from the neutrals that already exist: `--hw-face` is `surface-elevated`, `--hw-well` is `canvas` in dark and `hover` on paper, and the specular and shade are light and shadow (`rgb` white/black at low alpha), never paint. No colour enters the set through this layer, and a page hue can sit in a groove without the metal taking a hue of its own.

| class | what it is | where it is used |
| --- | --- | --- |
| `.hw-panel` | a brushed face, lit at the top edge, shaded at its foot | the `/gate` keypad plate, the library's shelf board |
| `.hw-well` | material removed: dark inside, shadowed lip, lit bottom rim | gate slots, the theme switch track, the volume channel, the skill meter, the speaker plate |
| `.hw-key` | material added: a bevel, a foot, 1px of travel on press | `Write to me`, the menu button, `Check code`, the status bezel |
| `.hw-grille` | perforated face, holes at a 4px pitch | the volume control's speaker plate |
| `.hw-led` | a lamp in `currentColor`, so the component that owns the state owns the colour | the `/gate` state lamp |
| `.hw-dial` | a turned thumb: domed face, knurled rim | the theme switch's thumb |
| `.hw-slot` | an inlay: a 2px bar sitting in a groove | the header's current-route mark |

The rules that keep it from becoming a synthesiser:

- A surface earns metal only if it is a **control**, or a **plate that holds controls**. Type, the wordmark, the portrait, the essay, `/links`, record paper and certificates stay paper — they are read, not operated.
- Choose the verb, not the decoration. A control that is pressed gets `.hw-key`; a control that is dragged or holds a value gets `.hw-well`; a face that holds several controls gets `.hw-panel`.
- One plate per region. The header has one row of metal controls, not seven separate ones; the gate has one keypad plate, not six plates.
- The metal never changes a colour. A lamp is `currentColor`; a selected switch is `--color-signal`; a filled slot is ink on well.

### Colour — nine neutrals, one accent, one data colour, one annotation ink

| Slot | Dark | Paper | Job |
| --- | --- | --- | --- |
| `canvas` | `#07070A` | `#F6F5F1` | page ground |
| `surface` | `#12121A` | `#F4F3EE` | inset panels, cards |
| `surface-elevated` | `#1C1C24` | `#EDEBE4` | raised rows, receipts |
| `hover` | `#1E1E27` | `#E4E2D9` | pointer feedback on rows |
| `rule` | `#2A2A34` | `#D5D3C9` | hairline |
| `rule-strong` | `#3D3D4A` | `#B4B2A6` | plate edge, perforation |
| `ink` | `#F2F1ED` | `#12120F` | primary text |
| `ink-secondary` | `#C9C8C1` | `#46453F` | body copy |
| `ink-muted` | `#A5A4AE` | `#5F5E56` | captions, metadata |
| `accent` | `#8A7CD8` | `#4A3D8F` | the one accent: links, focus, active |
| `accent-hover` | `#9C8FE6` | `#3B3173` | pointer state on the accent |
| `data` | `#4BA3C3` | `#26657A` | measurements and status marks |
| `annot` | `#A8A39B` | `#55524A` | the graphite pen: marginal notes and the three marks (never an accent) |

Two rules hold this table together:

1. **The slots are semantic, not decorative.** A component asks for `data` because it is printing a measurement, not because teal would look nice there. Status colour is carried by the word plus a 2px mark whose fill is one of ink, accent, data or rule-strong.
2. **Surfaces and inks are opaque.** There are no alpha modifiers (`bg-canvas/85`, `text-ink-muted/70`), no tinted near-blacks and no second accent. Translucency was how the first version got eleven shades of dark; every one of them changed the contrast ratio of the text sitting on it, and none of them was checkable.

### Measures

| Token | Width | Use |
| --- | --- | --- |
| `max-w-page` | 1180px | the page frame |
| `max-w-rail` | 820px | the reading column on record routes |
| `max-w-measure` | 62ch | prose |
| `max-w-brief` | 44ch | short blocks, standfirsts |

No other `max-w-[…]` exists.

### Motion

| Token | Value | Use |
| --- | --- | --- |
| `--ease-out` | `cubic-bezier(0.23, 1, 0.32, 1)` | anything entering or answering a press |
| `--ease-in-out` | `cubic-bezier(0.77, 0, 0.175, 1)` | movement between two on-screen states |
| `--ease-drawer` | `cubic-bezier(0.32, 0.72, 0, 1)` | overlays |
| `--dur-press` | 140ms | press feedback |
| `--dur-hover` | 180ms | hover, colour, underline |
| `--dur-enter` | 420ms | one entrance per view |
| `--stagger-step` | 40ms | one step between siblings in a staggered reveal |
| `--ease-settle` | `cubic-bezier(0.22, 1.12, 0.32, 1)` | INSTRUMENT's settle: a needle overshoots its mark and comes to rest (`needle-settle`, 420ms) |

`ease-in` is not in the set: it delays the first frame, which is the frame being watched. Nothing appears from `scale(0)` — entrances start at 0.97. Every pressable answers with `scale(0.97)` on `:active`, and every one of these is disabled under `prefers-reduced-motion`.

**M1 amended (THE AESTHETE, 24 Dec 10:15; rail removed by Rishi's word 24 Dec 11:25):** the homepage runs three motions — the mark wipes (M2), the plate's brush (M3), the page's one entrance. The homepage has no rail: the vertical thread line is removed entirely (Rishi, 24 Dec 11:25) — no rail, no fade stub, no replacement — and a rail survives only beside an essay's continuous prose section spine. See §7, Rulings recorded.

## 3. What `check:tokens` enforces

`scripts/check-tokens.mjs` has no dependencies. It walks `src/` (`.ts`, `.tsx`, `.js`, `.jsx`, `.css`, `.mdx`), skips `src/app/globals.css` — the one file allowed to hold literals — and then does two things: it parses every `className` attribute token by token, and it reads every JS/TSX line for a literal colour and every CSS line for a `font-size` or a literal colour.

The rules, with the reason each one exists:

| Rule reported | Example it fails on | Why it is a failure |
| --- | --- | --- |
| arbitrary value | `mt-[6px]`, `bg-[linear-gradient(…)]` | an arbitrary value is a design decision made at a call site, invisible to everyone else |
| spacing off the six steps | `p-3`, `gap-6`, `mt-1.5` | six steps is the rhythm; a seventh is a rounding error |
| position off the six steps | `left-9`, `top-[7px]` | same scale, same reason |
| font size outside the five-size set | `text-sm`, `text-3xl`, `text-[13px]` | the seven size tokens are the whole type system |
| font size declared outside the token file | `font-size: 13px` in a component `.css` | a size defined in a component cannot be found or changed |
| line-height declared outside the token set | `leading-relaxed` | leading belongs to the size token |
| letter-spacing outside the token set | `tracking-[0.18em]` | four tracking values, and display tracking lives in `.display` |
| font outside the token set | `font-serif` | two faces, self-hosted |
| measure outside the token set | `max-w-[46ch]` | four measures; a fifth is a second reading rhythm |
| radius outside the token set | `rounded-full`, `rounded-sm` | one radius. A pill is not a button here |
| colour outside the palette | `bg-teal-500`, `text-amber` | no colour exists off the slot list |
| alpha modifier outside the token set | `bg-surface/40`, `text-ink-muted/70` | translucency breaks contrast calculation and invites a second dark |
| literal colour outside the token file | `#8A7CD8`, `rgb(…)` in a component | the palette is one file; a hex in a component is a second palette |
| elevation we do not own | `shadow-lg`, `blur-sm`, `backdrop-blur-md` | depth is not a material this site has |

Failure output names the file, the line and the offending token, grouped by rule:

```
check:tokens — 12 value(s) off the scale.

  spacing off the six steps (9)
    src/components/WritingIndex.tsx:44  gap-6
    src/app/profile/page.tsx:31  py-14
    …
```

Passing output is one line, and the build prints it before anything compiles:

```
check:tokens — clean. 106 files, 5 type sizes + 2 clamps, 6 spacing steps, 1 radius, 1 accent.
```

### What the checker cannot see

Being precise about the blind spots matters more than the rules, because these are the places drift comes back:

- **Co-located CSS is only partly checked.** A `.css` file may declare a `font-size` (that fails) but a `padding: 13px` passes. Component stylesheets are trusted; keep them small.
- **Props and inline styles are not scanned.** `<StatusMark size={13} />` and `style={{ inset: 7 }}` sail through. The convention is that a numeric prop either maps onto a token or is an SVG geometry value, and the ones that map round to the nearest step inside the component.
- **Prose is not scanned at all.** "The record · Harrow, London" is banned chrome expressed as text; no regex will catch it. That rule is held in review (§5).
- **It checks values, not intent.** `text-data` on a heading passes the checker and still breaks the rule that the data colour is for measurements.

## 4. Two themes and the contrast floor

Both themes define the same twelve slots, so a component written once works in both. The visitor's choice is stored in `localStorage` under `ryzhe:theme`, applied by a synchronous script in `<head>` before first paint, and switched through `document.startViewTransition` where it exists (240ms, skipped under reduced motion).

`npm run check:contrast` reads the values out of `globals.css` — it does not restate them — and computes WCAG 2.1 relative luminance for every ink against every surface in both themes. Any pair below 4.5:1 fails the check.

Current matrix:

```
DARK                          canvas   surface  elevated     hover
ink                            17.80     16.48     14.97     14.63
secondary                      11.99     11.10     10.09      9.85
muted                           8.16      7.56      6.87      6.71
accent                          5.71      5.28      4.80      4.69
accent-hover                    7.17      6.64      6.03      5.89
data                            7.02      6.50      5.90      5.77
annot                           8.03      7.43      6.75      6.60
on-accent 5.58   on-ink 17.80

PAPER                         canvas   surface  elevated     hover
ink                            17.20     16.89     15.73     14.46
secondary                       8.82      8.66      8.06      7.41
muted                           5.97      5.87      5.46      5.02
accent                          8.17      8.03      7.47      6.87
accent-hover                   10.28     10.09      9.40      8.64
data                            5.97      5.86      5.46      5.02
annot                           7.15      7.02      6.54      6.01
on-accent 8.54   on-ink 17.20
```

The floor is 4.5:1 and the worst pair on the site is dark accent on hover at 4.69:1. That pair is also the reason `--bg-hover` in dark is `#1E1E27` and not `#22222C`: the prettier value put link text at 4.47:1 on the row the pointer was visiting.

The paper theme is where the audit found a real failure. Its muted grey was `#75746C`, which read at 4.53:1 on the page ground and **4.23:1 and 3.94:1 on its own cards and inset panels** — text that passes on the page and fails inside a card. `#5F5E56` fixes it at 5.02:1 on the darkest paper surface.

Two honest limits of this check: it verifies text against flat surfaces, so it says nothing about text over the dithered field or halftone plates (those are ink on generated ground, designed to hold contrast at the extremes), and it does not check the 3:1 non-text requirement for focus rings and hairlines, which are chosen by eye.

`npm run check:contrast-pixels` closes both: it is the rig's composited-pixel contrast scan, using PR #9's author method (PROT-166), corrected to a per-element probe (PROT-181). It loads each route in a real browser, hides the text, and probes every painted text run at its own true position — scrolling each run into view instantly, settling, then sampling an 18-point grid of the viewport pixels inside that run's fresh viewport rect (gate 4.5:1, worst pixel). A run below the floor is attributed to fixed chrome (`CHROME`, counted separately) when `elementsFromPoint` at the worst pixel finds a covering fixed element. Reading-bearing non-text marks (`.hw-tick`, `.hw-needle`, `[data-contrast-nontext]`) are probed the same way against the background 2 px outside their fresh rect (gate 3:1, the ticks rule). Stop-indexed screenshot plates were removed after they sampled the wrong element during scroll and invented a 1.19:1 defect where the page actually reads 8.4:1.

Before scanning (and on demand with `npm run check:contrast-pixels:selfcheck`, no server needed), the probe runs a self-check against a synthetic fixture with known painted colours: a known-good ink/ground pair measured at the top and deep down a 3000 px page must read its computed ratio (no false fail), a known-invisible pair must be caught, a non-text mark must read its computed ratio, and a run under a fixed bar must be attributed as CHROME. The self-check runs on every scan too; if the probe's own sanity fails the harness exits 2 (or 1 in `SELFCHECK=1` mode) instead of reporting a contrast verdict.

## 5. The chrome ban

Structural marks have to encode something true. The following read as generated decoration, they were on the first version of every route, and they are not allowed back. The token check cannot see most of these, so they are held in review.

| Banned | Example that was on the site | What it implied | Written instead |
| --- | --- | --- | --- |
| Eyebrow labels | small tracked capitals above every heading: `PROFESSIONAL RECORD` | that the heading is insufficient without a category above it | the heading says it: "Education", "Experience", "Certificates" |
| Middle-dot meta strings | `Rishi Patel · UK`, `Local models · 2026`, `category · year` | a template filling in fields | a comma, or a full stop: `Local models on a laptop, 2026` |
| Figure numbers | `Fig. 01 —` above the single home plate | a sequence of figures where there is one | a plain caption |
| Index numbers on non-sequences | `01`, `02`, `03` beside project titles | that a list is a sequence | removed. A register is numberable; the parts of one record are not |
| Arrow glyphs on links | `Read the notes ↗`, `← Register index` | navigation as a button | an underline, and words: "All writing", "Register" |
| Mono uppercase for decorative labels | `PERSONAL IDENTITY · RISHI PATEL · UK` in JetBrains Mono | instrumentation, about prose | the same words in the sans face at body or caption size |
| Traffic-light status | green/amber/red dots for level | that level is a machine state | a drawn mark plus the word, with a sentence explaining the level |

The pattern behind all seven: **chrome that stands in for structure the content does not have.** When the content has the structure, the mark earns its place — the register's record numbers, the eight-part ruler, the mono face on grades and times, the perforation on a ticket card. Numbering appears only where the content is genuinely ordered, and mono appears only on data.

A test that generalises: delete the mark. If nothing is lost, it was decoration.

## 6. Changing the set

The set is closed, not frozen. It has been changed deliberately — the paper accent moved from `#8A7CD8` to `#4A3D8F` to reach contrast, and `--bg-hover` moved for the same reason. The process is short and the bar is high:

1. Name the job the current set cannot do. "It would look better" is not a job; "the record plates need a second ink for the caption line" is.
2. Ask whether the job can be done with a slot that already exists. Nine times out of ten it can.
3. If it cannot: add the slot to `src/app/globals.css` — both themes, same name — and to the table in this document in the same commit.
4. Run `check:contrast` for a new colour and `check:tokens` for everything else. Both must pass before the change is proposed.
5. Expect the change to be read as a cost, because it is one: every value in the set is a value someone has to hold in their head. The set is small so that it can be remembered.

## 7. MARGINALIA, INSTRUMENT, PRESSWORK — the route language after home

The homepage is a plate in a technical dossier. The routes behind the doors read it as a shared language: the dossier thesis extended by marginal notes that hold facts, with the ring mark as the annotation signature (decision 0005). Three pieces of furniture are shared; the seams compose them and never re-implement them.

### MARGINALIA — the marginal-note system

- `--annot` — the graphite pen: `#A8A39B` dark / `#55524A` paper. Measured against the four surfaces in both themes (dark min 6.60:1, paper min 6.01:1); a row in `scripts/contrast.mjs`. It sits beside the twelve slots and is never an accent.
- `--annot-gutter` — 272px, the note column. Annotated block: content column fluid `minmax(0, 1fr)` + 32px gap + `var(--annot-gutter)` at ≥1040px (fills the 1116px content box); below 1040px the note sits under its paragraph, full measure, 2px pencil stem, 32px inset. Left-anchored; never hidden, never a tooltip.
- Three marks, a closed set of SVG paths (verbatim from the MARGINALIA board): underline (`M3 24 C 70 16, 130 29, 190 21 S 262 27, 297 20`, `viewBox="0 0 300 32"`), bracket (`M8.4 2 L2.4 3.6 L2.9 30 L2.4 56.4 L8.4 58`, `viewBox="0 0 10 60"`), ring (`M51 3 C 79 2.2 97.4 7.8 97.6 19.6 C 97.8 32.2 75 37 48 37.4 C 22 37.8 2.6 32.2 2.8 20.2 C 3 8.2 24 2.4 52.6 3.4`, `viewBox="0 0 100 40"`). Stroke `currentColor` = `--annot`, `fill: none`, `stroke-width: 2`, round caps/joins, `vector-effect: non-scaling-stroke`, `aria-hidden`, `pointer-events: none`. A fourth shape is a new token with a new job.
- Notes are `<p class="marginal-note" role="note">` after their paragraph in DOM order, Bricolage Grotesque at `--text-small`. No third face, no sixth size.
- Motion (motion-pattern-library §11): **MN-1** — the bracket stem draws and the note text fades as one block when the note mounts (route arrival), pure CSS, no JS, no rAF; the resting drawn state is the base style and the keyframes run with fill-mode none (a finished forwards/both animation stays in `document.getAnimations()` and leaks the idle count). **MN-2** — the ring closes its at-rest ~10% overshoot gap on intent (hover / focus-within on the host phrase) over `--dur-hover` on `--ease-rule`, a transition that ends by construction. Reduced motion: animation none, transition none — everything drawn; idle zero.
- Refused: handwriting face, hand-drawn UI chrome, highlighter wash, paper texture, doodles, tilted type, pen cursor, hover-revealed notes, mono annotation chrome, a fourth mark.

### INSTRUMENT — the instrument face and the settle

- `--ease-settle: cubic-bezier(0.22, 1.12, 0.32, 1)` + `@keyframes needle-settle` (0% → 58% overshoot 1.048 → 82% recede 0.984 → 100% rest) at `--dur-enter` 420ms; event-driven, ends; never on prose or the printed number.
- **Idle-gate rule:** post-settle `document.getAnimations()` must be exactly 0 — a finished WAAPI animation with `fill: forwards` still registers there. The settle sets its resting transform in the base style and runs keyframes with `animation-fill-mode: none` (or removes the animation on `animationend`).
- Classes: `.hw-scale` (track, `--border-rule`), `.hw-tick` (1px minor / 2px major, `--text-muted`), `.hw-needle` (2px, `--accent-data`), `.hw-readout` (`.hw-well` + mono value + unit, 10px squircle, rim `--border-rule`). Every value resolves to an existing slot.
- **Ticks correction (mandatory):** reading-bearing ticks move from rule colours (measured 1.16–1.95:1, below the 3:1 non-text floor) to `--text-muted` (5.02–8.16:1 everywhere); major/minor by geometry (2px vs 1px). Rule colours stay structural only.

### PRESSWORK — folio
- **Folio** (article routes): JetBrains Mono `text-caption` (12px) in `--text-muted`; 2×16px tick in `--page-hue`; count/current computed from the article's own `h2` sequence; one IntersectionObserver per section change (zero rAF, zero scroll listeners); reduced motion keeps it; without JS it does not render (fails open). It sticks at 64px on a canvas chip (static below 1040px).

### Applied from the pixel-reference flags (24 Dec 01:20)

- `.em-mark` drops the shipped 16% hue tint — emphasis is the Fraunces Em italic in full ink (MARGINALIA §c3).
- The annotated block's content column is fluid `minmax(0, 1fr)` (content + 32px gap + 272px gutter fills the 1116px content box).
- The folio sticks at 64px on a canvas chip (static below 1040px).
- `--page-rule` is unchanged (42% mix; the 65% option is parked in council/build/alternates.md for Rishi).

### Rulings recorded (DICTATOR, 24 Dec 00:53)

- Reduced motion keeps an opacity-only ≤200ms settle (proposed bible amendment).
- Per-route hue vars stay wired-but-inert.
- The paper-mass token amendment is rejected for the build (bible value stands).
- Scroll may be held ≤560ms during owned transitions with release-on-interrupt (codified in the transition utilities).

### Rulings recorded (24 Dec 10:15–10:47)

- **M1 amendment (THE AESTHETE, 10:15; rail removed by Rishi's word 11:25).** The home rail sits at rest, full height, at 1440; **amended 11:25: the home rail is removed entirely** (Rishi, 24 Dec 11:25) — no rail, no fade stub, no replacement — and a rail survives only beside an essay's continuous prose section spine, never beside the homepage's carded compositions. Homepage motion list: the mark wipes (M2), the plate's brush (M3), the page's one entrance.
- **Colophon withdrawn (DICTATOR 10:47, Rishi's word 10:46).** The PRESSWORK colophon element is removed from the design system, not restyled; PRESSWORK narrows to the folio only. The production facts remain available statements, and no footer card returns.
- **Desktop composition law (THE AESTHETE, 10:15).** The 12-column spine, its four datum lines and the mechanical test — §8.

## 8. Desktop composition — the spine law

THE AESTHETE, 24 Dec 10:15. Before this law the desktop grammar was a set of floating offsets: a gutter token, a portrait bleeding `right: -3%` and `-24%` per breakpoint, marginal notes hanging left of arbitrary columns. Each was defensible alone and none shared a datum, which is the signature of a composition thrown together. The cure is one anchor system with every offset derived from it.

**The 1440 column spine.** One anchor grid owns the desktop page: a fixed 12-column grid on the 1180px page container (`max-w-page`), columns equal, gutters the 32px spacing step. Mobile (≤759px) keeps the single column — one column cannot be disoriented.

**Four datum lines, and only four.** The left content edge (spine column 1), the prose column (columns 2–7 = the 62ch measure, `max-w-measure`), the gutter (columns 8–10 = the 272px note column, `--annot-gutter` unchanged in value and now gridded), and the right margin (columns 11–12). The portrait, the register rows and the section marks all take their x-origin from one of these four lines.

**The placement law.** Every block either fills the prose column, spans prose + gutter, or occupies the gutter. No block hangs at an ad-hoc offset. The plate's bleed is expressed as bleeding to the spine's right margin edge and clipping at the viewport with the mask-fade — not as free `right: -3%` floats re-guessed per breakpoint. The portrait spans columns 8–12 at 1440 with its left edge on the gutter's datum, so portrait and prose share a line and the composition reads as one intent.

**Vertical rhythm.** Sections open on the existing 4px page-hue rule, and the spine's rows sit on the 64px step. Between-step offsets (the 48px, the disoriented gap) are eliminated: if a block wants 48px, it is wrong.

**The test, mechanical.** A desktop screenshot passes when every ink edge of every block sits on one of the four datum lines (±0px), the portrait and prose share at least one datum, and no gap between blocks is off the 4/8/16/32/64/128 ladder. If the check fails, the composition is thrown-together whatever it looks like.

## 9. The law gate

`npm run check:law` runs `scripts/check-law.mjs`, the mechanical gate for the Instrumental editorial archive's law. It checks the radius inventory, non-token shadows, document-wide cursor replacement, `backdrop-filter` scope, glass treatments, skeleton labels in the served HTML, the seven route hues, the portrait's hue histogram, the desktop spine datums, and the painted-contrast ratchet. Every check prints PASS, FAIL, REPORT, SKIP or MANUAL, and the process exits non-zero on any FAIL.

`--json` gives a machine-readable verdict. `SELFCHECK=1` proves every check can fail on a deliberately broken fixture. The static checks need no browser; the browser checks need `BASE=http://127.0.0.1:<port>` and `--browser`, and the contrast ratchet is included with `--all`. The dock check is MANUAL: whether a control cluster is "permanently exposed" is a design ruling, not a DOM fact the gate can fail reliably.
