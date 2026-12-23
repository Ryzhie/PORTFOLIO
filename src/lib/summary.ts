/**
 * The first sentence of a record's own wording.
 *
 * A row that points into a record carries the record's opening sentence and
 * nothing more: the record's later sentences speak for the record page itself
 * ("this page records …") and do not travel into a list. The record stays the
 * one home of the wording, so a list can never drift from it — it reads the
 * entry and cuts at the first sentence break.
 */
export function firstSentence(text: string): string {
  const cut = text.indexOf(". ");
  return cut === -1 ? text : text.slice(0, cut + 1);
}
