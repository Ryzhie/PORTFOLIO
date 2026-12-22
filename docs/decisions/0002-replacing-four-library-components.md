# 0002 — Replacing four library components with our own

## Problem

The interaction layer was chosen from a component library's demo pages: text effects, counters, tooltips, background noise. Each demo looked right in a 40-second video. On this site, all four broke in ways a demo cannot show, because a demo is a client-rendered page and this site is prerendered.

The picks were measured the only way that settles the question — by downloading the registry sources, bundling each with its dependencies and gzipping the result, then rendering every candidate through `react-dom/server`:

| Component | What the measurement found | Cost |
| --- | --- | --- |
| `WarmTooltip` | Threw `window is not defined` during server render — it read `window.innerWidth` inside a transform evaluated on the server. The projects route could not prerender. | — |
| `CountUp` | Server-rendered **`0.000s`** where the cube record belongs, then counted to the real figure after hydration. A false number on an evidence-first page, in the HTML, before any script ran. | — |
| `SplitText` | Server-rendered the article `h1` as `visibility: hidden`, so a prerendered page had no visible headline. | 50.4 KB gzipped |
| `Noise` | Its default was a permanent `requestAnimationFrame` loop repainting the whole viewport 24 times a second to animate grain. | — |

These are not taste disagreements. Each is a measurable defect: a crash, a wrong number, a missing headline, a loop that never stops.

## Decision

Replace all four with markup and CSS that keep the content in the HTML, and keep the gesture.

- **Tooltip** → a `span` pair. The text is always in the document, so it survives prerender, reads to assistive technology, and survives a failed hydration; CSS moves it into view on hover or `:focus-within`. One rule: a tooltip is never the only place a fact exists.
- **Counter** → the number, printed. `15.876` with a `tabular-nums` variant, server-rendered, with seconds as a separate caption and an `sr-only` word. A counter that animates from zero is a lie for the first second of every visit.
- **Split heading** → `WordStagger`: the title is split into words at build time, each in a `<span>` with `--word-index`, and one keyframe does the stagger with `animation-delay: calc(var(--word-index) * 55ms)`. Zero JavaScript, the `h1` is real text for LCP and for a crawler, and reduced motion removes the animation entirely.
- **Noise** → a fixed `.grain-overlay` with an inline SVG turbulence texture at 3.5% opacity and a three-step keyframe, disabled under `prefers-reduced-motion`. No loop, no repaint.

## Consequences

**Good.** The four failures are structurally impossible now: there is no render-time `window` access, no false pre-hydration number, no hidden heading, no idle animation frame. The heading entrance costs no JavaScript at all. And adopting a component now means measuring it first — SSR render, bundle size, reduced-motion behaviour, ARIA role — which is the rule that should have existed from the start.

**Bad.** The replacements are ours to maintain, and the written versions are less spectacular than the demos. That was the trade: the effect that survives prerender is worth more than the effect that only works after hydration.

**Also.** The measurement is not retroactive. Components that had already been ported before the survey keep their own defects — the status mark still carries a `role="status"` live region, which announces an evidence badge as if it were a change of state, and it is mitigated with an explicit screen-reader label rather than removed. Measuring the library once does not mean every file that came from it is clean.
