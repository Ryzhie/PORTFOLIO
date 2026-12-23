# Inspirations index

One index for every source this site's design language draws on. A source enters
only by naming the surface it drives; a principle with no surface is a note in a
drawer, not an inspiration. Each entry answers the same five things:

- **Source** — what it actually is, not a vibe.
- **Principle extracted** — the rule, not the look.
- **Where it drives** — the specific surface, and the honest state: shipped, in
  prototype, or proposed.
- **What was rejected** — including the reasons, so nobody re-litigates them.
- **Motif originality** — whether the shape on the site is ours.

The rule the whole index rests on: **extract the rules, never the motifs.** A
source's creatures, patterns and signatures stay with the source. This site's
motifs are generated from its own objects — the R mark, a rising step, a book
spine, a cube corner — by the rules an entry contributes. If a shape here traces
back to someone else's print, it does not ship.

This note sits at the vault root on purpose: the site's build reads `writing/`,
`library/`, `explorations/` and `gallery/`, and ignores files at the root, so
this index rides along in Obsidian without ever becoming a page.

---

## Entry 1 — M.C. Escher, the transformation system

**Source.** Maurits Cornelis Escher (1898–1972), the printmaking side of the
work: the tessellations and metamorphoses (*Metamorphosis I–III*, *Day and
Night*, *Sky and Water*), the impossible objects (*Waterfall*, *Belvedere*,
*Ascending and Descending* — after Penrose and Reutersvärd), the multiple
gravities (*Relativity*), the flat becoming alive (*Reptiles*), the
self-reference (*Drawing Hands*), and the infinite limits (*Circle Limit I–IV*).
His regular-drawing notebooks and his 1922 and 1936 visits to the Alhambra are
part of the record. His prints are his — the M.C. Escher Company licenses them
to this day — so what follows borrows none of his imagery.

**Principle extracted.** Eight rules, one per named move:

1. **Tessellation.** Shapes fill the plane with no gaps and no overlaps; each
   shape's edge is the neighbour's edge. The generating move is not the drawing,
   it is the symmetry operation applied to a contour until it mates with itself.
2. **Metamorphosis.** A transition has a before state and an after state and
   both are shown; one thing becomes another through shared geometry, not a
   crossfade. A change with no visible before is a swap, not a metamorphosis.
3. **Figure-ground.** The same contour can be read as figure on one ground and
   as ground under another figure. Reversal is a colour decision, not a new
   drawing.
4. **Impossible objects.** A locally-consistent, globally-impossible object
   carries information only when it encodes real state — a loop that is the
   point, a door that is not open yet. One per page, maximum.
5. **Multiple gravity.** Objects on different up-axes share one frame. The
   viewer's reading text stays fixed; only the objects change their sky.
6. **Reptiles.** The flat thing escapes the page and becomes an object, or the
   object flattens back into print. The page is a workshop, not a window.
7. **Drawing Hands.** The system draws itself: a self-reference that shows the
   machinery, never a literal hand.
8. **Circle Limit.** Infinite shrinkage toward an edge lives in margins and
   footers only — never behind reading text.

**Where it drives.** The mapping (his 11:06 spec, verbatim at
`handoffs/escher-layer/` in the crew artifacts):

- Home doors: five masters (the five master routes) sharing edges gapless as one
  continuous surface — rule 1. Loader particles assemble into the tessellation,
  hold one beat, then burst; the burst gains a before state — rules 1 and 2.
- Theme switch: tiles flip dark→paper across the screen — rule 2 with rule 3.
- Journey: the route as a Penrose-style ascending loop, each step a real stage,
  the loop meaning "direction under consideration" — rule 4.
- Projects: the status cycle (planned→experimental→ongoing→resolved, the record's
  own four words) as an impossible triangle — rule 4.
- Gate: an impossible door for the parts still building — rule 4. Loader mark:
  an impossible cube resolving into the seam line — rule 4.
- Explorations: desk objects each with their own up; labels along their object's
  gravity; text always readable — rule 5.
- Gallery: tags and rows interlocking instead of floating; the search focus
  swaps which column is figure — rules 1 and 3.
- The seam line: same object, black-on-paper and glowing-complement-on-dark —
  rule 3.
- The Reptiles rule, named: every major interaction is a flat thing becoming an
  object, or an object flattening back into print — book out of shelf, Socials
  card lifting from print to object, particles out of the loader, seam out of
  hardware into a panel — rule 6.
- Gate/colophon: tokens generating components generating pages, as a specimen
  sheet; no literal hands — rule 7.
- Footer and margins: the tessellation shrinking toward the edge — rule 8.

State: the tile study and the one-surface prototype (doors + loader assembly +
theme flip) are in preparation on `swarm/escher-proto`; the page signatures
follow only after the prototype verifies. This entry is revised in place as
surfaces ship.

**What was rejected.**

- Copying his creatures or compositions — birds, fish, the reptile print, the
  butterflies, the hands. Derivative, and his anyway.
- Escher as a theme applied on top of an unreadable page — his own sequencing
  rule: the in-flight readability work finishes first.
