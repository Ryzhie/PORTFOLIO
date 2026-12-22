# RYZHE — design notes

The brief: a personal archive that reads as evidence rather than advertisement.
Two layers, kept visibly distinct — **RYZHE** (the identity: curiosity, taste,
cross-disciplinary work) and **Rishi Patel** (the record: courses, grades,
experience, links).

## The set is closed

Every value the site may use is listed below. Nothing else is legal, and that is
enforced rather than promised: `npm run check:tokens` (which runs first in
`npm run build`) scans `src/` and fails on any value outside this page. The
tokens themselves live in one file, `src/app/globals.css`.

The intervention that works on machine-made design is not a better palette, it
is a short list of allowed values plus a check against it. A documented scale
with no check is decoration.

### Type — five sizes, two display clamps, nothing under 12px

| Utility | Size | Line height | Use |
| --- | --- | --- | --- |
| `text-caption` | 12px | 1.4 | metadata, dates, status words, fine print |
| `text-small` | 14px | 1.55 | dense body copy, UI, list summaries |
| `text-body` | 16px | 1.65 | article and narrative body |
| `text-title` | 20px | 1.3 | row titles, project and entry names |
| `text-heading` | 26px | 1.15 | section headings (`h2`) |
| `text-display` | `clamp(2.5rem, 5vw, 3.75rem)` | 1.02 | route `h1` |
| `text-mega` | `clamp(3.5rem, 13vw, 7.5rem)` | 0.92 | the home wordmark, once |

Two faces only: **Bricolage Grotesque** (`font-display`, `font-sans`) for
everything readable, **JetBrains Mono** (`font-mono`) for real data — grades,
times, dates, keys, addresses. Mono is never a decoration for a label. Weights:
normal, medium, semibold, bold. Letter-spacing: `tighter`, `tight`, `normal`,
`wide`; display tracking lives in `.display`, not at call sites. Line height is
owned by the size token, so there is no `leading-*` anywhere.

### Space — six steps

4, 8, 16, 32, 64, 128 px (`p-1`, `p-2`, `p-4`, `p-8`, `p-16`, `p-32`). Padding,
margin, gap and inset may only use these; `p-3`, `gap-6`, `mt-1.5` fail the
check. Widths and heights are not spacing and are set per element.

### Shape — one radius, no elevation

`rounded-card` is 2px. There is no other radius and no pill: a hairline box is
not a button. No `shadow-*`, no `blur-*`, no `backdrop-blur-*` — surfaces are
flat, separated by hairlines at `border-rule` (and `border-rule-strong` where a
plate edge must read). Depth is not one of our materials.

### Colour — one accent, one data colour, nine neutrals

| Slot | Dark | Paper | Use |
| --- | --- | --- | --- |
| `canvas` | `#07070A` | `#F6F5F1` | page ground |
| `surface` | `#12121A` | `#F4F3EE` | inset panels, cards |
| `surface-elevated` | `#1C1C24` | `#EDEBE4` | raised rows, receipts |
| `hover` | `#1E1E27` | `#E4E2D9` | pointer feedback on rows |
| `rule` | `#2A2A34` | `#D5D3C9` | hairline |
| `rule-strong` | `#3D3D4A` | `#B4B2A6` | plate edge, dashed perforation |
| `ink` | `#F2F1ED` | `#12120F` | primary text |
| `ink-secondary` | `#C9C8C1` | `#46453F` | body copy |
| `ink-muted` | `#A5A4AE` | `#5F5E56` | captions, metadata |
| `accent` | `#8A7CD8` | `#4A3D8F` | the one accent: links, focus, active |
| `accent-hover` | `#9C8FE6` | `#3B3173` | pointer state on the accent |
| `data` | `#4BA3C3` | `#26657A` | measurements and status marks |

Surfaces and inks are opaque. There are no alpha modifiers (`bg-canvas/85`), no
tinted near-blacks and no second accent: status is carried by the word plus a
2px mark whose colour is one of ink, accent, data or rule-strong. The palette is
the same set of slots in both themes, so a component written once works in both.

### Contrast

`npm run check:contrast` computes every ink against every surface in both
themes from the token file and fails below 4.5:1. Current worst pair: dark
accent on `hover`, 4.69:1. The paper theme's muted grey was the failure the
audit found (4.23:1 on its own cards); `#5F5E56` now clears 5.02:1 on the
darkest paper surface.

### Measures

