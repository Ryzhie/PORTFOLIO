/**
 * The register pull's handoff: what the register remembers about the row
 * that opened a record, so the record plate can fly in from it and the
 * return can restore the row, the slot and the scroll position exactly.
 * sessionStorage only; every read fails open to null.
 */
export const TRANSIT_KEY = "ryzhe:ref-transit";

export type TransitRect = {
  left: number;
  top: number;
  width: number;
  height: number;
};

export type Transit = {
  text: string;
  rect: TransitRect;
  titleRect: TransitRect;
  rowId: string;
  scrollY: number;
  target: string;
  returning?: boolean;
};

export function readTransit(): Transit | null {
  try {
    const raw = sessionStorage.getItem(TRANSIT_KEY);
    return raw ? (JSON.parse(raw) as Transit) : null;
  } catch {
    return null;
  }
}

export function writeTransit(value: Transit | null) {
  try {
    if (value) sessionStorage.setItem(TRANSIT_KEY, JSON.stringify(value));
    else sessionStorage.removeItem(TRANSIT_KEY);
  } catch {
    /* private mode or a full quota: the route still works, it just does not fly */
  }
}
