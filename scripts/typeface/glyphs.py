"""RYZHE Display — the glyph set, drawn as contours.

The face carries exactly two structural rules, and they are the whole idea:

  1. **Letters that turn are cut at 15°.** Every outside corner of a closed
     form (O D C G Q U B P R S, and the bowls of a b d g p q o c e s n h m r)
     is sliced by one angle — 44 across, 164 up. Counters stay square, so the
     cut lives on the outside and the inside stays machined and open.
  2. **Letters that end, end flat.** Stems stop square on the cap line and the
     baseline. No terminal is softened, so the only soft-looking thing in the
     face is a corner, never an edge.

The signature is the Z: its diagonal is the site mark's slash, drawn heavier
than every other stroke and overshooting both arms.

Coordinates are on a 1000-unit grid: cap 700, x-height 500, descender -220.
Overlaps are deliberate — TrueType fills by nonzero winding, so boxes that
share an edge union cleanly; counters are the same shapes wound the other way.
"""

from geometry import CX, CY, CAP, XH, ASC, DESC, chamfer, band, flush_band, box, poly
from geometry import CCX, CCY

# Cap box and lowercase box. Advances are computed from the drawing itself in
# build.py, so nothing here has to guess at sidebearings.
L, R = 60.0, 560.0
l_, r_ = 55.0, 470.0


def G(adv, *contours):
    """A glyph: an advance hint and its contours; `hole(...)` subtracts."""
    return {"adv": adv, "contours": list(contours)}


def hole(pts):
    return ("hole", pts)


def cut(x0, y0, x1, y1, **kw):
    """A closed form with the face's 15° cut on its outside corners.

    A short bar cannot carry the full 164-unit slice without folding through
    itself, so the cut scales down with the form.
    """
    cy = min(CCY, abs(y1 - y0) * 0.42)
    return chamfer(x0, y0, x1, y1, cx=cy * CCX / CCY, cy=cy, **kw)


def diag(p1, p2, w):
    """A diagonal stroke, flush with the cap line and the baseline."""
    return flush_band(p1, p2, w)


GLYPHS = {}

