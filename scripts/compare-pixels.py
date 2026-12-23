#!/usr/bin/env python3
"""compare-pixels.py — diff two pixel-diff runs (before vs after).

Both runs hide every <canvas> before capture, so any differing pixel outside
a canvas is font-attributable. The bar: zero unexplained differences.

usage: compare-pixels.py <pixels-root> <tagA> <tagB>
"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageChops

root = Path(sys.argv[1])
a_tag, b_tag = sys.argv[2], sys.argv[3]

a_manifest = json.loads((root / a_tag / "manifest.json").read_text())
b_files = {m["file"]: m for m in json.loads((root / b_tag / "manifest.json").read_text())}

total_diff, shots, misses = 0, 0, []
worst = []
for m in a_manifest:
    f = m["file"]
    pa = root / a_tag / f
    pb = root / b_tag / f
    if f not in b_files or not pb.exists():
        misses.append(f); continue
    A = Image.open(pa).convert("RGB")
    B = Image.open(pb).convert("RGB")
    if A.size != B.size:
        misses.append(f"{f} size {A.size} vs {B.size}"); continue
    D = np.array(ImageChops.difference(A, B)).sum(axis=2)
    nz = int((D > 0).sum())
    shots += 1
    total_diff += nz
    if nz:
        ys, xs = np.where(D > 0)
        regions = []
        # cluster rows into bands
        bands = []
        prev = None
        for y in sorted(set(ys.tolist())):
            if prev is None or y - prev > 24:
                bands.append([y, y])
            else:
                bands[-1][1] = y
            prev = y
        worst.append((f, nz, int(D.max()), bands[:6]))

print(f"shots compared: {shots}, files missing/mismatched: {len(misses)}")
for w in misses: print("  MISSING:", w)
print(f"total differing pixels: {total_diff}")
if not worst:
    print("IDENTICAL: every shot matches pixel for pixel")
for f, nz, mx, bands in sorted(worst, key=lambda w: -w[1])[:20]:
    print(f"  {f}: {nz} px differ (max delta {mx}), row bands {bands}")
