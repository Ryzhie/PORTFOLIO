# Seam B — layout-shift audit (PROT-125)

Branch `swarm/emil-cls`, base `d2cf15c` (= origin/main at 23 Dec ~10:00 UTC, verified live).
Server: `npm run build && npm start -p 3319` (3312 was occupied by PROT-122's live server; see
deviations). Judge: production build, no dev, no vercel.

## Method (per `fix-layout-shift`, run as written)

Harness: Playwright chromium, fresh context per route × width, `recordVideo` on, CDP
`Network.setCacheDisabled` + `Network.emulateNetworkConditions` (DevTools Slow 4G ×0.9:
506.25 ms latency, 188 743 B/s down, 86 400 B/s up), `Emulation.setCPUThrottlingRate` 4 on
mobile, PerformanceObserver installed with `addInitScript` before any page script, then
`load` → `networkidle` → 3 s. Flow pass marks the phase and drives: header menu open/close,
dock menu + toggle + Escape, home accordion (TurningOver), FoldSend click, gallery search
type + soft nav + card hovers, writing-page sources toggle, journey/socials/about hovers,
gate wrong-code submit, explorations desk dialog (dynamic import + Escape).

**Instrument validation.** The skill's observer as first written throws on SVG source nodes
(`classList` is an `SVGAnimatedString` there), which silently drops every shift touching an
SVG — most of the site. A positive-control page (known 120 px banner insertion) recorded
`shifts: []` with the original and `value 0.0316` with the fix (`getAttribute("class")` +
per-entry try/catch). All numbers below come from the fixed observer only. Early runs with
the broken observer were discarded, never reported.

## Results — cold throttled load + click-through, before pass (label `before`)

| route | width | shifts | no-input | flow | CLS (no-input) | interactive moved |
|---|---|---|---|---|---|---|
| / | 390 | 39 | 32 | 38 | 0.0037 | 0 |
| / | 1440 | 32 | 30 | 3 | 0.0002 | 0 |
| /projects | 390 | 0 | 0 | 0 | 0 | 0 |
| /projects | 1440 | 2 | 2 | 0 | 0.0061 | 0 |
| /projects/krypt-on | 390 | 0 | 0 | 0 | 0 | 0 |
| /projects/krypt-on | 1440 | 1 | 1 | 0 | 0.0003 | 0 |
| /explorations | 390 | 0 | 0 | 0 | 0 | 0 |
| /explorations | 1440 | 0 | 0 | 0 | 0 | 0 |
| /gallery | 390 | 1 | 0 | 1 | 0 | 0 |
| /gallery | 1440 | 3 | 1 | 2 | 0.0027 | 0 |
| /gallery/writing/what-the-timer-measures | 390 | 4 | 0 | 4 | 0 | 0 |
| /gallery/writing/what-the-timer-measures | 1440 | 5 | 1 | 4 | 0.0089 | 0 |
| /journey | 390 | 0 | 0 | 0 | 0 | 0 |
| /journey | 1440 | 3 | 3 | 0 | 0.0133 | 0 |
| /socials | 390 | 0 | 0 | 0 | 0 | 0 |
| /socials | 1440 | 1 | 1 | 0 | 0.0000 | 0 |
| /about | 390 | 0 | 0 | 0 | 0 | 0 |
| /about | 1440 | 1 | 1 | 0 | 0.0027 | 0 |
| /gate | 390 | 1 | 0 | 1 | 0 | 0 |
| /gate | 1440 | 2 | 2 | 0 | 0.0088 | 0 |

