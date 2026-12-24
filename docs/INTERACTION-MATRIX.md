# INTERACTION-MATRIX — every interactive control, its inputs and its coverage

Branch `swarm/architecture-docs` @ `origin/swarm/integration` `0d20c13a`. This is the a11y and
clutter evidence base. Columns: **In** = pointer / touch / keyboard; **KB** = keyboard support;
**RM** = reduced-motion behaviour; **Snd** = cue fired; **Hap** = haptic; **Target** = hit size
(measured where the source has a number, otherwise the CSS value). "—" means none.

Sound notes first, because they repeat: the cue engine fires **press** from one document-level
`pointerdown` listener on any `a, button, [role=button], [role=slider], summary, input, select,
textarea, label` (`cues.ts:25,62-70`); **hover** from `pointerover` on header controls, mouse
only (`cues.ts:72-79`); **copy/error** from the clipboard helper; **back/forward** from the page
turn; **press** again from single-key navigation (`ExperienceSettingsProvider.tsx:92-94`). No
JSX anywhere sets `data-cue` or `data-silent` (rg: 0 hits), so `select`, `toggle-on`,
`toggle-off` and `success` are **engine states with no caller** today. **Haptics: none exist**
(`rg vibrate|haptic` = 0 hits in `src`).

> **Amended 2026-12-23 on `swarm/mp-shell-audio` (masterplan P1-4).** The settings toggles
> (Theme / Motion / Sounds / Keyboard shortcuts) live in the **dock panel** — the row that named
> footer toggles and `MotionToggle.tsx` is history, and the shortcuts' off-switch is the dock
> panel's, not the footer's. The **hover cue is deleted**: there is no `pointerover` listener
> any more, so every "hover (mouse, header zone only)" entry in the Snd column below is history.
> The cue pack stands at three files, 52,410 bytes, fixed gain, one mute (`prefs.sound`) gated
> from the dock panel.

## Global chrome — mounted on every route

