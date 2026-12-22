# 0004 — Halftone and dither as the visual language

## Problem

A dark, typographic site with no photographs reads as flat. Nothing sits at a different level from anything else, and the near-black canvas becomes a colour rather than a ground.

The obvious fixes were all wrong here. A stock photograph is a lie on a site that only shows things it can evidence. A gradient mesh or a coloured glow is the default palette of generated design. Illustrations would have to be invented. And whatever went in had to work in two themes, which rules out anything built on a dark assumption — this site has a paper theme, and section-level darkness fights it.

There was a second constraint from the identity: the site is about curiosity, which is a behaviour, not an aesthetic. If the surface is going to carry the idea, it has to reward looking rather than scrolling past.

## Decision

Two print processes, both procedural, both driven by the pointer.

**Dither for the field.** The home entry lays an interference image on the canvas and screens it — ordered patterns (Bayer, noise, lines) or error diffusion (Atkinson, Floyd–Steinberg) — so it resolves as ink and paper at rest. Near the pointer it stops screening and resolves toward the real image. It is drawn with `ogl` in a single shader, in the canvas's own tokens: ink, paper and the accent are read from the CSS custom properties at mount, so the plate inverts with the theme instead of forcing a dark section.

**Halftone for the documents.** A record plate is printed as a halftone screen — mono, round dots, a 6px cell at 45°, a 160px reveal radius — so the photograph arrives as a mechanical reproduction and swells into the actual document under the cursor. This is the surface a photograph or a scan is allowed to appear on, and it is the reason the plates can be black and white while the palette stays closed.

The treatments are exclusive per element: dither for the field, halftone for documents. And the same dot geometry carries the empty evidence slot, at 3px, in CSS — so "no photograph filed yet" is drawn in the same language as a photograph would be.

The halftone plate is properly gated: under reduced motion it skips its intro and never wanders. The dithered field stops its automatic wander but still plays its one-second entrance, which is the only automatic movement left on the site under that preference — a loose end, not a decision. Both check for a WebGL context before they start.

## Consequences

**Good.** The site has one image language that cannot drift, because there is exactly one implementation of each treatment and their colours are tokens. Nothing on it is a stock photograph. The coupling of "resolution where you look" to "curiosity" is the only interaction on the site that argues the identity rather than decorating it. And the monochrome screening keeps both themes honest: the accent appears only where the visitor probes.

**Bad.** The site now depends on WebGL for its visual weight. A browser without it gets the ground and the type — the page still reads, because the type is the page — but the plate that was supposed to carry the entry is missing. The guardrail is a static poster image underneath each canvas; at the time of writing the halftone plates do not have one, so that failure is a blank frame rather than a still.

**Bad.** Two implementations of screening maths is real maintenance, and the hero's source image is 3.2 MB — the largest asset on the site. Converting it to WebP is unfinished work, not a design decision.

**Also a rule, not a consequence.** A third treatment would be a second visual system, and two systems argue with each other on the same page. If the field and the plates stop being enough, the answer is to replace one of them, not to add one.
