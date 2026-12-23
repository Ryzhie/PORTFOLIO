#!/usr/bin/env python3
"""subset-fonts.py — cut the four self-hosted faces to what the site renders.

Evidence (scripts/audit-fonts.mjs, report emil-weight-report/baseline-font-usage.json):
  - rendered weights: 400 and 500 only (600/700 exist in code for the rice
    desktop and one desk dialog, so the variable axis is kept for 400-700)
  - rendered non-ASCII across all routes and vault notes: © × ö é — ’ “ ” …
  - everything else in the current files (latin-ext, Vietnamese block, ~15
    currency glyphs, arrows, © etc. never rendered) is dead weight.

Two files per family:
  <name>.woff2        core: full printable ASCII + nbsp + the measured marks,
                      preloaded by layout.tsx (same URL as today)
  <name>-ext.woff2    extended: the rest of the family's current Latin-1 and
                      punctuation/symbol coverage, served behind unicode-range
                      and fetched only when text uses it

Variable faces (Anybody, Bricolage) are partially instanced to wght [400, 700]
first; JetBrains Mono and Fraunces are already static. Layout features and
hinting are kept so rasterisation is untouched; font-display and the fallback
@font-face rules are not this script's business (they stay as they are).

Originals come from git (d2cf15c), so the script is re-runnable:
  git show d2cf15c:public/fonts/<file> > scratch/<file>
"""

import json
import subprocess
import sys
from pathlib import Path

from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.subset import Subsetter, Options

REPO = Path(__file__).resolve().parent.parent
PUBLIC = REPO / "public" / "fonts"
SCRATCH = Path("/home/ryzhe/.capy/work/emil-weight-report/fonts-original")
BASE_SHA = "d2cf15c"

FONTS = [
    "anybody-latin.woff2",
    "bricolage-grotesque-latin.woff2",
    "jetbrains-mono-latin.woff2",
    "fraunces-em.woff2",
]

# Measured marks the site renders (union of the four families' DOM scans,
# scripts/audit-fonts.mjs). © × ö é live in Latin-1; the rest in General
# Punctuation. Kept in every core so one definition covers all families and
# future emphasis of these marks never falls back.
CORE_EXTRA = [
    0x00A9,  # ©
    0x00D7,  # ×
    0x00E9,  # é
    0x00F6,  # ö
    0x2013, 0x2014,          # en/em dash
    0x2018, 0x2019,          # curly quotes
    0x201C, 0x201D,          # curly double quotes
    0x2026,                  # ellipsis
]

# Extended: everything else the current files carry in Latin-1 plus the
# punctuation/symbol codepoints their cmaps hold today. Latin-ext, the
# Vietnamese block and the currency zoo were never rendered by any route and
# are cut outright.
EXT_BASE = list(range(0x00A1, 0x0100)) + [
    0x2010, 0x2011, 0x2012, 0x2015, 0x2016, 0x2017,
    0x201A, 0x201B,
    0x201E, 0x201F, 0x2020, 0x2021, 0x2022,
    0x2027, 0x2028, 0x2029, 0x202F, 0x2030,
    0x2032, 0x2033, 0x2039, 0x203A, 0x2044,
    0x20AC, 0x2122,
    0x2191, 0x2193, 0x2212,
    0xFEFF,
]

# Axis instancing was measured and rejected: pinning wght to [400,700]
# re-derives the gvar deltas around the new default and renders measurably
# different glyphs at 400/500 (specimen diff, scripts/specimen-one.mjs) for a
# saving of ~2 KB across both variable faces. Glyph subsetting alone
# reproduces the originals bit for bit (JetBrains Mono and Fraunces diff to
# zero), so the axis is kept exactly as the upstream files carry it.
AXIS_CUT = {}


def core_unicodes():
    return sorted(set(range(0x20, 0x7F)) | {0x00A0} | set(CORE_EXTRA))


