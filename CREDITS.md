# Credits and third-party assets

## Interface sound — uisfx, soft pack

`public/sfx/` holds five one-shots taken from the **soft** pack of
[uisfx](https://github.com/romainsimon/uisfx) by Romain Simon (preview at
[uisfx.com](https://uisfx.com)):

| shipped file | source file in the pack |
| --- | --- |
| `public/sfx/press.ogg` | `packages/uisfx/sounds/soft/press.ogg` |
| `public/sfx/toggle-on.ogg` | `packages/uisfx/sounds/soft/toggle-on.ogg` |
| `public/sfx/toggle-off.ogg` | `packages/uisfx/sounds/soft/toggle-off.ogg` |
| `public/sfx/open.ogg` | `packages/uisfx/sounds/soft/open.ogg` |
| `public/sfx/close.ogg` | `packages/uisfx/sounds/soft/close.ogg` |

The files ship exactly as published (Opus, 48 kHz, mono, 1.7–3.8 KB each) and
are not modified. They are played through the level table in
`src/components/interaction/sound.ts`, which puts each file's measured peak at
−19.8 dBFS on the cue bus — the register the synthesised voice was measured at.

**Licence:** the pack's audio is **CC0 1.0 public domain**
(`packages/uisfx/LICENSE-AUDIO`) — no attribution required; this credit is
courtesy. Swapping the pack is replacing these five files, keeping the same
names, and updating the five `level` numbers beside the file paths in
`sound.ts`. Packs auditioned on 23 Dec 2026 by measurement (duration / peak,
ffprobe): **soft** (chosen: 0.27–0.49 s, peak −7.4…−7.7 dBFS),
**studio** (0.20–0.34 s, −7.4…−7.8), **glass** (0.37–0.59 s, −7.4…−7.8),
**zen** (0.16–0.33 s, −11.1…−11.4).

The synthesised fallback in `src/components/interaction/sound.ts` is original to
this repository and unconditional.

## Removed — Botanica Free SFXs (22 Dec 2026)

The three Botanica cues this file previously credited (`press.wav`,
`select.wav`, `copy.wav`) left the site with the soft-pack register swap. Their
licence note recorded that the pack's free tier states no explicit licence
terms and grants no explicit permission for redistribution, which made them the
one asset on the site without clean terms; the CC0 pack replaced them. The
files remain recoverable from git history if the register ever flips back.
