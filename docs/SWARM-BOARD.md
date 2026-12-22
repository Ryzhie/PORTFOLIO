# SWARM-BOARD — the RYZHE ticket board

Branch `swarm/architecture-docs` @ `origin/swarm/integration` `0d20c13a`. Rishi's format. The
integrator (PROT-28) merges; threads push `swarm/<slug>` branches and never open PRs
(`pr_create` refuses on this repo — NOTES). Statuses: READY · CLAIMED · IMPLEMENTING ·
VERIFYING · PASSED · BLOCKED. Evidence-first: a ticket does not move to PASSED without its
evidence line.

```yaml
- id: RYZHE-REPO-001
  title: main fast-forward (done) + one route manifest (remaining)
  owner: integrator
  files:
    - src/content/site.ts
    - src/app/sitemap.ts
    - src/app/robots.ts
    - scripts/check-mobile.mjs
    - scripts/check-cursor.mjs
    - scripts/og/routes.mjs
    - scripts/audit-*.mjs
  depends_on: []
  non_goals: [no deploy from this ticket, no history rewrite, no force pushes]
  acceptance:
    - main equals the deployed head, as a standing rule: the integrator fast-forwards main to
      the deployed swarm/integration head and main never drifts again
    - one route manifest in src/content/site.ts feeds navLinks, allPages, routeMeta, pageKeys,
      shareImages, sitemap, robots, the OG generator and both gate route lists
    - removing or adding a route updates every list from the manifest or fails the build
    - rg "/projects/strata" over src and scripts returns zero after CONTENT-001
  evidence_required:
    - ls-remote proof: refs/heads/main == refs/heads/swarm/integration == 0d20c13a1da09abfb4fc6137590ae4499051900d
      (verified 22 Dec ~17:13 UTC by the architecture thread; the audit's stale-main P0 is closed)
    - a route-add walkthrough on a scratch branch showing every list update from one array
    - the two gate scripts reading the manifest instead of a string literal
  status: VERIFYING   # fast-forward half PASSED (verified); manifest half READY

- id: RYZHE-CONTENT-001
  title: Strata out; KRYPT//ON in
  owner: content
  files:
    - src/content/projects.ts
    - src/content/about.ts
    - src/content/site.ts
    - scripts/og/routes.mjs
    - scripts/check-mobile.mjs
    - scripts/check-cursor.mjs
    - public/og/project-strata.png
  depends_on: []
  non_goals: [no invented KRYPT//ON facts, no new visual effects, do not touch main]
  acceptance:
    - phase 1 (unblocked): every Strata trace removed — record, about mention, shareImages,
      OG card file, generator route, both gate route lists, sitemap loc
    - the /projects register renders this-archive alone and reads as deliberate at one entry
    - phase 2 (UNBLOCKED 22 Dec 17:12, PROT-101 `swarm/krypton`): KRYPT//ON written only from
      Rishi's facts; nothing invented, the true level stated, evidence attached in the record's
      own format. The facts on hand are: OCR A-Level Computer Science NEA, ongoing,
      process rather than prototype, project 01 in the register, disclosure pending. Still owed
      and therefore unwritten: domain, framework, features, dates
    - phase 1 and the gate-script half of REPO-001 land in the SAME batch, or the gates
      false-alarm on a route list that no longer exists
  evidence_required:
    - rg strata → 0 hits in src and scripts; build green; sitemap 10 locs; gates pass on the
      shortened route list
    - phase 2: the source document or message the facts came from, cited in the record
  status: BLOCKED   # phase 1 READY to start; phase 2 awaiting facts from Rishi

- id: RYZHE-CONTENT-002
  title: dedup implementation — one home per object, cross-links for the rest
  owner: content
  files:
    - src/content/hobbies.ts
    - src/app/(site)/hobbies/page.tsx
    - src/app/(site)/library/page.tsx
    - src/components/explorations/*
    - src/app/(site)/profile/_components/ToolGlass.tsx
    - docs/KEEP-REMOVE-TABLE.md (reconcile with PROT-99)
  depends_on: [Rishi's approval of docs/KEEP-REMOVE-TABLE.md, PROT-99 inventory reconciliation]
  non_goals: [no new sections or page chrome, no KRYPT//ON, no second certificate component]
  acceptance:
    - every row of the approved table resolved: canonical home keeps the object with its
      evidence; every other occurrence is a cross-link that resolves (anchors verified)
    - the dead radio export leaves content/hobbies.ts; the /hobbies reading shelf yields to
      /library; the music hint becomes a control that opens the dock panel
    - check:tokens, tsc, check:contrast, check:mobile, check:cursor all green
  evidence_required:
    - the diff mapped row-by-row to the approved table
    - rendered proof of each new cross-link at 390 and 1440, both themes
    - anchor-resolution check for every in-site hash link
  status: BLOCKED   # awaiting table approval

- id: RYZHE-MOB-001
  title: safe-area insets completed + svh/dvh policy + gate
  owner: mobile
  files:
    - src/components/shell/shell.css
    - src/app/globals.css
    - src/components/interaction/RadioDock.css
    - src/components/interaction/AudioDebug.css
    - src/components/writing/ArticleSidebar.css
    - scripts/check-mobile.mjs
  depends_on: []
  non_goals: [no layout redesign, no change to the documented maximum-scale=1 exception]
  acceptance:
    - every position:fixed interactive control carries its env() insets (the audit's finding
      closed by sweep, not by spot fix); the residual surfaces (article-nav, toasts) included
    - viewport-height layout surfaces use svh/dvh consistently (already true for home hero,
      MeshField, desk sticky, shelf overlays — codify and sweep the rest)
    - check:mobile extended to 375×667, 414×896, 393×852, 768×1024, 820×1180, 1180×820
    - a gate assertion: fixed controls without env() insets fail the build
  evidence_required:
    - the per-control inset table (docs/DEVICE-TEST-MATRIX.md is the format)
    - gate outputs at every new width × theme
    - the physical-device rows left open and tracked in DEVICE-TEST-MATRIX
  status: READY

- id: RYZHE-MOB-002
  title: mobile dither registration
  owner: mobile
  files:
    - src/components/bits/DitherVeil.jsx
    - src/components/bits/DitherVeil.css
    - src/app/globals.css
  depends_on: [PROT-98 measurement report]
  non_goals: [no new filters or art, no desktop regressions (hero-mobile's pixel proof stands)]
  acceptance:
    - canvas field and resolved drawing register to the same rect at 320–430 within the
      threshold PROT-98's numbers set
    - the no-JS/reduced-motion still frames identically (--portrait-focus-* stays the one
      source of truth)
    - zero horizontal overflow at every width, both themes
  evidence_required:
    - PROT-98's misregistration numbers (before/after)
    - side-by-side renders per width and theme; desktop pixel-diff proof unchanged
  status: IMPLEMENTING   # in flight on swarm/hero-mobile

- id: RYZHE-A11Y-001
  title: keyboard alternatives for drag, focus audit, reduced-motion authority, announcements
  owner: a11y
  files:
    - src/components/bits/DitherPortrait.tsx
    - src/components/hobbies/CubeDrawing.tsx
    - src/components/explorations/desk/boxes/*
    - src/components/interaction/prefs.ts
    - src/components/interaction/MotionToggle.tsx
    - src/components/interaction/InteractionProvider.tsx
  depends_on: []   # coordinates with RYZHE-SOUND-001 on the calm split (same files)
  non_goals: [no new visual effects, no removing the reticle or reveals, no ARIA for its own sake]
  acceptance:
    - every drag surface states its keyboard path: portrait (with A11Y-002), cube drag
      (quarter-turn button exists — document it as the path), desk boxes (keys already real:
      hand 1-4/S/T/H), dial and knob (already sliders)
    - focus order audited on the drawer, dock panel and toasts; no traps; Escape returns focus
    - reduced-motion stops ALL JS-driven motion (audit each rAF/canvas caller: VariableProximity,
      DecryptedText, HalftoneScan, ReflectiveCard, ScrollStack, desk engines) and any haptics
    - no per-character or per-word announcement oddities in VoiceOver/TalkBack
      (DecryptedText/WordStagger verified on hardware)
  evidence_required:
    - INTERACTION-MATRIX rows updated per control with the keyboard path named
    - a screen-reader pass on hardware (VoiceOver + TalkBack) with notes
    - gates green; tsc clean
  status: READY

- id: RYZHE-A11Y-002
  title: the portrait's pointer instruction gets touch and keyboard equivalents
  owner: a11y
  files:
    - src/content/home.ts
    - src/app/(site)/page.tsx
    - src/components/bits/DitherPortrait.tsx
  depends_on: []
  non_goals: [no new visual effect, the server-rendered still stays the fallback, do not weaken
    the hero]
  acceptance:
    - the reveal is reachable without a pointer: keyboard and touch paths defined and shipped
      (e.g. focus/activation resolves the plate, or a control steps the reveal)
    - the instruction copy ("Point at the portrait.", home.ts:18) matches what a touch or
      keyboard visitor can actually do — one sentence, still in the site's voice
    - reduced-motion keeps the information (the full still) — never a disabled component
  evidence_required:
    - keyboard-only and touch walkthrough captures at 390 and 1440
    - the updated home.ts line and the matrix rows
  status: READY

- id: RYZHE-SOUND-001
  title: cue taxonomy, hover sounds removed, global mute authority
  owner: sound
  files:
    - src/components/interaction/sound.ts
    - src/components/interaction/cues.ts
    - src/components/interaction/prefs.ts
    - src/components/interaction/MotionToggle.tsx
    - src/components/interaction/InteractionProvider.tsx
  depends_on: []   # coordinates with RYZHE-A11Y-001 on the calm split
  non_goals: [no new sounds, no volume controls (fixed gain stands), no music engine changes
    beyond mute authority]
  acceptance:
    - CueName reduced to three categories (docs/SOUND-SPEC.md §1): navigate / confirm / error;
      hover and select deleted from the engine, the handler and the debug panel
    - no hover or passive-scroll sound path exists or can be re-added silently (engine header
      states the rule)
    - prefs.sound silences cues AND music AND any future ambient; music pause stays a separate
      dock control; the mute wins over both; prefs.sound and prefs.music remain distinct
    - the calm split lands per SOUND-SPEC §5 (motion switch no longer mutes) or the switch is
      renamed honestly — Rishi's pick recorded
    - ?audio=debug updated to the reduced cue set
  evidence_required:
    - rg "hover" over the interaction layer → 0 hits
    - the muted-visitor scripted pass (zero context starts, zero cues, radio silent)
    - bus measurement on a real phone (the physical row in DEVICE-TEST-MATRIX)
  status: READY

- id: RYZHE-UI-001
  title: one floating control cluster; one settings surface
  owner: ui
  files:
    - src/app/layout.tsx
    - src/components/interaction/FocusRadio.tsx
    - src/components/interaction/AudioPanel.tsx
    - src/components/ExperienceSettingsProvider.tsx
    - src/components/SiteFooter.tsx
    - src/components/SiteHeader.tsx
    - src/app/links/page.tsx (decision only)
  depends_on: [Rishi's approval of the reduction, RYZHE-SOUND-001 (the mute authority it hosts)]
  non_goals: [no new visual effects, no second cluster, the footer keeps its index and links,
    the /about ContactDock stays page content, AudioDebug stays debug-only]
  acceptance:
    - exactly one persistent floating control cluster site-wide: the dock bar (transport +
      expand); its panel becomes the single settings surface (theme, motion, sound, shortcuts,
      music level)
    - the footer's three toggles and the rail's theme switch retire into that surface (or
      Rishi's counter-proposal is recorded)
    - the whole surface is keyboard operable; focus management matches the drawer's standard
    - the /links decision (dock on the card or not) made and recorded
  evidence_required:
    - before/after renders at 390 and 1440, both themes
    - a keyboard walkthrough of the settings surface
    - INTERACTION-MATRIX updated (the global chrome table shrinks)
  status: BLOCKED   # PROPOSED — awaiting Rishi's approval of the reduction

- id: RYZHE-PERF-001
  title: backdrop budget, frame-time evidence, bundle hygiene
  owner: perf
  files:
    - src/components/shell/MeshField.tsx
    - src/components/bits/DitherVeil.jsx
    - src/components/explorations/desk/*
    - lighthouserc.json
    - scripts/check-mobile.mjs
    - the nine unused components listed in docs/PERFORMANCE-BUDGET.md
  depends_on: [PROT-98 frame-time baseline]
  non_goals: [no new effects, no removing an authorised canvas (cube/dither/desk stay), no
    leaving the App Router to chase the JS floor]
  acceptance:
    - the budgets in docs/PERFORMANCE-BUDGET.md enforced in CI (fail on regression, warn on
      variance)
    - one animated backdrop per route; home's MeshField+hero-field overlap resolved
    - p95 frame-time ≤ 16.7 ms in-view on the test devices; 0 rAF idle and scrolled-out
    - dead components and core gsap removed; initial-JS unchanged or lower
  evidence_required:
    - PROT-98 numbers + a frame-time log per device class
    - CI budget output before/after
    - the rg proof of zero importers for everything removed
  status: READY

- id: RYZHE-COPY-001
  title: Card vs Links — standardise the label
  owner: content
  files:
    - src/content/site.ts
  depends_on: []
  non_goals: [no rewrite of the card page's copy, no metadata churn]
  acceptance:
    - one label everywhere: the recommendation is **Links** (site.ts:36 "Card" → "Links") — it
      matches the footer (site.ts:48), the page title, the route metadata and the OG card with
      a one-line change and zero metadata churn; "card" survives only as the page's own prose
      (NFC card, vCard context) where it describes the object, not the nav
    - if Rishi picks "Card" instead: routeMeta title, OG filename semantics and footer change
      together — recorded as the alternative
  evidence_required:
    - rendered header, footer and <title> after the change
    - the routeMeta/OG diff (none needed for the recommendation)
  status: READY
```

## Reading order for a new thread

1. `docs/ROUTE-MAP.md` — what exists and where the lists live.
2. `docs/KEEP-REMOVE-TABLE.md` — what gets deduplicated (BLOCKED on Rishi's approval).
3. `docs/SOUND-SPEC.md` + `docs/INTERACTION-MATRIX.md` — the behaviour contracts.
4. Your ticket above; then `docs/DEVICE-TEST-MATRIX.md` and `docs/PERFORMANCE-BUDGET.md` for
   the evidence you must produce.
