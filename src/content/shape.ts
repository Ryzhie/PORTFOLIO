/**
 * `as const` content is a tuple: TypeScript knows its exact length, so a
 * component that asks "is this list empty?" is told the answer can never be
 * zero — until someone edits the file to remove the last entry, and then the
 * empty branch that never ran is the one that ships. The content layer is
 * data, and data is allowed to be empty, so ask through this instead.
 */
export function isFilled<T>(list: readonly T[]): boolean {
  return list.length > 0;
}
