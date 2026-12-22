"""Emit the two proof images for the typeface handoff.

  glyph-sheet.png  — every drawn glyph, on the site's near-black, with the cap
                     line, x-height and baseline ruled across it
  comparison.png   — our alphabet beside the reference alphabet at the same
                     size, in the same six-row arrangement
"""
import os
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
TTF = os.path.join(HERE, "build", "ryzhie-display.ttf")
OUT = os.environ.get("OUT", os.path.join(HERE, "build"))
BG = (13, 13, 15)
INK = (238, 236, 232)
MUTED = (140, 138, 132)

ROWS = [
    "ABCDEFGHIJKLM",
    "NOPQRSTUVWXYZ",
    "abcdefghijklm",
    "nopqrstuvwxyz",
    "0123456789",
    ".,:;'\"?! /–—()&+×°",
]


def glyph_sheet(path):
    f = ImageFont.truetype(TTF, 150)
    W, pad, lead = 1560, 28, 196
    H = pad * 2 + lead * (len(ROWS) + 2) + 90
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)

    d.text((pad, pad - 6), "RYZHE Display — one weight, 15° cut, flat terminals",
           font=ImageFont.truetype(TTF, 40), fill=INK)
    d.text((pad, pad + 52), "A–Z · a–z · 0–9 · display punctuation · drawn from outlines",
           font=ImageFont.truetype(TTF, 22), fill=MUTED)

    top = pad + 90
    # guides behind the caps, so the drawing can be read against the metrics
    base = top + int(150 * 0.94)
    for y, label in [(base, "baseline"), (base - 75, "x-height"), (base - 105, "cap")]:
        d.line([(pad, y), (W - pad, y)], fill=(48, 48, 54), width=1)
        d.text((W - pad - 4, y - 16), label, font=ImageFont.truetype(TTF, 16), fill=(90, 90, 98), anchor="ra")
    for i, row in enumerate(ROWS):
        d.text((pad, top + i * lead), row, font=f, fill=INK)
    img.save(path)
    return path


REF_ROWS = [
    "Aa Bb Cc Dd Ee",
    "Ff Gg Hh Ii Jj",
    "Kk Ll Mm Nn",
    "Oo Pp Qq Rr Ss",
    "Tt Uu Vv Ww",
    "Xx Yy Zz",
]


def comparison(path, ref_path):
    ref = Image.open(ref_path).convert("RGB")
    ref_w = 1180
    ref = ref.resize((ref_w, int(ref.height * ref_w / ref.width)), Image.LANCZOS)

    size = 118
    f = ImageFont.truetype(TTF, size)
    lead = int(size * 1.5)
    ours_h = lead * len(REF_ROWS) + 60
    ours = Image.new("RGB", (ref_w, ours_h), (255, 255, 255))
    d = ImageDraw.Draw(ours)
    for i, row in enumerate(REF_ROWS):
        d.text((40, 30 + i * lead), row, font=f, fill=(0, 0, 0))

    W = ref_w
    pad = 26
    H = 90 + ref.height + 100 + ours_h + 90
    img = Image.new("RGB", (W, H), (255, 255, 255))
    d = ImageDraw.Draw(img)
    label = ImageFont.truetype(TTF, 30)
    small = ImageFont.truetype(TTF, 20)

    d.text((pad, 24), "The reference — GTA / Vice-City slab, the look Rishi rejected",
           font=label, fill=(0, 0, 0))
    d.text((pad, 62), "Zero counters, one stroke weight, 90° corners, no drawing inside the letter.",
           font=small, fill=(90, 90, 90))

    img.paste(ref, (0, 90))
    y2 = 90 + ref.height + 26
    d.text((pad, y2), "RYZHE Display — drawn for this site", font=label, fill=(0, 0, 0))
    d.text((pad, y2 + 38),
           "Open counters, 15° cut on outside corners only, flat terminals, the slash carried by Z.",
           font=small, fill=(90, 90, 90))
    img.paste(ours, (0, y2 + 74))
    img.save(path)
    return path


if __name__ == "__main__":
    print(glyph_sheet(os.path.join(OUT, "glyph-sheet.png")))
    ref = os.path.expanduser("~/.capy/files/file_01MAEWEJNVSB1QM56D9JNJHQPN/image.png")
    print(comparison(os.path.join(OUT, "comparison.png"), ref))
