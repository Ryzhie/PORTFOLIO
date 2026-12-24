# DEVICE-TEST-MATRIX — what must be checked on each device class, and what only a physical device can close

Branch `swarm/architecture-docs` @ `origin/swarm/integration` `0d20c13a`. Rishi's eleven device
classes grouped into six test classes. Existing automated coverage: `check:mobile` runs 320, 360,
375, 390, 414, 430 and 640×360 × 2 themes × 10 routes = 140 cells (overflow to the pixel, input font
<16 px on coarse pointers, control < 24×24 including `.tap` slop, html background,
`viewport-fit=cover`), plus 17 menu-key cells (seven widths × two themes, and the 1199/1200/1280
seam): the key's 44×44 painted hit area at nine points, its name / `aria-expanded` /
`aria-controls`, the `env()` insets in the rule that places it, no bar across the top, and no key
at 1200 and above; `check:cursor` runs 1440 + 360 × 10 routes (101 + 29 controls, native pointer policy: 0 reticles, 0 hidden roots); `check:contrast` covers all nine
page hues in both themes; Lighthouse CI runs 4 routes. **The matrix below extends the gate to
Rishi's classes; the widths not in today's gate are marked.**

| Class | Widths (Rishi's) | What must be checked in each |
|---|---|---|
| **A — smallest phones** | 320×640, 375×667 | Horizontal overflow to the pixel (WCAG 1.4.10) — `check:mobile` covers both. Dock bar + expanded panel fit above the home indicator with `env(safe-area-inset-bottom)` (bar min-height 60, `RadioDock.css:22-36`). Hero: plate `aspect 1258/1000` + `right:-3%` bust framing, wordmark clear of shoulders (`hero-mobile.md`). Drawer open/close over the rail. Two themes, both AA (`check:contrast`). Writing search usable at 320 with the 16px input floor. |
| **B — standard/tall phones** | 414×896, 393×852, 430×932 | Everything in A, plus: safe-area top/bottom on the notch and Dynamic Island geometries (393×852 and 430×932 are the iPhone 14/15/16 Pro classes); `interactiveWidget: resizes-content` behaviour when the keyboard opens over the writing search; thumb-zone audit — dock play and dial at 44+ inside the bottom third (principles T2); portrait brush coarse radius 48 (7 % of the plate). |
| **C — tablets portrait** | 768×1024, 820×1180 | The rail is still the mobile drawer below 1200 — drawer behaviour at tablet widths; the hero plate's mobile framing still applies (`max-width: 759px` rule) — verify the break reads deliberately at 768; desk canvas drag ergonomics; certificate shelf `92dvh` overlay behaviour (`shelf.css:60-80`). |
| **D — tablets landscape** | 1180×820 | The 1200px rail breakpoint sits just above — verify the transition drawer→spine does not flash or shift (`shell.css:365-420`, and the key's own `display: none` at 1200); article sidebar (`top: 50%` fixed TOC) clearance; desk stage at `100svh` sticky. |
| **E — laptops** | 1280×800, 1440×900 | Spine rail fixed left with `env(safe-area-inset-left)` padding; GradualBlur autoHide over footer links; `check:cursor` 101-control sweep at 1440; Lighthouse desktop pass for the four scored routes; article sidebar appears (≥4 headings, ≥6 min). |
| **F — desktop** | 1920×1080 | `max-w-page`/`max-w-rail` centring; dock bar `max-width: 728px` reads as an object, not a stretched strip; three.js desk confined to `/explorations` (request-log check, audit §1.10); idle = 0 rAF and 0 running CSS animations on the six quiet routes (principles rAF table). |

Checks every class shares: both themes (dark/paper), reduced-motion pass (field absent, page turn
off, reveals fail open), JS-off content pass (25/25 sweep exists — audit wave 3), no console
errors, `check:tokens`/`check:contrast`/`tsc` green.

## Checks that REQUIRE physical devices — emulation cannot close them

1. **Safe-area on real notch and Dynamic Island devices.** `env(safe-area-inset-*)` values are
   0 in most emulated contexts; the major fixed controls already carry the insets
   (`menu-key` top/right, `RadioDock` bottom/left/right, rail bottom, AudioDebug, shell drawer,
   globals footer — file:line evidence in INTERACTION-MATRIX), but the claim "no control sits
   under the cutout" can only be closed on hardware in every orientation, including the
   landscape notch sides and the residual surfaces (`article-nav`, toast position).
2. **Speaker levels.** The bus is −19.8 dBFS by measurement at the context, but what a phone
   speaker delivers at 35 % music and a full press strike is a physical question; PROT-72's
   `sequence-3s-at-bus-gain.wav` plus the `?audio=debug` bus read on a real phone is the
   protocol (NOTES' one-phone test: `suspended` = blocked; `bus ≈ −18 dBFS` and silent = the
   phone is silencing it).
3. **iOS audio unlock and the Ring/Silent switch** — the ambient-session claim
   (`audioSession.type = "playback"`) only proves itself on hardware, including the
   interruption path (app switch, call, lock screen → `visibilitychange` resume,
   `sound.ts:126-134`).
4. **Haptics** — none exist today (SOUND-SPEC); if any are ever added, this row is their
   physical gate.
5. **VoiceOver (iOS) and TalkBack (Android)** — reading order, the skip link, `role=slider`
   widgets on the dial and knob, switch announcements, the swipe-toast live region, and the
   portrait's keyboard/touch equivalent (A11Y-002) announced as something a non-pointer visitor
   can reach. Rotor navigation across the dock is the highest-risk surface.
6. **Low-power GPU / thermal** — the dither field, the halftone cube canvas and the three.js
   desk under Low Power Mode and battery saver: frame-time and dropped-canvas behaviour that
   emulation does not reproduce. PROT-98's mobile misregistration numbers feed the same pass.
7. **Real touch** — dither-under-the-finger feel (PROT-89 named this honestly unverified), desk
   drag ergonomics, the knob's vertical drag against a page that also scrolls
   (`touch-action` audit), swipe-toast dismiss against system gestures.

## Gate proposal (RYZHE-MOB-001 carries it)

- Extend `check:mobile`'s width list to all of Rishi's phone/tablet classes (emulatable ones:
  375×667, 414×896, 393×852, 768×1024, 820×1180, 1180×820) — the runner already loops widths ×
  routes × themes.
- Add a gate assertion: every `position: fixed` interactive control carries its `env()`
  inset(s) — so a future fixed control cannot ship without them (the audit's finding, turned
  into a permanent check). **Landed for the menu key** in `check:mobile` (PROT-28
  `swarm/mobile-menu`); the general sweep over every fixed control is still open.
- Add a safe-area snapshot per class to the render pack so regressions are visible as images.
