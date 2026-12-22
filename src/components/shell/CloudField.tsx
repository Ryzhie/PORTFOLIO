import "./CloudField.css";

/**
 * CloudField — the page's own hue, held as one or two soft grainy masses behind
 * the content. It is a single fixed, static layer: no canvas, no rAF, no
 * WebGL, nothing that moves. The colour is inherited `--page-hue` from the
 * route wrapper, so a page arrives already in its own light and the theme
 * change re-tunes the grain rather than re-laying-out a box.
 *
 * The mass geometry is picked by `variant` (one per route) so no two pages sit
 * their light in the same place. The grain is an inline SVG `feTurbulence`
 * tile — light specks in dark, dark specks on paper — laid over the masses at a
 * few percent. That is the whole effect: fine paper tooth, not a blurred
 * gradient, and it costs no frame once painted.
 */
export type CloudVariant =
  | "home"
  | "about"
  | "projects"
  | "explorations"
  | "writing"
  | "library"
  | "hobbies"
  | "profile"
  | "links";

export function CloudField({ variant }: { variant: CloudVariant }) {
  return (
    <div className="cloud-field" data-cloud={variant} aria-hidden="true">
      <div className="cloud-field__grain" />
    </div>
  );
}