- Impossible objects that encode nothing; more than one per page.
- Circle Limit behind reading text.
- The metamorphosis without a before state (a fade is not a metamorphosis).

**Motif originality.** Original by construction. Every tile and every door
contour is generated from site objects by shift, turn and glide rules, and the
tessellation rules are written down with the generator. The check a new tile must
pass: its silhouette traces back to a site object plus a symmetry operation, or
it does not enter the site.

---

## Entry 2 — Autoae, mài *(stub — owned by PROT-131)*

**Source.** Autoae on mài.

**Principle extracted.** The hidden shared tempo — the line that everything
already beats to, made visible.

**Where it drives.** The line, and the clock. (His 11:09 spec names mài as
"Escher metamorphosis applied to one element": the line's table is this index's
metamorphosis rule applied across one element's ten surfaces.)

**What was rejected.** Anxiety as the goal.

**Motif originality.** *To be completed by PROT-131 with the line's provenance
note.*

*Coordination note: this stub is PROT-131's to fill out; entry 1 and the canon
below are PROT-130's. Edit your own entry, keep the frame above intact. The tile
study and the mài line share one colour contract — ink, paper, complement, and
nothing else — so the line and the tiles can never diverge.*

---

## Canon

The sources under Escher, each with a specific surface or no entry at all.

### Penrose tiling — aperiodic order

**Source.** Roger Penrose's aperiodic tilings (the kite-and-dart set, 1974):
strict local matching rules, no global repeat — the pattern never becomes
periodic no matter how far it runs.

**Principle extracted.** An arrangement can be strictly ordered and never
repeat. Order lives in the local rules; the global pattern is allowed to be
un-repeating.

**Where it drives (proposed — not built).** The archive patterns: a background
plate field for the Gallery's archive — tags and rows reading as order that
never becomes wallpaper across the length of the page. Gated on the Escher
prototype verifying first: two pattern systems must not fight on one page, and
the interlocking doors are already one.

**What was rejected.** A full-bleed Penrose background as atmosphere
(decoration that encodes nothing); any pattern behind reading text.

**Motif originality.** Original rendering if it enters — generated
procedurally from our tile rules; no kite-and-dart artwork reproduced.

### Alhambra girih — the geometry line

**Source.** The Nasrid palaces' girih strapwork (13th–14th c. Granada): a small
set of interlocking polygons, strap lines passing over and under, filling the
plane with no gaps — and the documented lineage into Escher's tessellations via
his Alhambra visits.

**Principle extracted.** Interlock is a line discipline: one strap, shared by
two neighbours, drawn so the boundary belongs to both. Geometry first, motif
second.

**Where it drives.** The tile armature: the straight-edge skeleton our tile is
deformed from, and the footer/margin strapwork where the Circle Limit rule
applies. It enters the tessellation rules, not a page of its own.

**What was rejected.** Girih star patterns lifted as imagery — someone else's
cultural artwork used as decoration; dense strapwork anywhere near reading text.

**Motif originality.** The armature is ours (a square lattice with our own edge
profiles); the Alhambra is cited as lineage, never copied.

### Josef Albers — the interaction of colour

**Source.** Josef Albers, *Interaction of Color* (1963): colour is relative;
the same colour reads differently on different grounds, and complements are
behaviour, not pairs on a wheel.

**Principle extracted.** A complement is measured against its ground. The same
complement that vanishes on one surface shouts on another; saturation and
strength are decisions the ground makes with the hue.

**Where it drives.** The page complement dials — complement = page hue
+180°, saturation-capped, leak-only — and the surfaces that use it: the fold
leak, the glow, the seam's glowing complement on dark, and the theme flip, where
each ground re-weights its complement (that is why the flip reads as Day and
Night rather than a flat swap). Already in the dial table; Albers is the
citation for why the complement is leak-only.

**What was rejected.** A complement as a second accent (the accent cannot be
quiet, and there is one accent); complement fields behind body text (contrast,
and the greyscale-usability rule).

**Motif originality.** Not a motif — a colour rule. No Albers painting is
reproduced anywhere (his work is in copyright too).

### Printmaking registration — the misregistered print

**Source.** Relief and letterpress printing: layers printed from separate
blocks over the same sheet; a slight misregistration reads as made by hand
without lying about the process.

**Principle extracted.** Two layers, one subject, a deliberate offset — depth
without shadow, alignment without rigidity.

**Where it drives.** Shipped: the mark behind the wordmark (the offset doubling
that reads as a misregistered print) and the Socials card, printed rather than
interfaced. Also the certificate plates, which carry their own registration.

**What was rejected.** Drop shadows and blurs as fake depth — the token set
bans both; registration is an offset between layers, not a soft edge.

**Motif originality.** Original — a process borrowed, no artwork copied.

---

## How an entry gets added

Name the surface first. If no surface claims the principle, it waits in the
pile — the pile is not this file. New entries follow the five-line shape above
and state the originality check in one sentence.

*Index opened 23 Dec 2026, with the Escher extraction layer (PROT-130). Entry 1
and the canon are maintained there; entry 2 is PROT-131's line.*
