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

His thread through the entries, in his words (11:45): *every reel is about a
hidden system underneath the visible thing — ratios under type, context under
colour, tempo under editing, layers under images, real material under sound.*
That is the actual design direction of the site now.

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

## Entry 3 — Type ratios: the poster register

**Source.** Aevy Video School on ratio-built type scales (golden 1.618,
silver, perfect fourth), via his 11:45 wave (spec #1).

**Principle extracted.** A type scale is a ratio system, not a list of
numbers. Two registers, not one: a POSTER register derived by 1.618, and the
interface's tight closed steps — and a surface declares which register it is
in.

**Where it drives.** The poster register: body 16, subhead 26, display 42,
mega 68 — each step ×1.618, rounded into the token file, which gives the two
display clamps a derivation instead of two bare numbers. Layout proportions
borrow the same ratio: Gallery writing : shelf ≈ 1.618, the Socials card a
golden rectangle, the seam panel near golden when open (the extraction names
these proportions; they get measured when a batch claims them). State: rule
drafted — documentation and the design repo; no build until a batch claims
it.

**The audit's finding, checked against the token file.** The scale already
contains golden jumps: 16→26 is 1.625 (body→heading), 12→20 is 1.667
(caption→title). It just was never named. Naming it is the whole entry.

**Conflict.** Golden vs UI scale — resolved by the two registers: golden
jumps inside Gallery rows or the seam panel would blow the layout apart, and
the site is only a poster on home.

**What was rejected.** 1.618 on every UI step — poster logic applied to
interface logic.

**Motif originality.** A ratio, not a motif — nothing is imported; the
register documents a derivation the numbers already had.

---

## Entry 4 — Colour relativity: no swatch approvals

**Source.** Aevy Video School on colour in context — the purple face under
changing light, the grey square that changes across grounds (spec #2).

**Principle extracted.** Colour is perceived in context; the derivation is
mathematical, the perception is not. A colour is approved where it will
actually sit, or it is not approved.

**Where it drives.** Everything that sits over the moving complement field:
ink, paper, tags, book spines. The rules: no colour approved on a swatch —
in situ over the field, both themes, worst pulse phase, plus a daylight phone
check; complement saturation and lightness adjusted PER PAGE by perceived
result, not just hue+180; grey secondary text is the danger zone (it shifts
hue against coloured grounds) and takes the strictest in-situ check; the
scrim is the white balance control. The halftone plates inverting with the
theme already honour this — now it is written down. State: the in-situ and
daylight gates ride the fold-tune dials already in flight; the rest is rule
drafting.

**Conflict.** Relativity vs token contrast — resolved as two gates, not one:
`check:contrast` stays the mathematical floor in both themes; in-situ
perception is the second gate above it. A colour can pass the ratio and still
fail the eye, and the daylight check catches what the monitor forgives.

**What was rejected.** Swatch approval; per-page complement values chosen by
hue arithmetic alone.

**Motif originality.** A method, not a motif — nothing copied.

---

## Entry 5 — Photo→layered SVG: an offline pipeline, not a style

**Source.** Aevy Video School on layered SVG workflow (Unlimited SVG Works —
a "free local tool", claimed open source from Baidu ERNIE) (spec #3).

**Principle extracted.** A photograph can become editable layered vectors —
offline — and where layers matter more than pixels, a vector plate recolours
by page hue and animates dark→paper (the reel's day-to-night move, which is
this site's theme flip).

**Where it drives.** An OFFLINE asset pipeline only. Candidates: the liminal
photos when they arrive, Explorations scans, the About portrait as contour
layers that recolour by page hue. Layered vector plates become a THIRD image
treatment beside dither and halftone, used where editability matters. Any SVG
that ships is path-simplified, layer-capped, token-mapped, and weighed like
the hero image. State: documentation and future pipeline; no build until a
batch claims it. The tool's licence and code are verified BEFORE anything is
installed — a reel claim is not provenance.

**Conflict.** SVG weight vs LCP budget — resolved by the pipeline's shape:
shipping detailed traced SVG would wreck the LCP budget just defended (the
shader's LCP cost is already recorded), so nothing raw reaches the page and
the weight gate applies to every candidate.

**What was rejected.** Raw traced SVG in the page; a traced photo pretending
to be illustration — that breaks the archive's evidence honesty.

**Motif originality.** The tool may generate layers; the plates' contours,
colour mapping and treatment are ours. Provenance bar: verified licence and
code, recorded here, before install.

---

## Entry 6 — Colour wheel, one dominant: 70 / 20 / 10

**Source.** Aevy Video School on colour schemes — the apple painted three
ways (complementary in the shadows on Soft Light; analogous for smooth
transitions; triadic accents) and the rule that keeps it together: keep one
dominant (spec #4).

**Principle extracted.** One dominant hue with a supporting analogue and a
reserved third, held in proportion — a palette is a hierarchy, not a
selection.

**Where it drives.** Per page: dominant page hue ~70%, analogous neighbours
in the fold leak gradient ~20%, complement ~10% reserved for the pulse line,
the seam glow and the active tab. Shadows and plate edges tint with the
complement at low strength — the web equivalent of the Soft Light shadow
layer — instead of neutral grey. Page transitions travel through analogous
hues toward the next page rather than jumping. Triadic is allowed ONLY for
data states: project status, book status — three distinguishable states
needing three hues. State: this refines the per-page dials table's colour
logic (the complement stays ~10%, which is its existing leak-only law); the
dials batch owns the build.

**Conflict.** Triadic vs one accent — resolved by scope: the accent cannot be
quiet and there is one accent, so triadic never decorates. Data states are
the only place three hues may coexist, they ride the data colour's job
(measurements and status marks), and they answer to `check:contrast` like
everything else.

**What was rejected.** Triadic decoration — three competing hues dissolve the
one-dominant rule and the archive calm.

**Motif originality.** A proportion rule, not a motif.

---

## Entry 7 — Real sound material: split by material, not by replacement

**Source.** Aevy Video School on sound design — "AI fakes sound with code
because it cannot hear"; Openverse, Real SFX and Earshot as sources (spec
#5).

**Principle extracted.** The material of a sound carries the meaning: a
tactile action deserves a recorded material; a clock deserves a clock.

**Where it drives.** Split by MATERIAL. Real recorded samples for the tactile
actions — book pull, paper, shelf wood, stamp, cube turn, seam click. The
pulse tick and interface ticks stay SYNTHESIZED. When music plays in the
dock, the pulse clock takes its tempo from the music where measurable instead
of fighting it — that rule routes to the mài clock (PROT-131 owns the clock).
Audio analysis verifies hits land on the animation frame they belong to: the
same measured standard as the visual gates. Guardrails: samples lazy loaded,
tiny, licensed, provenance recorded in this index, sound off by default,
ducked under music. State: the sample pipeline stays documentation until a
batch claims it; the tempo rule rides the mài clock; the three libraries need
a security evaluation BEFORE any install — the reel's own comments raise
malware concerns, and that caution is correct.

**Conflict.** Samples vs synthesized engine — resolved by the split: the
synthesized engine stays for clock and ticks, recorded material enters only
for tactile actions, under the guardrails above.

**What was rejected.** Replacing the engine wholesale; unverified sources;
heavyweight sample packs.

**Motif originality.** Provenance recorded per sample — licence and source
named in this entry before use.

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
and state the originality check in one sentence. When a source collides with
something the site already holds (a rule, a gate, an engine), the conflict is
recorded in the entry with its resolution — a conflict left out is a decision
nobody made.

---

## The open conflicts

One place to find them, each argued out inside its entry:

- golden vs UI scale — two registers; the poster is not the interface
- relativity vs token contrast — the ratio is the floor, in-situ is the second gate
- SVG weight vs LCP budget — offline pipeline, capped, weighed, nothing raw ships
- triadic vs one accent — triadic exists only inside data states
- samples vs synthesized engine — split by material: record the touches, synthesize the clock

---

*Index opened 23 Dec 2026, with the Escher extraction layer (PROT-130). Entry 1
and the canon are maintained there; entry 2 is PROT-131's line; entries 3–7
came in with the 11:45 five-extraction wave (Aevy Video School) — rule drafts
now, build work only where a batch already owns the surface.*
