"use client";

import { useMemo } from "react";

/* Vendored from ThreeUI's landing-page typography seam (registered bundle
   `complete-shelf-landing-page.json`; the byte-exact sources are
   LandingPages.tsx, LandingPageFrame.tsx and the canonical shelf document —
   SHAs recorded in the PR body). The public names stand: splitTypographyProps,
   usePageTypography, PageTypographyProps, LandingPageCustomization,
   applyPageCustomization and postPageCustomization. What changes is what the
   recipe produces: ThreeUI's page recipes are replaced by the site's closed
   token set, read from the live document at apply time so the framed shelf
   wears the route's own law — Fraunces for the editorial voice, Bricolage for
   prose, JetBrains Mono for call numbers and labels, the gallery hue as the
   component's one accent, and the five text sizes plus display. */

export type PageTypographyProps = {
  /** The component's editorial heading face, as a CSS font stack. */
  heading?: string;
  /** The component's reading face, as a CSS font stack. */
  body?: string;
  /** The face for call numbers, labels and data, as a CSS font stack. */
  data?: string;
  /** The component's one accent — a CSS colour or var reference. */
  primaryColour?: string;
};

export type LandingPageCustomization = {
  /** The resolved face and colour mapping the frame bridges into the document. */
  recipe: Required<PageTypographyProps>;
  /** Skin rules appended after the document's own stylesheet. */
  skin: string;
};

type Recipe = Required<PageTypographyProps>;

/** The framed document loads the site's own subsets from /fonts itself. */
const FONT_FACES = `
@font-face {
  font-family: "Anybody";
  font-style: normal;
  font-weight: 300 700;
  font-display: swap;
  src: url("/fonts/anybody-latin.woff2") format("woff2");
  unicode-range: U+0020-007E, U+00A0, U+00A9, U+00D7, U+00E9, U+00F6, U+2013-2014, U+2018-2019, U+201C-201D, U+2026;
}
@font-face {
  font-family: "Bricolage Grotesque";
  font-style: normal;
  font-weight: 200 800;
  font-stretch: 100%;
  font-display: swap;
  src: url("/fonts/bricolage-grotesque-latin.woff2") format("woff2");
  unicode-range: U+0020-007E, U+00A0, U+00A9, U+00D7, U+00E9, U+00F6, U+2013-2014, U+2018-2019, U+201C-201D, U+2026;
}
@font-face {
  font-family: "JetBrains Mono";
  font-style: normal;
  font-weight: 400;
  font-display: swap;
  src: url("/fonts/jetbrains-mono-latin.woff2") format("woff2");
  unicode-range: U+0020-007E, U+00A0, U+00A9, U+00D7, U+00E9, U+00F6, U+2013-2014, U+2018-2019, U+201C-201D, U+2026;
}
@font-face {
  font-family: "Fraunces Em";
  font-style: italic;
  font-weight: 400;
  font-display: optional;
  src: url("/fonts/fraunces-em.woff2") format("woff2");
  unicode-range: U+0020-007E, U+00A0, U+00A9, U+00D7, U+00E9, U+00F6, U+2013-2014, U+2018-2019, U+201C-201D, U+2026;
}
@font-face {
  font-family: "Fraunces Em";
  font-style: italic;
  font-weight: 400;
  font-display: optional;
  src: url("/fonts/fraunces-em-ext.woff2") format("woff2");
  unicode-range: U+00B7;
}
`;

/* The bridge resolves the site's tokens in the framing document and writes the
   resolved values through. A token that reads back empty is simply not
   written: every skin rule then falls back to the shelf's authored value, so
   a bridge failure degrades to the source's own look rather than an unset. */
function bridgeCss(recipe: Recipe): string {
  const root = getComputedStyle(document.documentElement);
  const read = (name: string) => root.getPropertyValue(name).trim();
  const values = [
    ["--shelf-hue", read("--hue-gallery")],
    ["--shelf-face-heading", recipe.heading],
    ["--shelf-face-body", recipe.body],
    ["--shelf-face-data", recipe.data],
    ["--shelf-size-caption", read("--text-caption")],
    ["--shelf-size-small", read("--text-small")],
    ["--shelf-size-body", read("--text-body")],
    ["--shelf-size-heading", read("--text-heading")],
    ["--shelf-size-display", read("--text-display")],
  ];
  const lines = values
    .filter(([, value]) => value)
    .map(([name, value]) => `  ${name}: ${value};`);
  return `:root {\n${lines.join("\n")}\n}\n${FONT_FACES}`;
}

