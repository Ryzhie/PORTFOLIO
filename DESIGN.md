# RYZHE — design notes

The brief: a personal archive that reads as evidence rather than advertisement.
Two layers, kept visibly distinct — **RYZHE** (the identity: curiosity, taste,
cross-disciplinary work) and **Rishi Patel** (the record: courses, grades,
experience, links).

## What the page is allowed to look like

Dark, typographic, quiet. One image treatment carries the visual weight: a
generated interference field, dithered to ink and paper, which resolves into
colour only where the cursor goes. Curiosity is the whole idea of the site, so
the surface behaves like something you have to investigate rather than scroll
past. Everything else stays disciplined — hairline rules, generous leading,
no cards, no glass, no gradient accents on type.

## Tokens

Defined once in `src/app/globals.css` (`@theme inline` maps them to Tailwind
colour/font utilities). Theme switches by `data-theme` on `<html>`:

| Token | Dark | Paper | Use |
| --- | --- | --- | --- |
| `--bg-canvas` | `#07070A` | `#F6F5F1` | page ground |
| `--bg-surface` | `rgba(20,20,26,.66)` | `rgba(255,255,255,.76)` | inset panels |
| `--bg-elevated` | `rgba(28,28,36,.8)` | `rgba(244,243,238,.9)` | raised rows |
| `--border-rule` | `rgba(255,255,255,.075)` | `rgba(17,17,16,.1)` | hairlines |
| `--text-ink` | `#F2F1ED` | `#12120F` | primary text |
| `--text-secondary` | `#B6B5AE` | `#46453F` | body copy |
| `--text-muted` | `#84838E` | `#75746C` | captions, metadata |
| `--color-signal` | `#8A7CD8` | `#5B4CA8` | accent, focus, active |
| `--accent-teal` | `#4BA3C3` | `#2F7F99` | secondary data |
| `--accent-amber` | `#E0B25C` | `#9A6F1E` | completed state |

Type: **Bricolage Grotesque** (`--font-display` / `--font-sans`) for everything
readable, **JetBrains Mono** (`--font-mono`) for measurements, dates and keys.
Display sizes run to `clamp(4.5rem, 15vw, 12rem)` on the index; body sits at
15–17px with 1.6–1.7 leading and a 62ch measure.

## Primitives

- `.display` — tight-tracked display type (`-0.035em`, `0.94` line-height)
- `.glass-pill` / `.liquid-glass` — retained for existing route components
- `.kbd-cap`, `.link-dotted`, `.rule-all`, `.ed3-rail` — structural utilities
  shared by the route seams
- `.grain-overlay` — fixed 3.5% film grain, animation disabled under
  `prefers-reduced-motion`
- `FadeIn` — reveal-on-scroll that **fails open**: content is visible by default
  and the observer only adds the entrance, so a hydration failure can never
  produce a blank page
- `DitherVeil` — ReactBits component (WebGL/ogl), pointer listeners moved to
  `window` so overlay content above the canvas still drives the reveal

## Rules we hold

1. If it is not true yet, the copy says how far it got (`completed`, `ongoing`,
   `experimental`) instead of claiming a result.
2. No public editing notes. Anything addressed to the owner lives in comments.
3. Motion answers attention: one orchestrated reveal, one cursor-driven
   interaction. No ambient animation competing with the text.
4. Structural marks (rules, numbering, status labels) encode real information;
   they are never decoration.
5. Empty states are written as invitations, not apologies.

## Motion (design-engineering rules)

Everything that moves follows five constraints, lifted from the
emil-design-eng playbook and encoded as tokens in `globals.css`:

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
