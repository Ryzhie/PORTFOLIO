# Credits and third-party assets

## Interface sound — Botanica Free SFXs

`public/sfx/` holds three cues taken from the **free tier** of the Botanica sound
pack by Murad (Botanical \( \cdot \) SFX), distributed through Gumroad:

<https://mgulifes.gumroad.com/l/botanicasfx>

| shipped file | source file in the pack |
| --- | --- |
| `public/sfx/press.wav` | `FREE SFXs/V4/Button, Cursor, Select  (5).wav` — first hit, 0–95 ms |
| `public/sfx/select.wav` | `FREE SFXs/V5/Select, Gratonal, Gleam_3.wav` |
| `public/sfx/copy.wav` | `FREE SFXs/V4/Button, Cursor, Select  (5).wav` — both hits, 0–211 ms |

Each was converted to mono 44.1 kHz 16-bit, trimmed of leading and trailing
silence, peak-normalised to −19.8 dBFS with a 3 ms fade-out, and nothing else.
The pack itself is **not** redistributed: only these three files, which the site
plays, are in the repository.

**Licence:** the pack's README is marketing copy and states no licence terms.
The free tier is published for use in creative work, but no explicit permission
for redistribution is on record. Treat the three files above as licensed for use
on this site, keep this attribution with them, and do not resell or redistribute
the pack. If Botanica's terms ever arrive in writing, replace this paragraph with
them.

The synthesised fallback in `src/components/interaction/sound.ts` is original to
this repository and unconditional.
