import { formatDay } from "@/lib/dates";

/**
 * The day this page's copy last changed.
 *
 * It is a date about the page and never about the things on it: a project's own
 * year is printed where the project is, a certificate's printed date travels
 * with the certificate, and neither of those is this. The value comes from the
 * file dates git wrote into `src/content/revisions.ts`, so a page cannot claim a
 * revision that did not happen.
 */
export function Revised({ iso }: { iso: string | undefined }) {
  if (!iso) return null;

  return (
    <p className="text-caption text-ink-muted">
      Revised <time dateTime={iso}>{formatDay(iso)}</time>.
    </p>
  );
}
