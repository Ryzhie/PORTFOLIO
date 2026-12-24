#!/usr/bin/env python3
"""Cut the head out of the portrait drawing as a transparent plate.

The drawing (`recolour-*.webp`) carries a silhouette with the T-shirt running to
the bottom edge. The hero wants the head and neck only, so the shoulders are
feathered into the ground instead of ending on a hard crop: the alpha is kept
above the neck and dissolved between two fractions of the frame. Nothing of the
drawing changes — same face, same pixels — only where it stops being opaque.

Run from the repo root:

    python3 scripts/portrait-head.py
"""
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public/portrait"

RUNGS = [
    ("recolour-1600.webp", "head-1600.webp"),
    ("recolour-800.webp", "head-800.webp"),
]

# Fractions of the frame height: full opacity down to the neck, gone by the
# chest. The face sits in the top 0.6 at every rung, so the dissolve never
# touches it.
HOLD = 0.615
GONE = 0.80


def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def cut(src, dst):
    im = Image.open(src).convert("RGBA")
    arr = np.asarray(im, dtype=np.float32) / 255.0
    h = arr.shape[0]
    y = (np.arange(h, dtype=np.float32) + 0.5) / h
    fade = 1.0 - smoothstep(HOLD, GONE, y)
    arr[..., 3] *= fade[:, None]
    out = Image.fromarray((np.clip(arr, 0.0, 1.0) * 255.0 + 0.5).astype(np.uint8), "RGBA")
    out.save(dst, "WEBP", quality=88, method=6)
    print("wrote", dst.name, dst.stat().st_size, "bytes", out.size)


for src, dst in RUNGS:
    cut(ROOT / "public/portrait" / src, OUT / dst)
