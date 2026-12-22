#!/usr/bin/env python3
"""
library-covers — fetch the /library shelf's cover plates, once, into the repo.

Rishi's covers come from Open Library (covers.openlibrary.org), the free
covers service. For every note in `vault/library/` this script:

  1. resolves the book through the Open Library search API (title + author,
     scored: title match, author match, edition closest to the work's own
     first publication, cover available),
  2. downloads the first edition cover that actually resolves, walking the
     record's ISBNs (13-digit 978- first) and falling back to the cover id,
  3. re-encodes it to WebP at public/library/<slug>.webp,
  4. extracts the cover's dominant colour (lightness clamped so the band is
     visible on both site themes) for the spine treatment,
  5. prints the provenance — slug, edition, ISBN, source URL, bytes, colour —
     for the vault entries to carry, so the provenance lives in the repo.

The covers are committed assets: the site never calls Open Library at render
time, and a book without a cover keeps its typographic spine. Run:

    python3 scripts/library-covers.py
"""
import colorsys
import io
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
VAULT = ROOT / "vault" / "library"
OUT = ROOT / "public" / "library"
SEARCH = "https://openlibrary.org/search.json"
COVERS = "https://covers.openlibrary.org"

# The work's own first publication, used to prefer real editions over
# print-on-demand reprints. These are facts about famous works, not guesses.
BOOKS = [
    ("feynman-lectures-on-physics", "The Feynman Lectures on Physics", "Richard Feynman", 1964),
    ("godel-escher-bach", "Gödel, Escher, Bach", "Douglas Hofstadter", 1979),
    ("frankenstein", "Frankenstein", "Mary Shelley", 1818),
    ("the-time-machine", "The Time Machine", "H.G. Wells", 1895),
    ("1984", "1984", "George Orwell", 1949),
    ("metamorphosis", "Metamorphosis", "Franz Kafka", 1915),
    ("crime-and-punishment", "Crime and Punishment", "Fyodor Dostoevsky", 1866),
    ("the-da-vinci-code", "The Da Vinci Code", "Dan Brown", 2003),
    ("the-old-man-and-the-sea", "The Old Man and the Sea", "Ernest Hemingway", 1952),
    ("a-series-of-unfortunate-events", "A Series of Unfortunate Events", "Lemony Snicket", 1999),
]

MAX_WIDTH = 400
WEBP_QUALITY = 82
UA = "ryzhe-site-library-covers/1.0 (personal site build script)"

# Editions picked by eye from the editions the API returned (resolver picks
# first, these override it). Each was downloaded and checked before the shelf
# shipped: the resolver's raw top hits were a Volume-III-only Feynman, a
# Turkish GEB, a French Frankenstein, a Signet-less 1984, an audiobook Da
# Vinci Code, a Spanish Old Man and the Sea and a near-black Crime and
# Punishment slab. The override names the ISBN actually on the shelf.
OVERRIDES = {
    "feynman-lectures-on-physics": "9780805390452",
    "godel-escher-bach": "9780465026562",
    "frankenstein": "9780141439471",
    "the-time-machine": "9780141439976",
    "1984": "9780451524935",
    "metamorphosis": "9780553213690",
    "crime-and-punishment": "9780679734505",
    "the-da-vinci-code": "9780552159715",
    "the-old-man-and-the-sea": "9780684801223",
    "a-series-of-unfortunate-events": "9780062796141",
}


def get_json(url: str):
    request = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(request, timeout=30) as response:
        return json.loads(response.read().decode("utf-8"))


def get_bytes(url: str) -> bytes | None:
    request = urllib.request.Request(url, headers={"User-Agent": UA})
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            return response.read()
    except Exception:
        return None


def words(text: str) -> set[str]:
    return set(re.findall(r"[a-z0-9]+", text.lower()))


def pick_edition(title: str, author: str, year: int) -> dict | None:
    query = urllib.parse.urlencode(
        {
            "title": title,
            "author": author,
            "fields": "key,title,author_name,cover_i,isbn,first_publish_year",
            "limit": "20",
        }
    )
    try:
        data = get_json(f"{SEARCH}?{query}")
    except Exception as error:
        print(f"  search failed: {error}", file=sys.stderr)
        return None
    author_words = words(author)
    title_words = words(title)
    best = None
    best_score = -1e9
    for doc in data.get("docs", []):
        if not doc.get("cover_i") and not doc.get("isbn"):
            continue
        doc_title_words = words(doc.get("title", ""))
        overlap = len(title_words & doc_title_words) / max(1, len(title_words))
        names = {w.lower() for name in doc.get("author_name", []) for w in words(name)}
        author_hit = len(author_words & names) > 0
        drift = abs(doc.get("first_publish_year", year) - year)
        score = overlap * 100 - (0 if author_hit else 1000) - min(drift, 120) / 2
        if score > best_score:
            best, best_score = doc, score
    return best