/**
 * Appends (or refreshes) one customization style element in the framed
 * document's head: the token bridge first, the skin rules after. The document
 * is never rewritten — the appended rules sit after its own stylesheet, so
 * they win by order at equal specificity and the authored media queries they
 * re-point lose to the single scale.
 */
export function applyPageCustomization(
  frame: HTMLIFrameElement | null,
  customization: LandingPageCustomization | undefined,
) {
  const doc = frame?.contentDocument;
  if (!doc || !customization) return;
  let style = doc.getElementById("shelf-customization");
  if (!style) {
    style = doc.createElement("style");
    style.id = "shelf-customization";
    doc.head.appendChild(style);
  }
  style.textContent = `${bridgeCss(customization.recipe)}\n${customization.skin}`;
}

/** Re-applied after load; the append above is idempotent, so this is the same write. */
export function postPageCustomization(
  frame: HTMLIFrameElement | null,
  customization: LandingPageCustomization | undefined,
) {
  applyPageCustomization(frame, customization);
}

/** Lifts the typography props out so the rest go on to the frame untouched. */
export function splitTypographyProps<T extends PageTypographyProps>(
  props: T,
): [Partial<PageTypographyProps>, Omit<T, keyof PageTypographyProps>] {
  const { heading, body, data, primaryColour, ...rest } = props;
  return [{ heading, body, data, primaryColour }, rest];
}

/** Merges the recipe with the caller's overrides into one customization. */
export function usePageTypography(
  recipe: Recipe,
  type: Partial<PageTypographyProps>,
): LandingPageCustomization {
  return useMemo(
    () => ({
      recipe: { ...recipe, ...type },
      skin: SHELF_SKIN,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [recipe.heading, recipe.body, recipe.data, recipe.primaryColour, type.heading, type.body, type.data, type.primaryColour],
  );
}

/* The skin over the framed document: faces and sizes re-pointed to the closed
   scale, the route hue on the chrome's own accent surfaces, and the page-level
   masthead suppressed under the site's shell law (the framed shelf keeps its
   palette readout, an instrument read, not page chrome). Every rule falls back
   to the document's authored value when the bridge has not landed. */
const SHELF_SKIN = `
:root {
  --serif: var(--shelf-face-heading, var(--serif));
  --mono: var(--shelf-face-data, var(--mono));
}

body {
  font-family: var(--shelf-face-body, var(--mono));
}

.selection__note,
.detail-deck,
.fallback__status,
.fallback__footer {
  font-family: var(--shelf-face-body, var(--mono));
}

.meta-list dd {
  font-family: var(--shelf-face-data, var(--mono));
}

.selection__title,
.detail-title,
.fallback__header h2,
.fallback-book strong,
.page-status strong {
  font-style: italic;
}

.identity__edition,
.issue,
.eyebrow,
.microcopy,
.counter,
.meta-list dt,
.folio,
.fallback__kicker,
.text-button {
  font-size: var(--shelf-size-caption, 0.66rem);
}

.page-status span,
.loading p,
.fallback-book span {
  font-size: var(--shelf-size-caption, 0.58rem);
}

.selection__note,
.meta-list dd {
  font-size: var(--shelf-size-caption, 0.75rem);
}

.page-status strong,
.fallback__footer {
  font-size: var(--shelf-size-small, 0.92rem);
}

.detail-deck {
  font-size: var(--shelf-size-body, clamp(1.05rem, 1.35vw, 1.3rem));
}

.fallback-book strong {
  font-size: var(--shelf-size-heading, clamp(1.25rem, 2vw, 2rem));
}

.selection__title {
  font-size: var(--shelf-size-display, clamp(2rem, 3.4vw, 3.75rem));
}

.detail-title,
.fallback__header h2 {
  font-size: var(--shelf-size-display, clamp(3.5rem, 6.3vw, 6.7rem));
}

.marker[aria-current="true"]::before {
  background: var(--shelf-hue, var(--accent));
}

.page-button:focus-visible {
  outline-color: var(--shelf-hue, var(--accent));
}

.editorial-identity,
.editorial-index span:first-child {
  display: none;
}
`;
