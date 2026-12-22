/**
 * Spine geometry, computed from the book rather than picked per book.
 *
 * Width follows the title: set vertically, a long title needs a wider spine to
 * stay legible, which is also how a real spine behaves. Height comes from the
 * slug's own hash, because a shelf where every book is the same height reads as
 * a grid — and since we do not know the physical size of these books, the height
 * is procedural variation that claims nothing.
 *
 * Both are pure functions of the entry, so the shelf is identical on the server
 * and in the browser, and a book's shape never changes between visits.
 */

const HEIGHTS = [248, 276, 232, 300, 260, 228] as const;

/** FNV-1a over the slug: cheap, stable, no dependency. */
export function hashText(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export type SpineShape = { width: number; height: number };

export function spineShape(book: { slug: string; title: string }): SpineShape {
  const length = book.title.length;
  const width = length <= 12 ? 46 : length <= 22 ? 54 : length <= 34 ? 62 : 70;
  const height = HEIGHTS[hashText(book.slug) % HEIGHTS.length];
  return { width, height };
}