def ordered_isbns(doc: dict) -> list[str]:
    seen: list[str] = []
    for isbn in doc.get("isbn", []):
        clean = isbn.replace("-", "")
        if clean not in seen:
            seen.append(clean)
    prefer13 = [i for i in seen if len(i) == 13 and i.startswith("978")]
    prefer10 = [i for i in seen if len(i) == 10]
    rest = [i for i in seen if i not in prefer13 and i not in prefer10]
    return prefer13 + prefer10 + rest


def cover_of(slug: str, doc: dict) -> tuple[bytes, str, str] | None:
    order = ordered_isbns(doc)
    override = OVERRIDES.get(slug)
    if override:
        order = [override] + [i for i in order if i != override]
    for isbn in order[:12]:
        url = f"{COVERS}/b/isbn/{isbn}-L.jpg?default=false"
        blob = get_bytes(url)
        if blob and len(blob) > 2000 and looks_like_image(blob):
            return blob, isbn, url
        time.sleep(0.3)
    if doc.get("cover_i"):
        url = f"{COVERS}/b/id/{doc['cover_i']}-L.jpg?default=false"
        blob = get_bytes(url)
        if blob and len(blob) > 2000 and looks_like_image(blob):
            return blob, f"id:{doc['cover_i']}", url
    print(f"  no cover resolved for {slug}", file=sys.stderr)
    return None


def looks_like_image(blob: bytes) -> bool:
    try:
        image = Image.open(io.BytesIO(blob))
        image.load()
    except Exception:
        return False
    return image.width >= 80 and image.height >= 120


def clamp_lightness(hex_colour: str) -> str:
    r, g, b = (int(hex_colour[i : i + 2], 16) / 255 for i in (1, 3, 5))
    h, l, s = colorsys.rgb_to_hls(r, g, b)
    l = min(0.72, max(0.35, l))
    r, g, b = colorsys.hls_to_rgb(h, l, s)
    return "#{:02X}{:02X}{:02X}".format(round(r * 255), round(g * 255), round(b * 255))


def dominant_colour(blob: bytes) -> str:
    image = Image.open(io.BytesIO(blob)).convert("RGB")
    small = image.resize((48, 72))
    quantised = small.quantize(colors=8, method=Image.Quantize.MEDIANCUT)
    palette = quantised.getpalette()
    counts = sorted(quantised.getcolors(), reverse=True)
    best_index, best_score = 0, -1.0
    for count, index in counts[:6]:
        r, g, b = palette[index * 3 : index * 3 + 3]
        h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
        score = count * (0.15 + s)
        if score > best_score:
            best_index, best_score = index, score
    r, g, b = palette[best_index * 3 : best_index * 3 + 3]
    return clamp_lightness("#{:02X}{:02X}{:02X}".format(r, g, b))


def main() -> int:
    OUT.mkdir(parents=True, exist_ok=True)
    report = []
    for slug, title, author, year in BOOKS:
        print(f"{slug}: searching…")
        doc = pick_edition(title, author, year)
        if doc is None:
            report.append({"slug": slug, "status": "no-edition"})
            continue
        fetched = cover_of(slug, doc)
        if fetched is None:
            report.append({"slug": slug, "status": "no-cover"})
            continue
        blob, isbn, source = fetched
        image = Image.open(io.BytesIO(blob)).convert("RGB")
        # Every plate hangs in the same 2:3 box, so the covers are centre-cropped
        # to 2:3: the letterbox the alternative would leave reads as a white bar
        # on the plate, and a crop of a few percent is presentation, not content.
        target_ratio = 2 / 3
        ratio = image.width / image.height
        if abs(ratio - target_ratio) > 0.01:
            if ratio > target_ratio:
                width = round(image.height * target_ratio)
                left = (image.width - width) // 2
                image = image.crop((left, 0, left + width, image.height))
            else:
                height = round(image.width / target_ratio)
                top = (image.height - height) // 2
                image = image.crop((0, top, image.width, top + height))
        if image.width > MAX_WIDTH:
            height = round(image.height * MAX_WIDTH / image.width)
            image = image.resize((MAX_WIDTH, height), Image.LANCZOS)
        target = OUT / f"{slug}.webp"
        image.save(target, "WEBP", quality=WEBP_QUALITY)
        colour = dominant_colour(blob)
        entry = {
            "slug": slug,
            "status": "ok",
            "edition": doc.get("title"),
            "first_publish_year": doc.get("first_publish_year"),
            "isbn": isbn,
            "source": source,
            "natural": f"{image.width}x{image.height}",
            "bytes": target.stat().st_size,
            "colour": colour,
        }
        report.append(entry)
        print(f"  {entry['edition']} ({entry['first_publish_year']}) isbn {isbn}")
        print(f"  {source} -> {target.name} {entry['bytes']}B colour {colour}")
        time.sleep(1.0)
    (Path("/tmp") / "library-covers-report.json").write_text(json.dumps(report, indent=2))
    print(json.dumps(report, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
