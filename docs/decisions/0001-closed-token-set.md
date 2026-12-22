# 0001 — The token set is closed

## Problem

The first build of this site had 16 type sizes, three radii, five accent colours, ten white alphas and an ad-hoc set of near-blacks. Every route was built by a different pass over the same design, so each one added the value it needed at that moment: `text-[13px]` for a label here, `gap-6` for a row there, `rounded-full` for a dot, `bg-canvas/85` for a header.

Measured against the rules below at the end of that phase: **513 off-scale values across 30 files.**

None of those values is wrong in isolation. The problem is what a page of independently reasonable values looks like: every element plausible, no two of them related. A reader cannot say why, but they read it as machine-made — which, for a site whose whole argument is that a person made it, is the one thing it cannot afford.

Documenting a scale had already been tried. `DESIGN.md` listed the sizes and the palette while the code drifted away from them, because a documented scale with no check survives exactly as long as everyone remembers it.

## Decision

The set is closed and enforced.

- Every value lives in `src/app/globals.css`: 5 type sizes with their line heights, 2 display clamps, 6 spacing steps, 1 radius (10px, drawn as a squircle), 4 measures, 2 faces, and 12 colour slots defined once per theme.
- Tailwind's `--text-*`, `--radius-*` and `--container-*` namespaces are cleared first (`--text-*: initial`), so the library defaults are not reachable at all. Only the tokens exist.
- `scripts/check-tokens.mjs` runs as the **first step of `npm run build`** and fails on any value outside the set, naming the file, line and token. It has no dependencies, so there is no reason not to run it.
- The only file allowed to hold a literal colour or a `font-size` declaration is the token file itself.

## Consequences

**Good.** The scale cannot drift. A change of palette or rhythm is one edit, in one file, and every route follows. Components become portable between themes for free, because both themes define the same twelve slots. New contributors (human or otherwise) get a machine-checked answer to "is this allowed?" instead of a design opinion. And the site stopped looking machine-made: constraints did more for that than any amount of visual polish.

**Bad.** Designing inside the set is slower, and the check has no escape hatch. A one-off 13px label now means either finding a 12px or 14px treatment that works or changing the system for everyone. That friction is the feature, but it is real friction.

**Bad.** A checker can only see what it parses. It reads `className` tokens and literal colours, so co-located CSS can still declare `padding: 13px`, and a numeric prop like `size={13}` passes untouched. The rules that matter most — chrome, intent, whether a mark encodes anything — are not regex-shaped and stay in review. The blind spots are listed in [the design system](../design-system.md#what-the-checker-cannot-see) rather than left implicit.

**Also.** The set has been changed since it closed: the paper accent moved to `#4A3D8F`, paper muted to `#5F5E56` and dark hover to `#1E1E27`, all for contrast. Closing a set is not freezing it; it is making every change to it visible in one diff.

**Also — the radius became a squircle (22 Dec).** The one radius moved from 2px to 10px and is drawn with the native `corner-shape: squircle`, so every card, button, plate, input, dialog and frame gets a superellipse corner instead of a near-square one. 2px read as pointy; 6px was still too close to a hairline box; 10px is the first step that reads as a soft continuous corner on both a 1180px page and a 360px phone without turning a 32px control into a pill; 12px started to round small controls. The rule that produced the 2px value still holds: a hairline box is not a pill. The mechanism is the native property rather than an SVG mask because it keeps borders, focus rings and shadows intact and needs no per-component machinery; where `corner-shape` is unsupported the same 10px radius degrades to a circular arc, which is still softer than the old 2px box. The token stays one (`--radius-card`), and `check:tokens` now also rejects a literal `border-radius` in CSS outside the token file, with the cursor dot (`50%`) and slider thumb (`1px`) as the only named exceptions.

**Also — the control face is metal (22 Dec).** Rishi sent eight hardware references and said the site needed elements that make it look revamped, without everything becoming hardware. The closed set had one surface language — flat paper, hairline rules, no shadow — which is right for the reading routes and had left every control on the site looking like a box drawn on the page. The set gains one material rather than one colour: `.hw-panel`, `.hw-well`, `.hw-key`, `.hw-grille`, `.hw-led`, `.hw-dial` and `.hw-slot`, all in `globals.css`, all built from the existing neutral slots. `surface-elevated` becomes the aluminium face, `canvas` (dark) and `hover` (paper) become the inside of a cavity, and the only new values are a specular white and a shadow black at fixed low alphas, because light and shade are not palette entries. `check:tokens` is unchanged: no call site can write an arbitrary shadow, and the `shadow-*` utilities stay banned. The constraint that keeps it a material rather than a theme is intent — metal is only for something operated by hand, or a plate that holds such controls; type, the portrait, the essay, `/links` and record paper stay paper. This is the same move as the radius: one substitution in the token file, enforced everywhere, recorded here.
