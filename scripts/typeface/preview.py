"""Render specimen sheets from the built TTF (Pillow/FreeType)."""
import sys, os
from PIL import Image, ImageDraw, ImageFont

TTF = os.path.join(os.path.dirname(os.path.abspath(__file__)), "build", "ryzhie-display.ttf")
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "build")

ROWS = [
    "ABCDEFGHIJKLM",
    "NOPQRSTUVWXYZ",
    "abcdefghijklm",
    "nopqrstuvwxyz",
    "0123456789",
    ".,:;'\"?! /–—()&+×°",
    "RYZHE  rise",
]


def sheet(path, size=84, bg=(16, 16, 18), fg=(238, 236, 232)):
    f = ImageFont.truetype(TTF, size)
    pad, lead = 24, int(size * 1.42)
    W = 1500
    img = Image.new("RGB", (W, lead * len(ROWS) + pad * 2), bg)
    d = ImageDraw.Draw(img)
    for i, row in enumerate(ROWS):
        d.text((pad, pad + i * lead), row, font=f, fill=fg)
    img.save(path)
    print(path, img.size)


def run_sentence(path, size=96):
    lines = [
        "I solve a 3×3 in 15.876s",
        "A Kindle with the bootloader",
        "opened. Writing, hobbies.",
    ]
    f = ImageFont.truetype(TTF, size)
    lead = int(size * 1.08)
    img = Image.new("RGB", (1500, lead * len(lines) + 48), (16, 16, 18))
    d = ImageDraw.Draw(img)
    for i, t in enumerate(lines):
        d.text((24, 24 + i * lead), t, font=f, fill=(238, 236, 232))
    img.save(path)
    print(path, img.size)


def small(path, size=26):
    """Legibility check at the sizes the site actually sets display text."""
    text = "Explorations, and open questions"
    f = ImageFont.truetype(TTF, size)
    img = Image.new("RGB", (820, 120), (16, 16, 18))
    d = ImageDraw.Draw(img)
    d.text((16, 12), text, font=f, fill=(238, 236, 232))
    f2 = ImageFont.truetype(TTF, 20)
    d.text((16, 62), "Library / projects / profile", font=f2, fill=(238, 236, 232))
    img.save(path)
    print(path, img.size)


if __name__ == "__main__":
    sheet(os.path.join(OUT, "sheet.png"))
    run_sentence(os.path.join(OUT, "sentences.png"))
    small(os.path.join(OUT, "small.png"))
