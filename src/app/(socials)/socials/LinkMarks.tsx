/* Brand marks for the card's destination rows.
 *
 * These are drawn as inline SVG paths, not pulled from an icon package: the
 * card is the one place a visitor scans by silhouette, so the mark has to be
 * the service's actual shape rather than a generic glyph. Each is one colour
 * (`currentColor`) so it sits inside the card's monochrome ink, and each is
 * decorative — the link's label is still the accessible name.
 *
 * Optical sizing: an outlined mark at the label's cap height reads lighter
 * than a filled one, so the outlined marks (email, Instagram, Spotify) are set
 * taller than the filled ones (LinkedIn, GitHub, X, Medium). The per-mark
 * height and nudge are the values that made them look equal weight beside the
 * 20px label, measured on the built card at 2×.
 */

type MarkProps = { label: string };

const NUDGE: Record<string, number> = {
  Email: 0,
  Instagram: 0,
  Spotify: 0.5,
  LinkedIn: 0.5,
  GitHub: 0,
  X: 0.3,
  Medium: 0,
};

export function LinkMark({ label }: MarkProps) {
  const nudge = NUDGE[label] ?? 0;
  const style = { transform: `translateY(${nudge}px)` };

  switch (label) {
    case "Email":
      return (
        <svg
          className="links-mark-icon"
          style={style}
          viewBox="0 0 24 24"
          width="15"
          height="15"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          focusable="false"
        >
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="M3.6 7.2 12 13l8.4-5.8" />
        </svg>
      );
    case "Instagram":
      return (
        <svg
          className="links-mark-icon"
          style={style}
          viewBox="0 0 24 24"
          width="15"
          height="15"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
          focusable="false"
        >
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4.1" />
          <circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" stroke="none" />
        </svg>
      );
    case "Spotify":
      return (
        <svg
          className="links-mark-icon"
          style={style}
          viewBox="0 0 24 24"
          width="15"
          height="15"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          aria-hidden="true"
          focusable="false"
        >
          <circle cx="12" cy="12" r="9.4" />
          <path d="M7 9.3c3.4-1 7.4-.7 10.4 1" />
          <path d="M7.7 12.3c2.9-.8 6.3-.5 8.9 1" />
          <path d="M8.3 15.1c2.3-.6 5.1-.3 7.3 1" />
        </svg>
      );
    case "LinkedIn":
      return (
        <svg
          className="links-mark-icon"
          style={style}
          viewBox="0 0 24 24"
          width="13"
          height="13"
          fill="currentColor"
          aria-hidden="true"
          focusable="false"
        >
          <circle cx="5.2" cy="5.4" r="1.7" />
          <rect x="3.7" y="9" width="3" height="11.3" rx="0.4" />
          <path d="M9.1 9h2.9v1.5h.05c.4-.75 1.4-1.55 2.9-1.55 3.1 0 3.65 2.05 3.65 4.7V20.3h-3v-5.6c0-1.35-.02-3.05-1.85-3.05-1.85 0-2.13 1.45-2.13 2.95v5.7h-3z" />
        </svg>
      );
    case "GitHub":
      return (
        <svg
          className="links-mark-icon"
          style={style}
          viewBox="0 0 24 24"
          width="13"
          height="13"
          fill="currentColor"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
        </svg>
      );
    case "X":
      return (
        <svg
          className="links-mark-icon"
          style={style}
          viewBox="0 0 24 24"
          width="13"
          height="13"
          fill="currentColor"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
    case "Medium":
      return (
        <svg
          className="links-mark-icon"
          style={style}
          viewBox="0 0 24 24"
          width="13"
          height="13"
          fill="currentColor"
          aria-hidden="true"
          focusable="false"
        >
          <ellipse cx="5.6" cy="12" rx="5.5" ry="5.7" />
          <ellipse cx="15.3" cy="12" rx="2.85" ry="5.5" />
          <circle cx="21.6" cy="12" r="1.7" />
        </svg>
      );
    default:
      return null;
  }
}

/* Internal site rows still get a slot so the list keeps one left edge: a
 * folded-page mark, not a brand. */
export function PageMark() {
  return (
    <svg
      className="links-mark-icon"
      viewBox="0 0 24 24"
      width="14"
      height="14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M6 3h8l4 4v14H6z" />
      <path d="M14 3v4h4" />
    </svg>
  );
}
