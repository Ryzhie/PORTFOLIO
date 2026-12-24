/**
 * The skeleton build's one copy source.
 *
 * This site is a design-testing skeleton: every piece of structure stays, and
 * every piece of record content — names, prose, dates, counts, claims — is
 * replaced by a labelled slot. The labels are the content. They are built here
 * so every route reads the same vocabulary and a search for "SKELETON:" finds
 * every open slot in the source.
 *
 * The law is the site's own (docs/decisions/0003-evidence-first.md), applied to
 * a skeleton: invent nothing. A slot names the piece it holds and, where it
 * helps ordering, its number. No fake projects, no fake dates, no fake counts —
 * an empty slot stays open and says so.
 */

const PIECE = "SKELETON";

/** A labelled slot: `SKELETON: marginal note slot`. */
export function slot(piece: string): string {
  return `${PIECE}: ${piece}`;
}

/** A numbered slot: `SKELETON: register row 03`. */
export function slotN(piece: string, n: number): string {
  return `${PIECE}: ${piece} ${String(n).padStart(2, "0")}`;
}

/** A numbered slot with a note: `SKELETON: register row 03 — the title line`. */
export function slotNN(piece: string, n: number, note: string): string {
  return `${slotN(piece, n)} — ${note}`;
}

/** The day this skeleton was built. The only date the skeleton states. */
export const skeletonBuilt = "2026-12-24";
