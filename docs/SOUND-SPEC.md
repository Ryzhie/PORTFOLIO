# SOUND-SPEC — the current sound inventory and the proposed policy

Branch `swarm/architecture-docs` @ `origin/swarm/integration` `0d20c13a`. Measurements are
PROT-72's (the cue pack report) plus the engine source. Nothing here is re-measured; where a
number is owed it is named.

**Amended 2026-12-23 on `swarm/mp-shell-audio` (masterplan P1-4):** the hover cue is **gone** —
deleted from `CueName`, the `HITS`/`RECIPES` tables, the cue-name list and the `pointerover`
handler, so the inventory table's `hover` row and policy 2's first half are now history; no hover
or passive-scroll sound path may be re-added silently (the engine header states the rule). The one
sound control is the **dock panel's Sounds switch** — the header and footer switches the inventory
and the policy text name are retired, and the mute authority reads "dock panel" wherever it said
"footer". `select` stays as the confirm cue the dock's switches fire on their detent; whether it
too leaves the set is RYZHE-SOUND-001's call, still open. The pack stands: three files, 52,410
bytes, fixed gain.

## Current inventory

**One engine for cues** (`src/components/interaction/sound.ts`): one `AudioContext`, built only
inside a trusted gesture; fixed bus gain `GAIN = 0.12` (≈ −18 dBFS at a full strike, never
exposed to the visitor); three sampled files peak-normalised to −19.8 dBFS played through
`1 / GAIN` so the bus level matches the synth; synthesised fallback recipes; `MAX_VOICES = 4`;
±1.5 % playback-rate jitter so a repeat is never a copy; suspended while muted; iOS
`audioSession.type = "playback"` claimed so the Ring/Silent switch does not eat cues; samples
fetched from inside `unlock()`, never before a gesture.

**The cue map — what exists and where it actually fires:**

| Cue | Fires when | Sample | Measure (PROT-72) |
|---|---|---|---|
| `press` | every `pointerdown` on a control (`cues.ts:62-70`); also every single-key navigation (`ExperienceSettingsProvider.tsx:92-94`) | `press` 100 % | 95 ms file, onset 1.1 ms, −19.8 dBFS, decay to −30 dB in 72 ms, centroid 807 Hz, 0 % energy >2 kHz |
| `hover` | `pointerover` on header nav/links/buttons, **mouse only** (`cues.ts:72-79`) | `press` at 40 %, rate 1.08 | the press sample, quieter |
| `select` | requires `data-cue="select"` — **no JSX sets it; unfired** | `select` 100 % | 287 ms, onset 9.2 ms, −19.8 dBFS, two grains 20 dB down |
| `toggle-on` / `toggle-off` | **no caller anywhere** | press 95 % → select 60 % at +70 ms (and reverse) | offsets 70 ms |
| `copy` | clipboard success (`cues.ts:89-101`) | `copy` 100 % | 211 ms, onset 1.1 ms, −19.8 dBFS |
| `back` / `forward` | page turn on internal navigation and popstate (`PageTurn.tsx:27-34`) | `press` 80 %, rate 0.94 / 1.06 | — |
| `success` | requires `data-cue` — **no caller** | press 90 % → press 85 % rate 1.3 at +90 ms | — |
| `error` | clipboard failure (`cues.ts:96`); `data-cue="error"` unused | press 110 % rate 0.82 → 0.74 at +100 ms | — |

