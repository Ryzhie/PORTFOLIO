#!/usr/bin/env python3
"""Render the blue-ball portrait posters from the head cutout.

The live field draws one shaded sphere per cell in the fragment shader. This
script reproduces that screen at build time so the still poster (no JS, no
WebGL2, reduced motion) is the same blue-ball image rather than the greyscale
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
from PIL import Image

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


def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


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

    rgba = np.concatenate([np.clip(ball, 0, 1), np.clip(coverage, 0, 1)[..., None]], axis=-1)
    out = Image.fromarray((rgba * 255.0 + 0.5).astype(np.uint8), "RGBA")
    out.save(dst, "WEBP", quality=80, method=6, alpha_quality=60)
    print("wrote", dst.name, dst.stat().st_size, "bytes", out.size, "cell", cell)


for src, pattern, cell in RUNGS:
    for theme, (paper, rim) in THEMES.items():
        render(ROOT / "public/portrait" / src, OUT / pattern.format(theme=theme), cell, paper, rim)
