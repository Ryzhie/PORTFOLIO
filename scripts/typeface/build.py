"""Build the RYZHE display face.

  python3 scripts/typeface/build.py [--out DIR]

Contours from glyphs.py -> a real TTF (via fontTools' FontBuilder) -> subset
to the display character set (pyftsubset) -> woff2 (woff2_compress).

Nothing here downloads or recolours an existing typeface: every point in the
file comes from the geometry module.
"""

import argparse
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

import glyphs as G
from geometry import ASC, DESC, UPM, XH

FAMILY = "Ryzhie Display"
STYLE = "Medium"

# The display character set: the wordmark, headings, figures and the
# punctuation the site sets in display.
CHARSET = (
    "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
    "abcdefghijklmnopqrstuvwxyz"
    "0123456789"
    ".,:;'\"?!/-–—()&+×° "
)


def signed_area(pts):
    a = 0.0
    for i in range(len(pts)):
        x0, y0 = pts[i]
        x1, y1 = pts[(i + 1) % len(pts)]
        a += x0 * y1 - x1 * y0
    return a / 2.0


def orient(pts, want_ccw):
    """Normalise a contour's winding so overlapping parts union, holes cut."""
    if (signed_area(pts) > 0) != want_ccw:
        return list(reversed(pts))
    return list(pts)


def contours_of(spec):
    out = []
    for c in spec["contours"]:
        out.append(("hole", c[1]) if isinstance(c, tuple) else ("outer", c))
    return out


def reframe(spec, lsb=60.0, rsb=58.0):
    """Put the drawing on its sidebearings and set the advance from the ink.

    Nothing in glyphs.py guesses at an advance: a letter's width is the width
    it is drawn at, plus one sidebearing each side. Figures are the exception —
    they all take the widest figure's advance so `tabular-nums` is honest.
    """
    pts = [p for _, c in contours_of(spec) for p in c]
    if not pts:
        return spec
    xmin = min(p[0] for p in pts)
    xmax = max(p[0] for p in pts)
    dx = lsb - xmin
    fixed = []
    for kind, c in contours_of(spec):
        moved = [(x + dx, y) for x, y in c]
        fixed.append(moved if kind == "outer" else ("hole", moved))
    return {"adv": xmax - xmin + lsb + rsb, "contours": fixed}


def build_glyph(name, spec):
    pen = TTGlyphPen(None)
    for c in spec["contours"]:
        if isinstance(c, tuple) and c and c[0] == "hole":
            pts = orient(c[1], want_ccw=False)
        else:
            pts = orient(c, want_ccw=True)
        pts = [p for i, p in enumerate(pts) if p != pts[i - 1]]
        pen.moveTo(pts[0])
        for p in pts[1:]:
            pen.lineTo(p)
        pen.closePath()
    return pen.glyph()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=os.path.join(os.path.dirname(os.path.abspath(__file__)), "build"))
    args = ap.parse_args()
    os.makedirs(args.out, exist_ok=True)

    def gname(ch):
        return ch if ord(ch) < 128 and ch != " " else "uni%04X" % ord(ch)

    NAMES = {ch: gname(ch) for ch in G.GLYPHS}
    order = [".notdef"] + [NAMES[ch] for ch in G.GLYPHS]
    fb = FontBuilder(UPM, isTTF=True)
    fb.setupGlyphOrder(order)
    fb.setupCharacterMap({ord(ch): NAMES[ch] for ch in G.GLYPHS})

    for ch in G.GLYPHS:
        G.GLYPHS[ch] = reframe(G.GLYPHS[ch])

    digit_adv = max(G.GLYPHS[d]["adv"] for d in "0123456789")
    for d in "0123456789":
        g = G.GLYPHS[d]
        extra = (digit_adv - g["adv"]) / 2.0
        g["contours"] = [
            ("hole", [(x + extra, y) for x, y in c[1]]) if isinstance(c, tuple)
            else [(x + extra, y) for x, y in c]
            for c in g["contours"]
        ]
        g["adv"] = digit_adv

    glyphs, metrics = {}, {}
    for name in order:
        if name == ".notdef":
            glyphs[name] = build_glyph(name, G.G(0))
            metrics[name] = (500, 0)
            continue
        spec = G.GLYPHS[{v: k for k, v in NAMES.items()}[name]]
        glyphs[name] = build_glyph(name, spec)
        metrics[name] = (int(round(spec["adv"])), 0)

    fb.setupGlyf(glyphs)
    fb.setupHorizontalMetrics(metrics)
    fb.setupHorizontalHeader(ascent=int(ASC), descent=int(DESC))
    fb.setupOS2(
        sTypoAscender=int(ASC),
        sTypoDescender=int(DESC),
        sTypoLineGap=0,
        usWinAscent=int(ASC),
        usWinDescent=int(-DESC),
        sxHeight=int(XH),
        sCapHeight=700,
        achVendID="RYZH",
    )
    fb.setupNameTable(
        {
            "familyName": FAMILY,
            "styleName": STYLE,
            "uniqueFontIdentifier": "RYZH;RyzhieDisplay-Medium;2026",
            "fullName": f"{FAMILY} {STYLE}",
            "psName": "RyzhieDisplay-Medium",
            "version": "Version 1.000",
            "copyright": "RYZHE. Drawn for the RYZHE site, 2026.",
        }
    )
    fb.setupPost()
    fb.save(os.path.join(args.out, "ryzhie-display.ttf"))

    ttf = os.path.join(args.out, "ryzhie-display.ttf")
    sub = os.path.join(args.out, "ryzhie-display-subset.ttf")
    unicodes = ",".join("U+%04X" % ord(c) for c in sorted(set(CHARSET)))
    subprocess.run(
        [
            "pyftsubset", ttf,
            f"--unicodes={unicodes}",
            "--layout-features=",
            "--no-hinting",
            "--desubroutinize",
            f"--output-file={sub}",
        ],
        check=True,
    )
    subprocess.run(["woff2_compress", sub], check=True)
    woff2 = sub.replace(".ttf", ".woff2")
    print("ttf   %8d B" % os.path.getsize(ttf))
    print("sub   %8d B" % os.path.getsize(sub))
    print("woff2 %8d B  %s" % (os.path.getsize(woff2), woff2))


if __name__ == "__main__":
    main()