(after-pass numbers live in `after-summary.json`; raw per-shift JSON + videos sit next to
this file in the Captain's artifacts render store.)

## After pass (same harness, unchanged, same build) — stability proof

Worst route identical (`/journey` desktop CLS 0.0133, same three font-swap entries), all
families reproduce family-for-family; count variance is per-glyph timing (±1–2 entries on
the scramble family only). Side-by-side proof videos for the two filed families:
`compare/home-mobile-before-left-after-right.mp4` and
`compare/journey-desktop-before-left-after-right.mp4` in the artifacts render store —
before on the left, after on the right, same build (no in-seam fix existed to change it).

## What the shifts are

**Family 1 — web-font swap reflow (desktop only, t≈1.5–2.6 s, no input).** One entry per
route where display-size text re-wraps when the real faces arrive over the metric-matched
Arial fallbacks: heading boxes move 3–20 px down and neighbouring lines re-flow (worst:
/journey 0.0131 — the two-column info rail re-wraps to a wider measure, 496→558 px; /gate
0.0080; /gallery/writing 0.0089). The site already carries `size-adjust`/`ascent-override`
fallbacks, so what remains is per-glyph width difference at display sizes, not a missing
fallback. **The only real fix is subsetting/tuning those metrics — seam D's red line.
Filed, not touched.**

**Family 2 — DecryptedText scramble micro-jitter (home only, no input, values ≤ 0.0004).**
The scramble line swaps random glyphs per frame; 1 px width changes on proportional glyphs
register as hundreds of sub-0.0004 entries. Nothing below it moves; CLS share 0.0037.
An in-seam fix would be `font-variant-numeric`-style tricks that do not exist for letters —
a fixed-width scramble font is a font-metrics change, same red line as Family 1.

**Family 3 — user-asked movement (all afterInput=true, all flow phase).** Accordion
open/close on the home (values up to 0.54 when a panel re-flows the rail — the user asked),
writing-page sources toggle, gallery search soft nav, gate checking→error state (reserved
`min-height: 1.5em` holds the line: "That is not the code." appears without moving the
footer), FoldSend fold animation (off-limits file, and the label swap happens inside its own
fixed-height box: the change is the button's own width, choreographed, not a neighbour's
shift). Skill rule 3: these are the interface responding, not shifts.

**Checked and clean (no entry, verified):** scroll-lock (the one `overflow: hidden` lock, the
desk dialog, compensates `paddingRight` by the gutter — no scrollbar shift), hover/focus
states (no border/weight growth anywhere; `hover:border-*` only on elements with a base
border), toasts fixed-position, images/video with reserved boxes (portrait, socials card,
spines all carry explicit boxes), theme boot script runs before paint, no
`useMediaQuery`-shaped layout, ReadingProgress is a fixed 2 px compositor line.

## Authorised, not mine

The home FoldGradient field's ~12 tiny layout entries remain the art's authorised price
(earlier adjudication); this audit's numbers sit entirely inside the families above and do
not touch the shader. The FoldSend fold animation lives in `src/components/home/FoldSend.tsx`
/`.css` (PROT-122 territory): recorded its zero-neighbour behaviour, changed nothing.

## Fixes applied in this seam

None. Every no-input shift's only honest fix sits in font metrics (Family 1, 2) —
seam D's red line, per brief §4: measured, filed, hands off. Zero symptom fixes applied,
nothing hidden/faded/delayed.

## Battery (all against the production build on 3319)

- `npm run build` — pass (includes `check:tokens`)
- `npx tsc --noEmit` — pass
- `npm run check:contrast` — pass (all 7 page hues, both themes)
- `BASE=http://127.0.0.1:3319 npm run check:mobile` — 100 cells, 0 failures
- `BASE=http://127.0.0.1:3319 npm run check:cursor` — 45/45 controls, 10 routes × 2 widths, 0 failures
- `npm run check:meta` — 11 routes, 0 failures

## Deviations

1. **Port:** brief said 3312; that port is held by PROT-122's live `next-server` (pid 940303,
   worktree jam_01MAH4XK8P3P15R45FY8RTQ5C5, branch swarm/fold-tune-prot122, started 09:58).
   This seam ran on **3319**. Two briefs currently claim 3312 — worth a port map fix.
2. **Videos:** kept in the artifacts render store (`~/.capy/artifacts/captain-hook/renders/PROT-125/videos/`),
   not committed into the repo (tens of MB per pass). Contact-sheet PNGs of every route
   travelled are committed under `renders/PROT-125/` and referenced below.
3. Harness gained two purely mechanical helpers during passes (instant pre-scroll +
   coordinate-click fallback, crash isolation) to survive a loaded machine and
   `scroll-behavior: smooth`; observer semantics, throttling, settle logic and route set are
   identical between `before` and `after`.
