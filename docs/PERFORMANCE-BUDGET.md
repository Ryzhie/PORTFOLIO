# PERFORMANCE-BUDGET — the measured present and the budgets to enforce

Branch `swarm/architecture-docs` @ `origin/swarm/integration` `0d20c13a`. All current numbers are
consumed, not re-run: the audit report (§1.10 chunk gzip, §1.12 Lighthouse, §1.13 JS/page
weight), the principles report (CLS, idle rAF, Doherty/Fitts tables), PROT-72 (audio weight).

## Current measured state

**Chunks (gzip, audit §1.10):** react-dom 70.5 KB · Next router 49.2 · polyfill/runtime 38.5 ·
three.js core 84.0 + 27.9 (only `/explorations` request logs contain them — verified, no leak) ·
ogl 44.2 (shared by the dither field and the cloud field, loads on `/`, `/about`, `/explorations`
by design) · shared component chunks 19.0/14.2/13.6. The bundle analyzer cannot run on this
repo's Turbopack build; on-disk gzip is the method (audit §1.10, PROT-97 lesson).

**Initial JS and page weight per route (audit §1.13):**

| Route | Initial JS | Page weight | | Route | Initial JS | Page weight |
|---|---|---|---|---|---|---|
| `/` | 243 KB | 521 KB | | `/hobbies` | 243 KB | 538 KB |
| `/about` | 243 KB | 465 KB | | `/projects` | 174 KB | 297 KB |
| `/explorations` | 414 KB | 575 KB | | `/projects/strata` | 183 KB | 307 KB |
| `/writing` | 246 KB | 379 KB | | `/profile` | 187 KB | 810 KB |
| `/writing/what-the-timer-measures` | 175 KB | 305 KB | | `/links` | 167 KB | 296 KB |
| `/library` | 243 KB | 386 KB | | | | |

The floor is the framework itself: react-dom + router + polyfills ≈ 158 KB before any page code
(audit §1.13). `/profile`'s 810 KB is certificate thumbnails; `/explorations`' 414 KB is the
deliberate three.js desk.

**Lighthouse, mobile throttled (audit §1.12):** `/` 87 / LCP 2.6 s / TBT 400 ms / CLS 0.004 ·
`/about` 74 / 2.8 s / 970 ms / 0 · `/writing` 78 / 1.1 s / 1,030 ms / 0 · `/links` 91 / 1.1 s /
390 ms / 0 · A11y 94–95 everywhere (the deduction is the documented `maximum-scale=1` WCAG 1.4.4
exception; `/links` SEO 69 is the intentional noindex). CLS per route, both themes: ≤ 0.0023
(principles T3 — first paint is already clean).

**Idle budget (principles):** 0 rAF and 0 console errors on `/about`, `/writing`, `/library`,
`/projects`, `/profile`, `/links`. Authorised canvas exceptions while in view, stopped when out:
`/` dither field (32 dark / 19 paper rAF per 3 s), `/hobbies` halftone/cube canvas (179 per 3 s).
Scroll-weight arrivals are scroll-linked (`animation-timeline: scroll()`), not time-driven — no
frames at rest, flagged in principles as the standing caveat for the "0 running animations" rule.

**Audio:** +52,410 bytes of cues, fetched only after the visitor's first deliberate interaction
(PROT-72). The radio engine adds no rAF and builds its context only from a gesture.

**Doherty (input→first visible change, principles T1):** all controls 8–302 ms after the
`startViewTransition` fix; the one measured fail (theme switch on `/`, 484 ms) is fixed.

## Budgets to enforce