**Ambient / music** — a second, separate engine (`src/lib/focus-music.js`, mounted once by
`FocusRadio.tsx` in the root layout): five generative stations (`warm`, `blue`, `keys`, `drift`,
`night`, 93.0–113.0 on the dial) built from synthesised voices (rhodes, pad, bass, walk, pluck,
bell, thump, kick, brush, ride) over noise beds; a 1.5 s lookahead scheduler on a 250 ms
interval; **no rAF loop at all**; creates its context only from a gesture and refuses sound
before one. Volume is `prefs.music` (0–100, default 35 — "a bed under a page, not a track over
it", `prefs.ts:22-23`).

**The mute authority today** (and it is already the shape Rishi asked for):

- `prefs.sound` is the site's one mute. It gates the cue engine (`sound.ts` `enabled`) **and**
  the radio: `FocusRadio` stops the music, clears auto and resets its playing state the moment
  `prefs.sound && !prefs.calm` goes false (`FocusRadio.tsx:157-165`).
- `prefs.music` is the radio's trim **inside** the mute — a separate preference that never
  touches the cue bus (`prefs.ts:14-16`), and the knob never arms or clears the mute
  (`FocusRadio.tsx:47-52`).
- Music pause is its own control (the dock's play button); play/tune is a deliberate request for
  audio and turns the mute off (`FocusRadio.tsx:89-94`).
- `prefs.calm` — the "Motion" switch — is a hard kill that stops sound, sparks and the page turn
  together (`prefs.ts:17`), and `prefers-reduced-motion` forces it (`InteractionProvider.tsx:23-24`).

**Haptics:** none. `rg "vibrate|haptic"` over `src` returns nothing.

**Diagnosis:** `?audio=debug` mounts the phone panel (`AudioDebug` → `AudioPanel`): state,
session type, bus dBFS measured through an analyser, cue counts, one-tap cue replay and a
copyable report. This is the tool for the one-phone test in NOTES.

## Proposed policy (Rishi's ruling, folded onto the evidence)

1. **Three categories, nothing else.** NAVIGATE: `press`, `back`, `forward`. CONFIRM: `copy`,
   `success`, and the toggle pair if a toggle ever earns a sound. ERROR: `error`. Everything the
   engine does must name one of the three.
2. **Hover sounds go.** Delete `hover` and `select` from `CueName`, the `HITS`/`RECIPES` tables
   and the `pointerover` handler (`cues.ts:72-79`). The site's rule becomes: sound answers an
   action the visitor took, never a place the pointer rested. Passive scroll already fires
   nothing — keep it that way and say so in the engine header so it stays true.
   *(2026-12-23: hover landed as proposed — handler, cue name and recipes deleted. `select`
   stayed, because the dock's switches fire it on their detent: an action taken, not a place
   rested. Its removal remains RYZHE-SOUND-001's open call.)*
3. **One global mute.** `prefs.sound` silences **every generated sound** — cues, the radio, and
   any future ambient bed. Compliance rule for any new audio path: check `enabled` before
   scheduling, exactly as `FocusRadio` does today. The dock panel's Sounds switch is the one
   authority; no second mute may appear. *(Amended 2026-12-23: the switch's home is the dock
   panel, not the footer.)*
4. **Music pause stays separate, and the global mute wins over both.** The dock keeps its
   play/pause; muting while paused stays paused; unmuting does not resume a paused radio. The
   existing `prefs.sound` vs `prefs.music` split is the correct one and is kept verbatim.
5. **Calm must stop conflating motion and sound.** Today the "Motion" switch (and
   `prefers-reduced-motion`) also mutes the radio and the cues. Split the authority: motion
   preference governs motion and JS-driven animation; the sound switch governs sound. If Rishi
   wants a single "quiet" switch instead, rename it honestly — one switch, one name for what it
   kills. (SOUND-001 / A11Y-001.)
6. **Haptics stay optional and non-semantic.** None exist; if any are ever added: their own
   preference, default off, never the only carrier of a state, silenced by the global mute,
   removed under calm.
7. **Measured envelope per cue** (the contract a replacement cue must meet — from PROT-72):
   total ≤ 300 ms, onset inside the file ≤ 10 ms, peak −19.8 dBFS at the bus, no energy above
   2 kHz on the press/copy family, decay to −30 dB in ≤ 72 ms for a key, ±1.5 % rate jitter,
   scheduled at `ctx.currentTime` with no `setTimeout`, no rAF and no preload barrier. The
   synthesised fallback stays wired so the first click after unlock is never silent.
8. **Licence honesty stands:** the Botanica pack ships with `CREDITS.md` naming the source files
   and stating plainly that the pack's terms are unrecorded (PROT-72). Three files, 52,410
   bytes, fetched only after the visitor has asked for sound.
