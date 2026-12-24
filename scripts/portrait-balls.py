#!/usr/bin/env python3
"""Render the blue-ball portrait posters from the drawing.

The live field draws one shaded sphere per cell in the fragment shader. This
script reproduces that screen at build time so the still poster (no JS, no
WebGL2, reduced motion) is the same blue-ball image rather than the greyscale
drawing. The cell pitch matches the shader's 3 CSS px on a desktop plate and
2 CSS px on a phone plate: 5px cells on the 1600px desktop rung (~2.9 CSS px at
the 928px hero plate) and 4px cells on the 800px phone rung (~1.95 CSS px at a
390px plate). Both themes get their own rung so the poster carries the same
cobalt the live field reads from --hue-home and --portrait-hi. Run from the
repo root:

    python3 scripts/portrait-balls.py
"""
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public/portrait"
CONTRAST = 1.05
BRIGHTNESS = 0.0

THEMES = {
    "": (np.array([0x54, 0xA7, 0xD0], dtype=np.float32) / 255.0,
         np.array([0xBF, 0xE0, 0xFF], dtype=np.float32) / 255.0),
    "paper-": (np.array([0x1D, 0x6B, 0x85], dtype=np.float32) / 255.0,
               np.array([0x8F, 0xB8, 0xFF], dtype=np.float32) / 255.0),
}

RUNGS = [
    ("recolour-1600.webp", "balls-{theme}1600.webp", 5),
    ("recolour-800.webp", "balls-{theme}800.webp", 4),
]


def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def render(src, dst, cell, paper, rim):
    im = Image.open(src).convert("RGBA")
    arr = np.asarray(im, dtype=np.float32) / 255.0
    h, w, _ = arr.shape
    cols, rows = (w + cell - 1) // cell, (h + cell - 1) // cell
    cx = (np.arange(cols) + 0.5) * cell
    cy = (np.arange(rows) + 0.5) * cell
    ix = np.clip(cx.astype(int), 0, w - 1)
    iy = np.clip(cy.astype(int), 0, h - 1)
    s = arr[iy[:, None], ix[None, :], :]
    base = s[..., :3] * s[..., 3:4]
    lum = base @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    tone = np.clip((lum - 0.5) * CONTRAST + 0.5 + BRIGHTNESS, 0.0, 1.0) ** 1.15

    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    cell_x = np.floor(xx / cell).astype(int)
    cell_y = np.floor(yy / cell).astype(int)
    local_x = (xx / cell) - cell_x - 0.5
    local_y = (yy / cell) - cell_y - 0.5
    t = tone[cell_y, cell_x]
    radius = np.where(t < 0.785, np.sqrt(np.maximum(t, 0.0) / np.pi), 0.5)
    w = 0.75 / cell
    d = np.sqrt(local_x * local_x + local_y * local_y)
    coverage = (
        (1.0 - smoothstep(radius - w, radius + w, d))
        * np.clip(radius / (w * 2.0), 0.0, 1.0)
        * smoothstep(0.0, 0.02, t)
    )

    safe = np.maximum(radius, 0.0001)
    n = np.stack([np.clip(local_x / safe, -1.0, 1.0), np.clip(local_y / safe, -1.0, 1.0)], axis=-1)
    n = np.where((radius > 0.0001)[..., None], n, 0.0)
    z = np.sqrt(np.maximum(0.0, 1.0 - (n[..., 0] ** 2 + n[..., 1] ** 2)))
    normal = np.stack([n[..., 0], n[..., 1], z], axis=-1)
    light = np.array([-0.5, -0.62, 0.7], dtype=np.float32); light /= np.linalg.norm(light)
    spec_dir = np.array([-0.38, -0.48, 0.8], dtype=np.float32); spec_dir /= np.linalg.norm(spec_dir)
    diffuse = np.maximum(0.0, normal @ light)
    spec = np.maximum(0.0, normal @ spec_dir) ** 12.0
    fresnel = (1.0 - z) ** 2.0
    mid = paper * (1.0 - 0.15) + rim * 0.15
    mixv = (0.55 + 0.45 * diffuse)[..., None]
    ball = (paper * 0.88)[None, None, :] * (1.0 - mixv) + mid[None, None, :] * mixv
    ball = ball + rim[None, None, :] * (spec * 1.5)[..., None]
    ball = ball + rim[None, None, :] * (fresnel * 0.18)[..., None]
    ball = np.clip(ball, 0.0, 1.0)

    rgba = np.concatenate([np.clip(ball, 0, 1), np.clip(coverage, 0, 1)[..., None]], axis=-1)
    out = Image.fromarray((rgba * 255.0 + 0.5).astype(np.uint8), "RGBA")
    out.save(dst, "WEBP", quality=80, method=6)
    print("wrote", dst.name, dst.stat().st_size, "bytes", out.size, "cell", cell)


for src, pattern, cell in RUNGS:
    for theme, (paper, rim) in THEMES.items():
        render(ROOT / "public/portrait" / src, OUT / pattern.format(theme=theme), cell, paper, rim)