| Control | In | KB | States | RM | Snd | Hap | Target | Evidence |
|---|---|---|---|---|---|---|---|---|
| Rail nav links (desktop spine / mobile drawer) | pointer, touch | Tab; drawer focus moves to first link on open; Escape closes | hover colour, `aria-current="page"`, focus-visible ring | CSS transitions remain (colour only) | hover (mouse, header zone only) + press | — | typographic (exempt from 44 by principles Table 2 note) | `SiteHeader.tsx:166-185`, `shell.css` |
| Menu button (mobile) | pointer, touch | Enter/Space; manages `aria-expanded`/`aria-controls` | open/close glyph swap | glyph swap instant | press | — | 44×44 (principles T2) | `SiteHeader.tsx:111-125` |
| Rail scrim | pointer | n/a (behind drawer) | — | — | — | — | full screen | `shell.css:393` |
| SquishSwitch (theme, sounds, motion, shortcuts) | pointer, touch | role=switch, Space/Enter, `onKeyDown` handler | `aria-checked`, disabled (Motion switch when system-reduced) | press animation removed by RM CSS | press (global) | — | 44×50 hit, 45 probed (principles T2) | `SquishSwitch.tsx:231-264`, `SquishSwitch.css` |
| "Write to me" (rail foot) | pointer, touch | Tab + Enter (a real link) | hover border/ink, focus ring | colour only | press | — | min-h-11 (44) | `SiteHeader.tsx:202-212` |
| FocusRadio bar: play/pause | pointer, touch | button; disabled under calm | `aria-label` flips Pause/Play, icon swap | — | press | — | 44×44, 49 probed (principles T2) | `FocusRadio.tsx:262-274`, `RadioDock.css` |
| FocusRadio: expand toggle | pointer, touch | button, `aria-expanded`/`aria-controls` | expanded/collapsed | panel CSS | press | — | 44 (principles T2 "dock dial toggle") | `FocusRadio.tsx:282-292` |
| FocusRadio: station dial | pointer drag, touch drag | role=slider, arrows 2% (shift 10%), Home/End | `aria-valuenow` 0-1000, `aria-valuetext` = station name, live region name | static between moves | press | — | dial well in 60px bar | `FocusRadio.tsx:294-328` |
| FocusRadio: station buttons ×5 | pointer, touch | buttons, `aria-pressed` | active state | — | press | — | in 60px bar | `FocusRadio.tsx:330-343` |
| FocusRadio: volume knob | vertical drag, touch drag, tap = mute toggle | role=slider, arrows 5% (shift 10%), Home/End, Enter/Space mute | `aria-valuetext` "Muted"/"N%", `data-turning`, `data-muted`, LED | drag instant (no spring under RM) | press | — | in panel | `FocusRadio.tsx:345-373` |
| Footer toggles (Sounds / Motion / Keyboard shortcuts) | pointer, touch | switch keys | Motion switch **disabled** when system prefers-reduced; label says so | RM kills page turn, sparks, cues, music | press | — | 44 hit | `SiteFooter.tsx:79-83`, `MotionToggle.tsx` |
| Footer link columns (Pages, Elsewhere) | pointer, touch | Tab + Enter | hover colour | colour only | press | — | typographic (documented exemption) | `SiteFooter.tsx:25-58` |
| Skip link | keyboard only | first Tab stop | visible on focus | — | — | — | sr-only → fixed on focus | `(site)/layout.tsx:18-23` |
| Single-key shortcuts h/p/w/r/a + t | keyboard only | window keydown; off switch in footer (WCAG 2.1.4); input-guard | navigates + `playTick` | still active (navigation, not motion) | press | — | n/a | `ExperienceSettingsProvider.tsx:98-133` |
| Page turn overlay | auto on internal navigation | popstate = back | cover→turn phases, `aria-hidden` | **disabled** under RM/calm (`PageTurn.tsx:17`) | back / forward | — | full screen, non-interactive | `PageTurn.tsx` |
| Click spark canvas | pointer-fine clicks off-controls only | none (intentionally never on controls) | — | **off** under RM/calm (`ClickSpark.tsx:27`) | — (silent by design) | — | n/a | `ClickSpark.tsx` |
| Toast host | auto | dismiss button, Escape/swipe keys (`SwipeToast.tsx:233`) | `role=status` `aria-live=polite` `aria-atomic` | slide removed by RM CSS | copy/error cues via actions | — | system | `SwipeToast.tsx:204-263` |
| Native cursor policy | pointer-fine only | n/a | stylesheet cursor vocabulary (`globals.css`: pointer / text / grab / ew-resize / not-allowed); no reticle, no document-wide `cursor: none` | hidden (custom reticle removed) | — | — | n/a | `globals.css`, `check-cursor.mjs` |
| NoContextMenu | suppresses right-click menu globally | n/a | — | — | — | — | n/a | `layout.tsx:156` |
| Boot sequence | auto, once per session (`sessionStorage` skip on revisit) | none | `data-boot="skip"` on return | **no field at all** under RM (carries no information) | — | — | full screen, non-interactive | `layout.tsx:28`, `globals.css:1095-1098` |
| GradualBlur floor band | non-interactive | n/a | autoHide at scroll end; hover clears the band | CSS | — | — | n/a | `layout.tsx:137-153` |
| Noise / MeshField backdrop | non-interactive | n/a | static (`fps: 0`) / variant field | CSS guards in both | — | — | n/a | `layout.tsx:116-125`, `MeshField.tsx` |
| Radio dock presence on `/links` and `/gate` | pointer, touch | as above | — | as above | as above | — | as above | **`/links` keeps the dock** — root layout mounts it on every route (`layout.tsx:154`); the card page's "only script is the copy button" claim covers its own markup, not the chrome. RYZHE-UI-001 owns the call. |

## Per route

### `/`

| Control | In | KB | RM | Snd | Target | Evidence |
|---|---|---|---|---|---|---|
| Hero portrait brush | pointer move, touch drag (coarse radius 48 vs fine 64) | **none — A11Y-002** | field not mounted at all; server still remains (`DitherPortrait.tsx:79-91`) | — | full hero section | `page.tsx:37-46`, `home.ts:18` ("Point at the portrait.") |
| Portrait click burst | click/tap | none | field absent | — | — | `DitherPortrait.tsx:70` |
| Decrypted hint text | visual | n/a | early return (`DecryptedText.tsx:41`) | — | n/a | announcement behaviour to verify (A11Y-001) |
| VariableProximity lede | pointer proximity | n/a | RM guard in file | — | n/a | `page.tsx:105-114` |
| Contact "Write to me" | pointer, touch | link | — | press | 168×48 (principles T2) | `home/Contact.tsx` |

### `/about`