`max-w-page` 1180px, `max-w-rail` 820px (reading column), `max-w-measure` 62ch
(prose), `max-w-brief` 44ch (short blocks). No other `max-w-[…]` exists.

## What the page is allowed to look like

Dark, typographic, quiet. One image treatment carries the visual weight: a
generated interference field, dithered to ink and paper, which resolves into
colour only where the cursor goes. Curiosity is the whole idea of the site, so
the surface behaves like something you have to investigate rather than scroll
past. Everything else stays disciplined — hairline rules, generous leading, no
cards inside cards, no glass, no gradient accents on type.

## Chrome we do not use

Structural marks must encode something true. These do not, so they are gone and
the token check keeps the values that attracted them from coming back:

- tracked-out ALL-CAPS eyebrow labels above headings. If a section needed an
  eyebrow to explain itself, the heading says it instead.
- meta strings joined with middle dots. A comma or a full stop.
- figure numbers (`Fig. 01`) for the single plate on the home page.
- `01 / 02 / 03` markers on projects, which are a list and not a sequence.
- `→` or `↗` appended to links and buttons. The underline is the affordance.
- mono, uppercase, tracking for decorative labels; that register is reserved
  for data.

## Primitives

- `.display` — display face, `500`, `-0.035em`, balanced wrapping. Size comes
  from the clamp utility beside it.
- `.rule-all`, `.rule-t`, `.rule-b`, `.ed3-rail`, `.ed3-hr` — hairlines shared
  by the route seams.
- `.ticket-card` — a perforated record card: one surface, hairline edge, no
  elevation.
- `.plate-mark` / `.figure-corner` — registration marks that hold a plate to the
  page.
- `.dotted-leader` — the dot run between a label and its value on a receipt
  row; it is real typography, not filler.
- `.grain-overlay` — fixed 3.5% film grain, animation disabled under
  `prefers-reduced-motion`.
- `FadeIn` — reveal-on-scroll that **fails open**: content is visible by default
  and the observer only adds the entrance, so a hydration failure can never
  produce a blank page.
- `DitherVeil` — ReactBits component (WebGL/ogl), pointer listeners moved to
  `window` so overlay content above the canvas still drives the reveal. Its
  colours are read from the tokens at mount; no literals live in the component.

## Rules we hold

1. If it is not true yet, the copy says how far it got (`completed`, `ongoing`,
   `experimental`) instead of claiming a result.
2. No public editing notes. Anything addressed to the owner lives in comments.
3. Motion answers attention: one orchestrated reveal, one cursor-driven
   interaction. No ambient animation competing with the text.
4. Structural marks (rules, status labels, registration marks) encode real
   information; they are never decoration. Numbering appears only where the
   content is genuinely ordered.
5. Empty states are written as invitations, not apologies.

## Motion (design-engineering rules)

Everything that moves follows five constraints encoded as tokens in
`globals.css`:

| Token | Value | Use |
| --- | --- | --- |
| `--ease-out` | `cubic-bezier(0.23,1,0.32,1)` | anything entering or answering a press |
| `--ease-in-out` | `cubic-bezier(0.77,0,0.175,1)` | on-screen movement between two states |
| `--ease-drawer` | `cubic-bezier(0.32,0.72,0,1)` | overlays and sheets |
| `--dur-press` | `140ms` | press feedback |
| `--dur-hover` | `180ms` | hover, colour, underline |
| `--dur-enter` | `420ms` | one entrance per view |

1. **Purpose before animation.** If it does not show a state change, confirm a
   press, or prevent a jarring swap, it does not animate.
2. **Under 300ms** for anything the pointer triggers. Only entrances run longer.
3. **Never `ease-in`.** It delays the first frame, which is the frame being watched.
4. **Nothing appears from `scale(0)`.** Entrances start at `0.97` with opacity.
5. **Pressables answer.** Every `button`, `.button` and `[data-pressable]` takes
   `scale(0.97)` on `:active`; disabled entirely under `prefers-reduced-motion`.

The theme switch runs through `document.startViewTransition` where available and
falls back to an instant attribute swap — interruptible, 240ms, skipped under
reduced motion.

## Checks

| Command | What it does |
| --- | --- |
| `npm run check:tokens` | fails on arbitrary values, literal colours, off-scale type/space/radius, foreign palette colours, elevation |
| `npm run check:contrast` | every ink against every surface, both themes, ≥ 4.5:1 |
| `npm run build` | runs `check:tokens`, then `next build` |

Both scripts are plain Node with no dependencies. They read `src/` and
`globals.css`; they do not import the app.