def fetch_originals():
    SCRATCH.mkdir(parents=True, exist_ok=True)
    for name in FONTS:
        out = SCRATCH / name
        if out.exists():
            continue
        blob = subprocess.run(
            ["git", "-C", str(REPO), "show", f"{BASE_SHA}:public/fonts/{name}"],
            check=True, capture_output=True,
        ).stdout
        out.write_bytes(blob)


def ranges(cps):
    out, start, prev = [], None, None
    for c in sorted(cps):
        if start is None:
            start = prev = c
        elif c == prev + 1:
            prev = c
        else:
            out.append((start, prev))
            start = prev = c
    if start is not None:
        out.append((start, prev))
    return out


def subset(src: Path, dst: Path, unicodes, axis_cut=None):
    font = TTFont(str(src))
    if axis_cut:
        instantiateVariableFont(font, {k: v for k, v in axis_cut.items()},
                                inplace=True)
    options = Options()
    options.layout_features = ["*"]      # keep kern/calt/liga/mark tables
    options.hinting = True               # keep rasterisation identical
    options.flavor = "woff2"
    options.desubroutinize = False
    options.name_IDs = [1, 2, 3, 4, 6]
    ss = Subsetter(options)
    ss.populate(unicodes=unicodes)
    ss.subset(font)
    font.flavor = "woff2"
    font.save(str(dst))
    font.close()


def cmap_of(path: Path):
    f = TTFont(str(path))
    cps = set(f.getBestCmap().keys())
    axes = None
    if "fvar" in f:
        axes = {a.axisTag: (a.minValue, a.defaultValue, a.maxValue)
                for a in f["fvar"].axes}
    f.close()
    return cps, axes


def main():
    fetch_originals()
    core = core_unicodes()
    result = {}
    for name in FONTS:
        src = SCRATCH / name
        before = src.stat().st_size
        before_cps, _ = cmap_of(src)

        # core — same filename as today, so the preloads in layout.tsx and
        # every @font-face src keep pointing at it
        subset(src, PUBLIC / name, core, AXIS_CUT.get(name))
        core_cps, axes = cmap_of(PUBLIC / name)

        # ext — only glyphs the family actually carries from EXT_BASE
        ext_cps = sorted((before_cps & set(EXT_BASE)) - set(core))
        ext_name = name.replace(".woff2", "-ext.woff2")
        ext_path = PUBLIC / ext_name
        if ext_cps:
            subset(src, ext_path, ext_cps, AXIS_CUT.get(name))
            ext_have, _ = cmap_of(ext_path)
            missing = set(ext_cps) - ext_have
            if missing:
                print(f"  ! {ext_name}: glyphs missing after subset: "
                      f"{[hex(m) for m in sorted(missing)]}", file=sys.stderr)
                ext_cps = sorted(set(ext_cps) & ext_have)
            # drop codepoints the family never had to begin with
            ext_cps = sorted(ext_have & set(EXT_BASE))
        ext_size = ext_path.stat().st_size if ext_cps else 0

        missing_core = (set(core) & before_cps) - core_cps
        if missing_core:
            print(f"  ! {name}: core glyphs missing: "
                  f"{[hex(m) for m in sorted(missing_core)]}", file=sys.stderr)

        result[name] = {
            "core": {
                "file": name,
                "bytes": (PUBLIC / name).stat().st_size,
                "before_bytes": before,
                "axes": axes,
                "cps": len(core_cps),
            },
            "ext": {
                "file": ext_name,
                "bytes": ext_size,
                "cps": len(ext_cps),
                "unicodes": [f"U+{c:04X}" for c in ext_cps],
            },
        }
        print(f"{name}: {before} -> {(PUBLIC / name).stat().st_size} core "
              f"+ {ext_size} ext (cps core {len(core_cps)}, ext {len(ext_cps)})")

    out = REPO / ".." / "emil-weight-report" / "subset-result.json"
    out.write_text(json.dumps(result, indent=2))
    print("wrote", out)


if __name__ == "__main__":
    main()
