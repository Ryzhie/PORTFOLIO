"""Shared geometry for the RYZHE display face.

`CX`/`CY` are the face's single cut angle for terminals; `CCX`/`CCY` are the
larger cut used on the outside corners of closed forms. Both are the same
15°: 14/52 and 44/164.
"""

UPM = 1000
CAP = 700
XH = 500
ASC = 780
DESC = -220

CX, CY = 14.0, 52.0
CCX, CCY = 44.0, 164.0

CAPW = 130.0
LOWW = 118.0


def chamfer(x0, y0, x1, y1, cx=CX, cy=CY, tl=True, tr=True, bl=True, br=True):
    """A rectangle whose selected corners are cut at the face's angle.

    Counter-clockwise from the bottom-left. A cut corner contributes the two
    points that replace it, so the slice runs at `cy` up over `cx` across —
    the face's one angle.
    """
    pts = []
    pts += [(x0, y0 + cy), (x0 + cx, y0)] if bl else [(x0, y0)]
    pts += [(x1 - cx, y0), (x1, y0 + cy)] if br else [(x1, y0)]
    pts += [(x1, y1 - cy), (x1 - cx, y1)] if tr else [(x1, y1)]
    pts += [(x0 + cx, y1), (x0, y1 - cy)] if tl else [(x0, y1)]
    return pts


def band(p1, p2, w):
    """A thick segment: a parallelogram centred on p1→p2, flat ends."""
    (ax, ay), (bx, by) = p1, p2
    dx, dy = bx - ax, by - ay
    n = (dx * dx + dy * dy) ** 0.5
    nx, ny = -dy / n * w / 2.0, dx / n * w / 2.0
    return [
        (ax + nx, ay + ny),
        (bx + nx, by + ny),
        (bx - nx, by - ny),
        (ax - nx, ay - ny),
    ]


def flush_band(p1, p2, w):
    """A diagonal stroke whose ends sit exactly on the lines p1.y and p2.y.

    A plain band's corners overshoot a horizontal terminal by (w/2)·|cos θ|,
    which reads as a spike above the cap line. Insetting each end by that much
    along the stroke puts the corner back on the line.
    """
    (ax, ay), (bx, by) = p1, p2
    dx, dy = bx - ax, by - ay
    L = (dx * dx + dy * dy) ** 0.5
    ux, uy = dx / L, dy / L
    t = (w / 2.0) * abs(ux) / abs(uy) if abs(uy) > 1e-6 else 0.0
    return band((ax + ux * t, ay + uy * t), (bx - ux * t, by - uy * t), w)


def poly(*pts):
    return list(pts)


def box(x0, y0, x1, y1):
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