# ── caps ────────────────────────────────────────────────────────────────────
GLYPHS["A"] = G(
    620,
    diag((135, 0), (320, CAP), 130),
    diag((505, 0), (320, CAP), 130),
    box(268, 606, 372, CAP),                # the apex, filled flat
    box(122, 208, 508, 322),
)
GLYPHS["B"] = G(
    620,
    box(L, 0, L + 130, CAP),
    cut(L + 110, 330, 552, CAP, tl=False, bl=False, br=False),
    hole(chamfer(252, 424, 480, 638, tl=False, tr=False, bl=False, br=False)),
    cut(L + 110, 0, 560, 344, tl=False, bl=False),
    hole(chamfer(252, 68, 490, 286, tl=False, tr=False, bl=False, br=False)),
)
GLYPHS["C"] = G(
    612,
    poly(
        (104, CAP), (516, CAP), (560, CAP - CCY), (560, 548),
        (300, 548), (300, 152), (560, 152), (560, CCY),
        (516, 0), (104, 0), (60, CCY), (60, CAP - CCY),
    ),
)
GLYPHS["D"] = G(
    620,
    cut(L, 0, R, CAP, tl=False, bl=False),
    hole(chamfer(212, 128, 462, 572)),
)
GLYPHS["E"] = G(
    580,
    box(L, 0, L + 130, CAP),
    box(L, CAP - 118, 548, CAP),
    box(L, 296, 468, 404),
    box(L, 0, 548, 118),
)
GLYPHS["F"] = G(
    556,
    box(L, 0, L + 130, CAP),
    box(L, CAP - 118, 530, CAP),
    box(L, 296, 458, 404),
)
GLYPHS["G"] = G(
    622,
    poly(
        (104, CAP), (516, CAP), (560, CAP - CCY), (560, 468),
        (352, 468), (352, 344), (560, 344), (560, CCY),
        (516, 0), (104, 0), (60, CCY), (60, CAP - CCY),
    ),
)
GLYPHS["H"] = G(
    616,
    box(L, 0, L + 130, CAP),
    box(R - 130, 0, R, CAP),
    box(L, 296, R, 404),
)
GLYPHS["I"] = G(424, box(147, 0, 277, CAP))
GLYPHS["J"] = G(
    560,
    box(R - 130, 130, R, CAP),
    cut(150, 0, R, 145),
    box(150, 0, 268, 238),
)
GLYPHS["K"] = G(
    600,
    box(L, 0, L + 130, CAP),
    diag((172, 318), (516, CAP), 120),
    diag((180, 344), (532, 0), 120),
)
GLYPHS["L"] = G(548, box(L, 0, L + 130, CAP), box(L, 0, 520, 118))
GLYPHS["M"] = G(
    716,
    box(L, 0, L + 130, CAP),
    box(526, 0, 656, CAP),
    diag((140, CAP), (330, 0), 126),
    diag((576, CAP), (386, 0), 126),
)
GLYPHS["N"] = G(
    648,
    box(L, 0, L + 130, CAP),
    box(458, 0, 588, CAP),
    diag((140, CAP), (508, 0), 130),
)
GLYPHS["O"] = G(
    640,
    cut(L, 0, R + 20, CAP),
    hole(chamfer(210, 160, 430, 540)),
)
GLYPHS["P"] = G(
    598,
    box(L, 0, L + 130, CAP),
    cut(L + 108, 328, 536, CAP, tl=False, bl=False),
    hole(chamfer(250, 390, 468, 630)),
)
GLYPHS["Q"] = G(
    640,
    cut(L, 0, R + 20, CAP),
    hole(chamfer(210, 160, 430, 540)),
    band((430, 140), (600, -58), 92),
)
GLYPHS["R"] = G(
    606,
    box(L, 0, L + 130, CAP),
    cut(L + 108, 328, 536, CAP, tl=False, bl=False),
    hole(chamfer(250, 390, 468, 630)),
    diag((284, 306), (566, 0), 120),
)
GLYPHS["S"] = G(
    596,
    box(150, 546, R, CAP),                  # top arm, rightwards
    box(L, 380, 190, 566),                  # its shoulder, down the left
    band((166, 424), (500, 248), 130),      # spine, down to the right
    box(430, 134, R, 292),                  # shoulder, down the right
    box(L, 0, 470, 154),                    # bottom arm, leftwards
)
GLYPHS["T"] = G(
    586,
    box(L, CAP - 118, R, CAP),
    box(226, 0, 356, CAP),
)
GLYPHS["U"] = G(
    612,
    box(L, 160, L + 130, CAP),
    box(R - 130, 160, R, CAP),
    cut(L, 0, R, 175),
)
GLYPHS["V"] = G(
    612,
    diag((133, CAP), (310, 0), 130),
    diag((487, CAP), (310, 0), 130),
)
GLYPHS["W"] = G(
    736,
    diag((122, CAP), (232, 0), 122),
    diag((232, 0), (342, CAP), 122),
    diag((342, CAP), (452, 0), 122),
    diag((452, 0), (562, CAP), 122),
)
GLYPHS["X"] = G(
    610,
    diag((108, CAP), (504, 0), 128),
    diag((504, CAP), (108, 0), 128),
)
GLYPHS["Y"] = G(
    610,
    diag((106, CAP), (310, 336), 128),
    diag((514, CAP), (310, 336), 128),
    box(245, 0, 375, 372),
)
GLYPHS["Z"] = G(
    # The signature: the diagonal is the mark's slash. It is heavier than any
    # other stroke in the face and overshoots both arms.
    620,
    box(L, CAP - 118, R, CAP),
    box(L, 0, R, 118),
    band((534, CAP + 26), (86, -26), 150),
)

