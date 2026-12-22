import type { ReactNode } from "react";

/**
 * The one way emphasis reaches the page.
 *
 * Copy in `src/content` and `vault/` stays plain running text; from the few
 * phrases worth landing on, an asterisk pair marks the span. Nothing else
 * changes — no word is added, cut or reordered — so the prose read by a screen
 * reader, a search crawler or a visitor with the font blocked is byte-identical
 * to the prose written. `emphasize()` turns each marked span into an `<em>`
 * carrying the single treatment defined in globals.css, and returns the plain
 * string untouched when there is nothing to mark, so an underscoring cost is
 * paid only where it is used.
 *
 * Only a balanced `*…*` pair becomes emphasis; a lone asterisk stays literal.
 * A paragraph may carry one or two spans — never a whole sentence, never a
 * heading, never the same word twice in a section.
 */
const MARK = /\*([^*\n]+)\*/g;

export function emphasize(text: string): ReactNode {
  if (text.indexOf("*") === -1) return text;

  const nodes: ReactNode[] = [];
  let cursor = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  MARK.lastIndex = 0;
  while ((match = MARK.exec(text)) !== null) {
    if (match.index > cursor) nodes.push(text.slice(cursor, match.index));
    nodes.push(
      <em className="em-mark" key={key++}>
        {match[1]}
      </em>
    );
    cursor = match.index + match[0].length;
  }

  if (nodes.length === 0) return text;
  if (cursor < text.length) nodes.push(text.slice(cursor));
  return nodes;
}