| Control | In | KB | RM | Snd | Target | Evidence |
|---|---|---|---|---|---|---|
| ContactDock (magnification dock, 7 social links) | pointer hover magnify; touch = plain links | links tab/enter; Dock has key handlers | magnification off under RM (`Dock.css` RM rules) | press | base 34, magnified 64 | `about/ContactDock.tsx:37-49`, `Dock.css` |
| ProfileCard | hover tilt/reflect | n/a | reflective RM rules | — | n/a | `about/ProfileCard.tsx`, `profile-card.css` |
| Identity/direction/exchange links | pointer, touch | links | — | press | typographic | `about.ts:19-23,65-68,78` |

### `/explorations`

| Control | In | KB | RM | Snd | Target | Evidence |
|---|---|---|---|---|---|---|
| ArtefactsDesk stage | pointer drag orbit, touch drag, **wheel over canvas** (camera/scroll interplay — standing rule says the wheel never changes physics; recorded, Rishi's call) | per-box keys: hand "Keys 1 to 4 pose, S stacks, T tidies, H stops" (real window listener, `HandBox.tsx:22-35`); cube game keys in `CubeGame.ts` | desk reads RM (`ArtefactsDesk.tsx`, `Box.tsx`) | — | canvas | `HandPlayground.ts:287-335` |
| Box control buttons (per-box) | pointer, touch | buttons + kbd hints shown `pointer-fine` only | — | press | **min-h-8 = 32px** (`boxes/controls.tsx:19`) — above the 24 floor, below the 44 thumb target | `controls.tsx` |
| "Open the cube" / "Take the controls" CTAs | pointer, touch | buttons | — | press | 128×44 / 148×44 after principles fixes | principles T2 |
| Entries list | pointer, touch | links | — | press | typographic | `ExplorationsIndex.tsx` |

### `/hobbies`

| Control | In | KB | RM | Snd | Target | Evidence |
|---|---|---|---|---|---|---|
| CubeDrawing | pointer/touch drag rotates; canvas `touch-pan-y` | **quarter-turn button** (keyboard path exists; drag itself has none) | canvas animation is the content; RM removes travel, keeps info | — | canvas + button | `CubeDrawing.tsx:220-326` |
| SolveGauge | visual (animated fill) | n/a | RM rules in gauge | — | n/a | `SolveGauge.tsx` |
| StringHarmonics | pointer pluck on canvas | **role=slider** "Pluck point along the string", arrows, `aria-valuetext` | RM guard in file | — | slider (44 floor via coarse CSS) | `StringHarmonics.tsx:201-268` |
| HalftoneScan plates | hover / tap resolves the scan | focus the "Open the scan" link inside → reveal + open | RM rules in `halftone-scan.css` | — | "Open the scan" 127×44 (principles T2) | `hobbies/page.tsx:152-176` |
| ReadingShelf / VideoSlot | static | n/a | n/a | — | n/a | `ReadingShelf.tsx`, `VideoSlot.tsx` |

### `/library`

| Control | In | KB | RM | Snd | Target | Evidence |
|---|---|---|---|---|---|---|
| Bookshelf (disclosures per book) | pointer, touch | buttons `aria-expanded`/`aria-controls`; window key handlers | RM rules in `bookshelf.css` | press | shelf buttons | `Bookshelf.tsx:72-138` |
| EmptyShelf | static | n/a | n/a | — | n/a | `EmptyShelf.tsx` |

### `/projects` and records

| Control | In | KB | RM | Snd | Target | Evidence |
|---|---|---|---|---|---|---|
| Register rows / status chips | pointer, touch | links | — | press | rows | `ProjectRegister.tsx`, `WarmTooltip.tsx` |
| WarmTooltip | pointer hover, focus | focusable triggers | RM rules | press | rows | `reactbits/WarmTooltip.tsx` |
| ScrollStack (record sections) | wheel/scroll within stack (`scrollTo instant`) | scrollable region | RM guard in file | — | n/a | `ScrollStack.tsx:151` |
| HalftoneReveal figures | pointer resolve | n/a | RM guard | — | n/a | `WhatIHave.tsx` |

### `/profile`

| Control | In | KB | RM | Snd | Target | Evidence |
|---|---|---|---|---|---|---|
| CertificateShelf | pointer, touch (shelf buttons, `.shelf-button img`) | buttons | RM rules in `shelf.css` (dvh sizing) | press | buttons | `CertificateShelf.tsx`, `shelf.css:60-105` |
| ReflectiveCard | pointer tilt | n/a | RM rules | — | n/a | `ReflectiveCard.tsx`, `reflective.css` |
| SloshGauge | visual liquid levels | n/a | RM rules in `slosh.css` | — | n/a | `SloshGauge.tsx` |
| ToolGlass tiles | pointer hover | tiles are display (labels, not links) | RM rules | press if buttons | tiles | `ToolGlass.tsx` |

### `/writing` and articles

| Control | In | KB | RM | Snd | Target | Evidence |
|---|---|---|---|---|---|---|
| WritingSearch | pointer, touch, keyboard typing | `role=search`, labelled `type=search`, sr-only `role=status aria-live=polite` results | filter is server-side (JS-off works) | press | 356×64 (principles T2) | `WritingSearch.tsx:252-316` |
| Index rows / kind chips | pointer, touch | links | — | press | typographic | `WritingIndex.tsx` |
| ReadingProgress bar | auto (scroll) | n/a | RM rules | — | 2px, fixed top | `ReadingProgress.tsx:16` |
| ArticleSidebar TOC | pointer | links; desktop only (`top: 50%` fixed) | RM rules | press | typographic | `ArticleSidebar.css:1-10` |
| WordStagger headline | visual (CSS stagger, real text in HTML) | n/a | CSS-driven; words are real text (no per-character spans) | — | n/a | `WordStagger.tsx` |
| SourceStack | pointer | links/notes | RM rules | — | n/a | `SourceStack.tsx` |

### `/links`

| Control | In | KB | RM | Snd | Target | Evidence |
|---|---|---|---|---|---|---|
| FoldSend "Add to contacts" (vCard) | pointer, touch | button + `srOnlyStatus` live region | RM rules in `FoldSend.css` | press (+ copy-family cues by action) | 360×56 | `links/page.tsx:74-90` |
| CopyLink | pointer, touch | button; optimistic "Copied"→"Copy failed" correction | RM rules | copy / error | 158×48 (principles T2) | `links/CopyLink.tsx` |
| Elsewhere + On-the-site rows | pointer, touch | links, `data-pressable` | — | press | rows | `links/page.tsx:94-149` |

### `/gate`

| Control | In | KB | RM | Snd | Target | Evidence |
|---|---|---|---|---|---|---|
| CodeSlots (6 digits, server action) | pointer, touch, keyboard entry | input slots; wrong guess waits; 8/min window; cookie remembers 30 days | RM rules in `code-slots.css` | press/error | slots | `gate/code-slots.tsx`, `gate/page.tsx:27-31` |

### 404 / 500

| Control | In | KB | RM | Snd | Target | Evidence |
|---|---|---|---|---|---|---|
| DodgeField "Back to the index" | pointer (the field dodges), touch, keyboard link | link works regardless | RM rules in `DodgeField.{tsx,css}` | press | link | `not-found.tsx`, audit §1.5 |

## What the matrix establishes

1. **The hover cue is real and narrow** — header-only, mouse-only (`cues.ts:72-79`), but it is
   the thing Rishi has ruled out; removal is a two-line change plus the engine's `hover` row.
2. **Four cue names have no caller** (`select`, `toggle-on`, `toggle-off`, `success`) — the
   engine is larger than the site's behaviour; SOUND-SPEC collapses it to three categories.
3. **The calm switch conflates motion and sound** — `MotionToggle` sets `prefs.calm`, and calm
   kills cues, sparks, page turn **and the radio** (`prefs.ts:17`, `FocusRadio.tsx:157-165`).
   A reduced-motion visitor loses music they never asked to lose. SOUND-001 owns the split.
4. **Keyboard coverage is broad but not total** — sliders and switches are proper ARIA widgets,
   the desk hand has real keys, the cube has its quarter-turn button; the two gaps are the
   portrait brush (pointer-only, A11Y-002) and drag-only surfaces that have no stated
   alternative (A11Y-001 audit item).
5. **Target sizes**: the persistent dock, switches and main CTAs measure 44+ (principles T2);
   the desk box buttons sit at 32px; text links are deliberately typographic. `check:mobile`
   enforces the 24px floor at 120 cells/0 failures.
6. **Dead interactive code**: `ElasticSlider`, `GlideSelect`, `HomeWritingTabs`, `ScrollRuler`,
   `ThermalSlip`, `FolderFloat`, `AccordionGallery`, `CubeTimer`, `SpotlightCard` have no
   importers (rg import sweep), and `ExperienceSettingsProvider`'s `clickSparks`/
   `spotlightCards` flags are set but never read by the components they name. This is clutter
   the matrix counts even though it renders nothing.
