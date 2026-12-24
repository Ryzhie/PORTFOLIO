# Credits and third-party assets

## Interface sound — uisfx, studio pack

`public/sfx/` holds ten one-shots taken from the **studio** pack of
[uisfx](https://github.com/romainsimon/uisfx) by Romain Simon (preview at
[uisfx.com](https://uisfx.com)), pinned at commit
`9950fe66f993a6660dab9c2651dcbcd899ffd83b`:

| shipped file | source file in the pack |
| --- | --- |
| `public/sfx/press.ogg` | `packages/uisfx/sounds/studio/press.ogg` |
| `public/sfx/toggle-on.ogg` | `packages/uisfx/sounds/studio/toggle-on.ogg` |
| `public/sfx/toggle-off.ogg` | `packages/uisfx/sounds/studio/toggle-off.ogg` |
| `public/sfx/open.ogg` | `packages/uisfx/sounds/studio/open.ogg` |
| `public/sfx/close.ogg` | `packages/uisfx/sounds/studio/close.ogg` |
| `public/sfx/copy.ogg` | `packages/uisfx/sounds/studio/copy.ogg` |
| `public/sfx/back.ogg` | `packages/uisfx/sounds/studio/back.ogg` |
| `public/sfx/forward.ogg` | `packages/uisfx/sounds/studio/forward.ogg` |
| `public/sfx/success.ogg` | `packages/uisfx/sounds/studio/success.ogg` |
| `public/sfx/error.ogg` | `packages/uisfx/sounds/studio/error.ogg` |

The files ship exactly as published (Opus, 48 kHz, mono, 1.8–4.9 KB each) and
are not modified. They are played through the level table in
`src/components/interaction/sound.ts`, which puts each file's measured peak at
−19.8 dBFS on the cue bus — the register the synthesised voice was measured at.

**Licence:** the pack's audio is **CC0 1.0 public domain**
(`packages/uisfx/LICENSE-AUDIO`) — no attribution required; this credit is
courtesy. Swapping the pack is replacing these ten files, keeping the same
names, and updating the `level` numbers beside the file paths in `sound.ts`.

Auditioned on 24 Dec 2026 from the same repository by measurement (ffmpeg /
numpy; duration, attack to 90 % of peak, onset spectral centroid over the first
80 ms, peak, mean across each pack's five core cues `press`, `toggle-on`,
`toggle-off`, `open`, `close`):

| pack | duration | attack | onset centroid | peak | verdict |
| --- | --- | --- | --- | --- | --- |
| **studio** (shipped) | 0.29 s | 13.1 ms | 2031 Hz | −7.4…−7.8 dBFS | fastest attack, brightest onset, defined transient — chosen |
| soft (previous) | 0.41 s | 26.3 ms | 1681 Hz | −7.4…−7.7 dBFS | slow attack, muted onset; replaced |
| glass | 0.52 s | 17.0 ms | 1510 Hz | −7.4…−7.8 dBFS | long ring, low onset; too lingering for a press |
| minimal | 0.25 s | 12.3 ms | 1705 Hz | −7.5…−7.6 dBFS | close, but lower centroid and shorter body than studio |
| mechanical | 0.24 s | 11.4 ms | 3133 Hz | −7.3…−7.7 dBFS | brightest and shortest — clicky, game-like |
| dreamy | 0.60 s | 66.7 ms | 1222 Hz | −7.4…−7.7 dBFS | slow attack and long wash; wrong register for a control |

`studio` was chosen because a press has to answer on the frame it lands: its
attack is half the soft pack's and its transient is the most defined of the
four candidates that keep a quiet body. The ten files are one family, all
one-shots (no loops), at a fixed −18 dBFS bus gain (a volume cap the visitor
cannot raise); every cue is only fetched and played while the site's Sounds
switch is on. The credits below record the two earlier families so the lineage
stays auditable.

The synthesised fallback in `src/components/interaction/sound.ts` is original to
this repository and unconditional.

## Removed — uisfx soft pack (24 Dec 2026)

`public/sfx/` previously held the five core cues from the **soft** pack of
uisfx (CC0 1.0). It was replaced by the studio family above on 24 Dec 2026
after the measurement in the table; the old files remain recoverable from git
history.

## Removed — Botanica Free SFXs (22 Dec 2026)

The three Botanica cues this file previously credited (`press.wav`,
`select.wav`, `copy.wav`) left the site with the soft-pack register swap. Their
licence note recorded that the pack's free tier states no explicit licence
terms and grants no explicit permission for redistribution, which made them the
one asset on the site without clean terms; the CC0 pack replaced them. The
files remain recoverable from git history if the register ever flips back.