| Budget | Value | Rationale |
|---|---|---|
| Initial JS, text routes (`/links`, `/projects`, records, article) | ≤ 180 KB gz | framework floor 158 + page ≤ 22; `/links` (167) and the article (175) already comply |
| Initial JS, app routes (`/`, `/about`, `/writing`, `/library`, `/hobbies`) | ≤ 250 KB gz | today 243–246; the budget tolerates zero growth until something pays for itself |
| Initial JS, `/explorations` | ≤ 430 KB gz | the desk is the site's one heavy route by design; today 414 |
| Page weight, text routes | ≤ 400 KB | today 296–307 |
| Page weight, `/profile` | ≤ 700 KB | today 810 — the certificate thumbs (720 px) are the lever |
| Page weight, image-led routes (`/`, `/hobbies`, `/explorations`) | ≤ 600 KB | today 521–575 |
| Frame-time on mobile | p95 ≤ 16.7 ms while a canvas is in view; 0 rAF when idle and scrolled out | PROT-98's numbers land here when the measurement report does |
| Animated backdrops | **one per route** | `/` currently runs `MeshField` *and* the hero dither field; the desk route runs the three.js scene plus the rice wallpaper. The budget: one composited animated backdrop; secondary canvases pause while the primary is in view |
| Lighthouse CI (already wired, `lighthouserc.json`) | a11y ≥ 0.9 · LCP ≤ 2.5 s · CLS ≤ 0.1 · script ≤ 512 KB · image ≤ 1.6 MB · total ≤ 2.6 MB | warn-level today; promote initial-JS to fail when the route budgets land |
| Regression rule | any budget breach on a pushed branch fails the gate; variance inside a budget is a warn, not a discussion | the CI job exists (`gates.yml`); this row is its teeth |

## Bundle hygiene (counts against the same budgets)

Nine components have no importers: `ElasticSlider`, `GlideSelect`, `HomeWritingTabs`,
`ScrollRuler`, `ThermalSlip`, `FolderFloat`, `AccordionGallery`, `CubeTimer`, `SpotlightCard`
(rg import sweep; `AccordionGallery` is the sole `gsap` importer, so core `gsap` becomes
removable with it). `ExperienceSettingsProvider`'s `clickSparks`/`spotlightCards` flags are set
but read by nothing that ships (`ClickSpark` reads `prefs.calm` directly; `SpotlightCard` is
itself unused). `/`'s `Link` import is unused (`page.tsx:2`). Removal is code hygiene inside
RYZHE-PERF-001, not a content decision — nothing visual changes because nothing renders.

## The rig that measures this — `npm run check:perf`

`scripts/perf-brutal.mjs` (PROT-150) is the instrument behind the numbers above. It measures a
built head or production and prints a pass/fail table: long tasks over 50 ms on load with
`long-animation-frame` attribution naming the blocking script, INP and hover latency from Event
Timing, idle rAF frames, idle time-based CSS animations, scroll frame pacing from one CDP gesture,
CLS, TTI, and the ambient canvas's own cadence.

```
npm run check:perf                            # starts npm start on a free port
BASE=https://ryzhe.me npm run check:perf       # production
BASE=http://127.0.0.1:3311 npm run check:perf  # a server you already have up
```

It refuses to call a red on a loaded box: every run records a blank-page control and a CPU
calibration (a fixed 20M-iteration loop × 20 — best is the machine's real speed, median is what a
measurement got, the ratio is the contention factor), and a row measured above `PERF_MAX_LOAD` is
`CONTENDED`, not `FAIL`. A pass is always trustworthy; contention only makes a number worse.

### Two rules the rig learned the hard way

**A gate that reads a page at one scroll position is measuring the scroll position.** The
no-JS/reduced-motion content audit walked to the bottom, scrolled back to the top, and read computed
styles there. A scroll-driven reveal (`animation-timeline: view()`, `animation-range: entry 0% entry
100%`) leaves an element below the fold at `opacity: 0` by design, so the audit reported twelve
healthy elements on `swarm/homepage-wave` as hidden. It was measuring where the walk ended. The
audit now records visibility per element **while it is in view**, and an element is stranded only if
it was in view at some step and never visible. This is the same class of error as a contrast gate
passing an unreadable page: the gate was green because it was looking at the wrong thing.

**A scroll-driven animation is `playState: running` forever while advancing nothing.** Counting it
in the idle gate fails every page that uses one and says nothing about lag. The assertion is
**0 animations on a time-based timeline at rest**; scroll-driven ones are counted and printed in
their own row, so they are reported rather than hidden.