# ── lowercase ───────────────────────────────────────────────────────────────
GLYPHS["a"] = G(
    540,
    cut(49, 0, 402, XH),
    hole(chamfer(117, 88, 330, 412)),
    box(348, 0, 466, XH),
)
GLYPHS["b"] = G(
    556,
    box(l_, 0, l_ + 118, ASC),
    cut(l_ + 108, 0, 480, XH),
    hole(chamfer(232, 88, 416, 412)),
)
GLYPHS["c"] = G(
    520,
    poly(
        (86, XH), (436, XH), (470, XH - CY), (470, 392),
        (250, 392), (250, 118), (470, 118), (470, CY),
        (436, 0), (86, 0), (55, CY), (55, XH - CY),
    ),
)
GLYPHS["d"] = G(
    556,
    box(342, 0, 460, ASC),
    cut(40, 0, 352, XH),
    hole(chamfer(108, 88, 300, 412)),
)
GLYPHS["e"] = G(
    532,
    poly(
        (86, XH), (436, XH), (470, XH - CY), (470, 300),
        (140, 300), (140, 118), (470, 118), (470, CY),
        (436, 0), (86, 0), (55, CY), (55, XH - CY),
    ),
)
GLYPHS["f"] = G(
    386,
    box(104, 0, 222, ASC),
    box(104, ASC - 118, 390, ASC),
    box(58, 398, 342, 506),
)
GLYPHS["g"] = G(
    556,
    cut(40, 0, 352, XH),
    hole(chamfer(108, 88, 300, 412)),
    box(342, DESC, 460, XH),
    cut(160, DESC, 460, DESC + 118),
)
GLYPHS["h"] = G(
    552,
    box(l_, 0, l_ + 118, ASC),
    box(342, 0, 460, XH),
    box(l_, XH - 118, 460, XH),
)
GLYPHS["i"] = G(286, box(158, 0, 276, XH), box(158, 604, 276, 722))
GLYPHS["j"] = G(
    286,
    box(282, DESC, 400, XH),
    box(282, 604, 400, 722),
    cut(120, DESC, 400, DESC + 112),
)
GLYPHS["k"] = G(
    536,
    box(l_, 0, l_ + 118, ASC),
    band((132, 296), (440, XH), 110),
    band((140, 272), (452, 0), 110),
)
GLYPHS["l"] = G(272, box(160, 0, 278, ASC))
GLYPHS["m"] = G(
    824,
    box(l_, 0, l_ + 118, XH),
    box(330, 0, 448, XH),
    box(596, 0, 714, XH),
    box(l_, XH - 118, 448, XH),
    box(330, XH - 118, 714, XH),
)
GLYPHS["n"] = G(
    552,
    box(l_, 0, l_ + 118, XH),
    box(342, 0, 460, XH),
    box(l_, XH - 118, 460, XH),
)
GLYPHS["o"] = G(
    540,
    cut(49, 0, 470, XH),
    hole(chamfer(117, 88, 402, 412)),
)
GLYPHS["p"] = G(
    556,
    box(l_, DESC, l_ + 118, XH),
    cut(l_ + 108, 0, 480, XH),
    hole(chamfer(232, 88, 416, 412)),
)
GLYPHS["q"] = G(
    556,
    box(342, DESC, 460, XH),
    cut(40, 0, 352, XH),
    hole(chamfer(108, 88, 300, 412)),
)
GLYPHS["r"] = G(
    400,
    box(l_, 0, l_ + 118, XH),
    box(l_, XH - 118, 390, XH),
)
GLYPHS["s"] = G(
    512,
    box(120, XH - 128, r_, XH),             # top arm
    box(55, 246, 196, XH - 118),            # shoulder, down the left
    band((140, 292), (420, 174), 116),      # spine, down to the right
    box(354, 86, r_, 202),                  # shoulder, down the right
    box(55, 0, 412, 128),                   # bottom arm
)
GLYPHS["t"] = G(
    382,
    box(104, 0, 222, 664),
    box(52, 366, 358, 474),
)
GLYPHS["u"] = G(
    552,
    box(l_, 130, l_ + 118, XH),
    box(342, 130, 460, XH),
    cut(l_, 0, 460, 142),
)
GLYPHS["v"] = G(
    514,
    diag((96, XH), (262, 0), 118),
    diag((428, XH), (262, 0), 118),
)
GLYPHS["w"] = G(
    660,
    diag((92, XH), (186, 0), 110),
    diag((186, 0), (280, XH), 110),
    diag((280, XH), (374, 0), 110),
    diag((374, 0), (468, XH), 110),
)
GLYPHS["x"] = G(
    516,
    diag((86, XH), (434, 0), 118),
    diag((434, XH), (86, 0), 118),
)
GLYPHS["y"] = G(
    516,
    diag((94, XH), (290, 52), 118),
    diag((426, XH), (290, 52), 118),
    diag((302, 84), (176, DESC), 118),
)
GLYPHS["z"] = G(
    516,
    box(55, XH - 118, r_, XH),
    box(55, 0, r_, 118),
    band((438, XH + 12), (86, -12), 134),
)

