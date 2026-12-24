#!/usr/bin/env python3
"""Render the blue-ball portrait posters from the head cutout.

The live field draws one shaded sphere per cell in the fragment shader, with
an ASCII glyph screen layered under it: a monospace grid whose glyph is chosen
by the same tone the beads read — dense marks in the dark, sparse in the light
— and printed in the page hue wherever the beads leave room. This script
reproduces that screen at build time so the still poster (no JS, no WebGL2,
reduced motion) is the same blue-ball-and-ASCII image rather than the greyscale
drawing.

The cell is sized so the poster and the live field print balls at the same CSS
pitch: 5px on a desktop plate (the 1600 rung shown at ~928px, scale 0.58) and
3px on a phone plate (the 800 rung shown at ~390px, scale 0.96). Both themes
get the SAME plate: bright blue #4C8DFF with a light rim #F2F1ED, the one
portrait treatment in both themes (Rishi's ruling, 2026-12-24). The paper
theme no longer inverts the portrait; the two theme files stay because the
page picks a still per theme. The ground stays transparent so the page wash
shows through around the head. The edge fade is the plate's mask grammar
(DitherVeil.css / the shader's uEdge), applied at the visible clip edge with
the same pitch-proportional band, so the poster and the live screen dissolve
identically. Run from the repo root:

    python3 scripts/portrait-balls.py
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public/portrait"
CONTRAST = 1.05
BRIGHTNESS = 0.0

PAPER_BLUE = np.array([0x4C, 0x8D, 0xFF], dtype=np.float32) / 255.0
RIM_LIGHT = np.array([0xF2, 0xF1, 0xED], dtype=np.float32) / 255.0
THEMES = {
    "": (PAPER_BLUE, RIM_LIGHT),
    "paper-": (PAPER_BLUE, RIM_LIGHT),
}

RUNGS = [
    ("head-1600.webp", "balls-{theme}1600.webp", 8.6),
    ("head-800.webp", "balls-{theme}800.webp", 3.2),
]

# Mirrors the fragment shader's dotBall().
MAX_REACH = 0.46
BODY_DEEP = 0.58
GLINT_GAIN = 0.5

# Mirrors DitherVeil.jsx's buildAscii: one glyph per cell in a 100-column grid
# over the image, its mark chosen by the tone (dense in the dark, sparse in
# the light) and printed in the page hue under the bead screen.
ASCII_GLYPHS = "@%#&8BQkdbpqwm:."
ASCII_COLS = 100
FONT_CANDIDATES = [
    "/usr/share/fonts/TTF/JetBrainsMonoNLNerdFontMono-Regular.ttf",
    "/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Regular.ttf",
    "/usr/share/fonts/TTF/JetBrainsMono-Regular.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
]


def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def load_font(px):
    for path in FONT_CANDIDATES:
        if Path(path).exists():
            try:
                return ImageFont.truetype(path, px)
            except OSError:
                continue
    return ImageFont.load_default()


def glyph_tiles(cell_w, cell_h):
    font_px = max(1, int(round(cell_w / 0.6)))
    font = load_font(font_px)
    tiles = []
    for ch in ASCII_GLYPHS:
        tile = Image.new("L", (cell_w, cell_h), 0)
        ImageDraw.Draw(tile).text(
            (cell_w / 2, round(cell_h * 0.78)), ch, font=font, fill=255, anchor="ms"
        )
        tiles.append(np.asarray(tile, dtype=np.float32) / 255.0)
    return tiles


def ascii_mask(w, h, tone, alpha):
    cell_w = max(1, int(round(w / ASCII_COLS)))
    cell_h = max(1, int(round(cell_w / 0.6)))
    gcols, grows = int(np.ceil(w / cell_w)), int(np.ceil(h / cell_h))
    tone_g = np.asarray(
        Image.fromarray(tone, mode="F").resize((gcols, grows), Image.BOX), dtype=np.float32
    )
    alpha_g = np.asarray(
        Image.fromarray(alpha, mode="F").resize((gcols, grows), Image.BOX), dtype=np.float32
    )
    tiles = glyph_tiles(cell_w, cell_h)
    ramp = len(ASCII_GLYPHS) - 1
    mask = np.zeros((h, w), dtype=np.float32)
    for gy in range(grows):
        for gx in range(gcols):
            a = float(alpha_g[gy, gx])
            if a < 0.35:
                continue
            t = float(np.clip(tone_g[gy, gx], 0.0, 1.0))
            idx = int(np.clip(round(t * ramp), 0, ramp))
            strength = (0.55 + 0.45 * (1.0 - t)) * float(smoothstep(0.35, 0.65, a))
            tile = tiles[idx]
            th_, tw_ = tile.shape
            x0, y0 = gx * cell_w, gy * cell_h
            x1, y1 = min(w, x0 + tw_), min(h, y0 + th_)
            mask[y0:y1, x0:x1] = np.maximum(
                mask[y0:y1, x0:x1], tile[: y1 - y0, : x1 - x0] * strength
            )
    return mask


def render(src, dst, cell, paper, rim):
    im = Image.open(src).convert("RGBA")
    arr = np.asarray(im, dtype=np.float32) / 255.0
    h, w, _ = arr.shape
    cols, rows = int(np.ceil(w / cell)), int(np.ceil(h / cell))
    # The shader samples the image through a mipmap at the cell's own LOD, so
    # each cell's tone is the box average of its source block (RGB and alpha
    # averaged separately, as WebGL's non-premultiplied mipmap does), not a
    # point sample that would alias the drawing's own halftone.
    small = np.asarray(im.resize((cols, rows), Image.BOX), dtype=np.float32) / 255.0
    base = small[..., :3] * small[..., 3:4]
    lum = base @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    tone = np.clip((lum - 0.5) * CONTRAST + 0.5 + BRIGHTNESS, 0.0, 1.0) ** 1.15

    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    cell_x = np.floor(xx / cell).astype(int)
    cell_y = np.floor(yy / cell).astype(int)
    local_x = (xx / cell) - cell_x - 0.5
    local_y = (yy / cell) - cell_y - 0.5
    t = tone[cell_y, cell_x]
    radius = np.minimum(MAX_REACH, np.sqrt(np.maximum(t, 0.0) / np.pi))
    w_edge = 0.9 / cell
    d = np.sqrt(local_x * local_x + local_y * local_y)
    coverage = (
        (1.0 - smoothstep(radius - w_edge, radius + w_edge, d))
        * np.clip(radius / (w_edge * 2.0), 0.0, 1.0)
        * smoothstep(0.0, 0.03, t)
    )

    safe = np.maximum(radius, 0.0001)
    n = np.stack([np.clip(local_x / safe, -1.0, 1.0), np.clip(local_y / safe, -1.0, 1.0)], axis=-1)
    n = np.where((radius > 0.0001)[..., None], n, 0.0)
    z = np.sqrt(np.maximum(0.0, 1.0 - (n[..., 0] ** 2 + n[..., 1] ** 2)))
    normal = np.stack([n[..., 0], n[..., 1], z], axis=-1)
    key_dir = np.array([-0.45, -0.52, 0.72], dtype=np.float32); key_dir /= np.linalg.norm(key_dir)
    glint_dir = np.array([-0.34, -0.42, 0.84], dtype=np.float32); glint_dir /= np.linalg.norm(glint_dir)
    key = np.clip(normal @ key_dir, 0.0, 1.0)
    shade = (0.5 + 0.5 * key) ** 1.3
    body = paper * BODY_DEEP * (1.0 - shade[..., None]) + paper * shade[..., None]
    glint = np.clip(normal @ glint_dir, 0.0, 1.0) ** 5.0
    ball = np.clip(body * (1.0 - (glint * GLINT_GAIN)[..., None]) + rim * (glint * GLINT_GAIN)[..., None], 0.0, 1.0)

    # The glyph screen sits under the beads, printed in the page hue wherever
    # the bead screen leaves room — the shader's ballLayer + asciiLayer * (1 - coverage).
    glyph = ascii_mask(w, h, tone, small[..., 3]) * (1.0 - coverage)
    out_a = np.clip(coverage + glyph, 0.0, 1.0)
    premul = ball * coverage[..., None] + paper * glyph[..., None]
    rgb = np.clip(premul / np.maximum(out_a, 1e-6)[..., None], 0.0, 1.0)

    rgba = np.concatenate([rgb, out_a[..., None]], axis=-1)
    out = Image.fromarray((rgba * 255.0 + 0.5).astype(np.uint8), "RGBA")
    out.save(dst, "WEBP", quality=80, method=6, alpha_quality=60)
    print("wrote", dst.name, dst.stat().st_size, "bytes", out.size, "cell", cell)


for src, pattern, cell in RUNGS:
    for theme, (paper, rim) in THEMES.items():
        render(ROOT / "public/portrait" / src, OUT / pattern.format(theme=theme), cell, paper, rim)
