# RYZHE interaction matrix

This file records the requested ReactBits-style behaviors and the implementation currently shipped on `version-2`.

| Requested behavior | Current implementation | Status |
| --- | --- | --- |
| Dithered portrait / reveal | `PortraitArtifact` + `DitherVeil` in `bits/EffectPrimitives.tsx` | Shipped |
| Ripple / moving matte background | CSS ripple backdrop, grain overlay, drifting caustics in `globals.css` | Shipped |
| Scroll entrances | `FadeIn` with Framer Motion viewport triggers | Shipped |
| Target cursor | `TargetCursor`, disabled on coarse pointers | Shipped |
| Click effect | `ClickSpark` radial canvas, preference-controlled | Shipped |
| Magnetic / special buttons | `MagneticButton` and `StarBorder` primitives available | Partial: not applied everywhere |
| Liquid glass | `glass-pill`, `liquid-glass`, reflective contact card | Shipped |
| Pixel / spotlight cards | `SpotlightCard`, dithered specimen cards, certificate halftone cards | Shipped |
| Source sticker | Draggable top-left page peel with pretend editor view | Shipped |
| Focus sound deck | Four generative, non-white-noise modes with picker | Shipped |
| Sound effects | Web Audio ticks on gate, controls, copy, timer, validation, and send | Shipped |
| Haptics | Vibration feedback on contact send and 404 catch where supported | Shipped |
| Certificates | `/certificates` verification queue with no invented claims | Shipped; scans not supplied |
| Line sidebar | Numbered route-aware navigation on wide screens; compact header remains on small screens | Shipped |
| Mascot | Removed from the public shell at the user's request | Intentionally not shipped |
| Rubik's cube artifact | Timer retained; visual cube intentionally omitted after user rejection | Intentionally not shipped |
| Contact delivery | Validated mailto composer | Partial: no server mail provider configured |

## Version trail

- `v1.0.0` — preserved original site.
- `a7d10fa` — private gate chrome isolation and reliable audio resume.
- `b63924c` — editorial access gate redesign.
- `58d6e1d` — contact surface and focus sound deck.
- `17bdc4d` — draggable source reveal.
- `6c1dce6` — archive copy cleanup and page-level peel surface.
- `2ae5d8b` — certificates archive.
- `8caa159` — tactile contact composer.
- `6be6163` — playful 404 state.

The current public test alias is `https://v2-ryzhe.vercel.app`. Production `https://ryzhe.vercel.app` is kept separate.