# ── figures (one advance for all of them, so tabular-nums is honest) ────────
DIGADV = 620.0
GLYPHS["0"] = G(
    DIGADV,
    cut(L, 0, R, CAP),
    hole(chamfer(210, 160, 430, 540)),
)
GLYPHS["1"] = G(
    DIGADV,
    box(226, 0, 356, CAP),
    box(120, 0, 452, 118),
    band((214, CAP - 8), (134, 562), 118),
)
GLYPHS["2"] = G(
    DIGADV,
    box(L, CAP - 148, 470, CAP),          # top arm
    box(L, 540, 168, CAP),                # its left lip: a shoulder, not a bar
    box(360, 470, 470, CAP),              # the shoulder drops
    band((420, 526), (236, 148), 132),    # the diagonal
    box(L, 0, R, 148),                    # foot
)
GLYPHS["3"] = G(
    DIGADV,
    cut(L, CAP - 150, R, CAP, bl=False),
    box(232, 296, 540, 404),
    cut(L, 0, R, 150, tr=False),
    box(424, 150, 552, 296),
    box(424, 404, 552, CAP - 150),
)
GLYPHS["4"] = G(
    DIGADV,
    diag((430, CAP), (128, 208), 132),
    box(L, 206, R, 318),
    box(430, 0, 560, CAP),
)
GLYPHS["5"] = G(
    DIGADV,
    box(L, CAP - 118, R, CAP),
    box(L, 382, L + 130, CAP),
    box(L, 382, 540, 490),
    box(424, 130, 552, 400),
    cut(L, 0, R, 130, tr=False),
)
GLYPHS["6"] = G(
    DIGADV,
    cut(L, 0, 500, 400),
    hole(chamfer(206, 92, 434, 312)),
    box(L, 0, L + 130, 580),
    box(L, 552, 470, CAP),
    box(382, 470, 490, 620),
)
GLYPHS["7"] = G(
    DIGADV,
    box(L, CAP - 118, R, CAP),
    diag((516, CAP), (256, 0), 132),
)
GLYPHS["8"] = G(
    DIGADV,
    cut(L, 352, R, CAP, bl=False, br=False),
    hole(chamfer(204, 424, 436, 628)),
    cut(L, 0, R, 360, tl=False, tr=False),
    hole(chamfer(204, 72, 436, 276)),
)
GLYPHS["9"] = G(
    DIGADV,
    cut(120, 300, R, CAP),
    hole(chamfer(186, 388, 414, 608)),
    box(R - 130, 120, R, CAP),
    box(150, 0, R, 148),
    box(130, 200, 238, 300),
)

# ── punctuation ─────────────────────────────────────────────────────────────
GLYPHS["."] = G(286, box(160, 0, 276, 116))
GLYPHS[","] = G(286, box(160, 0, 276, 116), band((240, 16), (188, -146), 92))
GLYPHS[":"] = G(286, box(160, 0, 276, 116), box(160, 356, 276, 472))
GLYPHS[";"] = G(
    286,
    box(160, 0, 276, 116),
    band((240, 16), (188, -146), 92),
    box(160, 356, 276, 472),
)
GLYPHS["'"] = G(246, box(112, 508, 208, CAP))
GLYPHS['"'] = G(348, box(76, 508, 172, CAP), box(204, 508, 300, CAP))
GLYPHS["?"] = G(
    556,
    box(L, CAP - 148, R, CAP),
    band((496, 590), (366, 386), 132),
    box(300, 168, 432, 432),
    box(300, 0, 432, 116),
)
GLYPHS["!"] = G(286, box(160, 168, 276, CAP), box(160, 0, 276, 116))
GLYPHS["/"] = G(514, band((66, -56), (452, CAP + 56), 118))
GLYPHS["–"] = G(546, box(60, 292, 486, 400))
GLYPHS["—"] = G(690, box(45, 292, 645, 400))
GLYPHS["("] = G(
    300,
    poly((220, CAP + 40), (120, CAP + 40), (56, 500), (56, 200), (120, -40), (220, -40),
         (150, 170), (150, 530)),
)
GLYPHS[")"] = G(
    300,
    poly((80, CAP + 40), (180, CAP + 40), (244, 500), (244, 200), (180, -40), (80, -40),
         (150, 170), (150, 530)),
)
GLYPHS["&"] = G(
    618,
    cut(240, 420, 500, CAP),
    hole(chamfer(296, 476, 444, 644)),
    band((428, 442), (156, 30), 118),
    box(140, 0, 420, 122),
    band((366, 176), (546, 316), 110),
)
GLYPHS["+"] = G(608, box(152, 300, 456, 404), box(252, 196, 356, 508))
GLYPHS["×"] = G(
    608,
    band((206, 402), (414, 194), 94),
    band((414, 402), (206, 194), 94),
)
GLYPHS["°"] = G(
    330,
    chamfer(120, 500, 282, 662, cx=22, cy=82),
    hole(chamfer(172, 552, 230, 610, tl=False, tr=False, bl=False, br=False)),
)
GLYPHS[" "] = G(280)
