import { useMemo, type CSSProperties } from "react";

import { CERTIFICATE_SOURCE } from "./sources/kinetic-lathe-certificate";

/**
 * The vendored EngravedCertificate effect — ThreeUI's "Kinetic Lathe"
 * engraved certificate, ported into the RYZHE archive.
 *
 * Provenance: the registered source bundle
 * https://threeui.com/source-code/engraved-certificate.json, fetched
 * 2026-12-24 12:01 UTC with all three files SHA-256 verified against the
 * registered manifest before any edit (component
 * 0a1680c3…, document dc48266f…, shared css efe44471…; upstream redeployed
 * at 11:53:05Z the same morning and this fetch, after it, still returned the
 * registered bytes).
 *
 * This file is the fork of the verified component, trimmed to the one effect
 * the bundle carries — the other six createEffectComponent exports and their
 * source imports are not part of this bundle and are not recreated. The
 * public API the brief pins is kept: the prop names (mode, hue, saturation,
 * brightness, className, style) keep their authored semantics, and the
 * NEUFORM_CRAFT_DEFAULTS object is unchanged. Two additions wire the plate
 * into the route: `record` (the certificate the plate is engraved for) and
 * `palette` (the plate's colours, resolved from the site's own tokens by
 * src/lib/plate-tokens.ts — no colour literal lives in this file, the
 * vendored document, or the wrapper).
 *
 * The authored adapter built a focused document by string-patching the raw
 * source (the replaceRequired pattern); this fork keeps that pattern for the
 * palette and record placeholders, and the iframe keeps its authored
 * sandbox="allow-scripts" isolation. `loading="lazy"` replaces the authored
 * `eager`: the plate sits mid-page, and a zero-lag route must not parse and
 * paint an off-screen document at hydration.
 */

type EffectMode = "dark" | "light";

export type PlatePalette = {
  /** The page ground the plate sits on (theme's --bg-canvas). */
  ground: string;
  /** The plate's sheet (--bg-surface) and its ±5% gradient companions. */
  sheet: string;
  sheetHi: string;
  sheetLo: string;
  /** The plate's one hairline border (--border-strong). */
  edge: string;
  /** Inks: solid title ink, muted register ink, slate accent readout. */
  ink: string;
  muted: string;
  accent: string;
  /** The canvas colour strings, as comma triples, resolved per theme. */
  inkRgb: string;
  sheetRgb: string;
  sheetHiRgb: string;
  /** The plate light's top-left sheen, as a comma triple. */
  lightRgb: string;
  lightAlpha: number;
  /** How far the engraved lines' alphas travel to hold their authored delta
      on the dark sheet (1 on paper, boosted on ink). */
  boost: number;
};

export type PlateRecord = {
  /** The issuing body, as the plate's top mark. */
  mark: string;
  /** The record's title, as the plate's heading. */
  title: string;
  /** Result and date, as the plate's data line. */
  caption: string;
};

export type NeuformCraftEffectProps = {
  mode?: EffectMode;
  hue?: number;
  saturation?: number;
  brightness?: number;
  className?: string;
  style?: CSSProperties;
  record: PlateRecord;
  palette: PlatePalette;
};

export const NEUFORM_CRAFT_DEFAULTS = {
  hue: 0,
  saturation: 1,
  brightness: 1,
} as const;

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(maximum, Math.max(minimum, value));
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function replaceRequired(source: string, authored: string, focused: string) {
  if (!source.includes(authored)) {
    throw new Error(`Neuform source adapter could not find: ${authored}`);
  }
  return source.replaceAll(authored, focused);
}

function buildCertificateDocument(palette: PlatePalette, record: PlateRecord) {
  const doc = [
    ["__GROUND__", palette.ground],
    ["__SHEET__", palette.sheet],
    ["__SHEET_HI__", palette.sheetHi],
    ["__SHEET_LO__", palette.sheetLo],
    ["__EDGE__", palette.edge],
    ["__INK__", palette.ink],
    ["__MUTED__", palette.muted],
    ["__ACCENT__", palette.accent],
    ["__HAIRLINE__", `rgba(${palette.inkRgb},0.045)`],
    ["__INK_PREFIX__", `"rgba(${palette.inkRgb},"`],
    ["__LINE_BOOST__", String(palette.boost)],
    ["__SHEET_JS__", `"${palette.sheet}"`],
    ["__LIGHT_HI__", `"rgba(${palette.lightRgb},${palette.lightAlpha})"`],
    ["__LIGHT_0__", `"rgba(${palette.lightRgb},0)"`],
    ["__DISC_HI__", `"rgba(${palette.sheetHiRgb},0.92)"`],
    ["__DISC_MID__", `"rgba(${palette.sheetHiRgb},0.84)"`],
    ["__DISC_0__", `"rgba(${palette.sheetHiRgb},0)"`],
    ["__DISC_HUB__", `"rgba(${palette.sheetHiRgb},0.86)"`],
    ["__CERT_ARIA__", escapeHtml(`${record.title} — the engraved certificate plate`)],
    ["__CERT_MARK__", escapeHtml(record.mark)],
    ["__CERT_TITLE__", escapeHtml(record.title)],
    ["__CERT_CAPTION__", escapeHtml(record.caption)],
  ].reduce(
    (adapted, [authored, focused]) => replaceRequired(adapted, authored, focused),
    CERTIFICATE_SOURCE,
  );
  if (doc.includes("__")) {
    throw new Error("Neuform certificate adapter left placeholders behind");
  }
  return doc;
}

function EngravedCertificate({
  mode = "dark",
  hue = NEUFORM_CRAFT_DEFAULTS.hue,
  saturation = NEUFORM_CRAFT_DEFAULTS.saturation,
  brightness = NEUFORM_CRAFT_DEFAULTS.brightness,
  className,
  style,
  record,
  palette,
}: NeuformCraftEffectProps) {
  const safeMode: EffectMode = mode === "light" ? "light" : "dark";
  const source = useMemo(
    () => buildCertificateDocument(palette, record),
    [palette, record],
  );
  const safeHue = clamp(hue, -180, 180);
  const safeSaturation = clamp(saturation, 0, 2);
  const safeBrightness = clamp(brightness, 0.35, 1.65);
  const filter = safeHue === 0 && safeSaturation === 1 && safeBrightness === 1
    ? undefined
    : `hue-rotate(${safeHue}deg) saturate(${safeSaturation}) brightness(${safeBrightness})`;

  return (
    <iframe
      className={className}
      data-mode={safeMode}
      title={`${record.title} — engraved certificate plate`}
      srcDoc={source}
      sandbox="allow-scripts"
      loading="lazy"
      tabIndex={-1}
      style={{
        display: "block",
        width: "100%",
        height: "100%",
        border: 0,
        background: palette.ground,
        filter,
        ...style,
      }}
    />
  );
}

export { EngravedCertificate };
