/**
 * The cursor vocabulary, in one place.
 *
 * The shell reticle replaces the system pointer over the reading ground, so
 * "this is a control" has to be something the reticle knows how to say: it
 * locks its brackets on whatever matches this selector. The stylesheet block
 * in `globals.css` declares the same set as `cursor: pointer` for every frame
 * the reticle is not there — the unarmed home hero, before hydration, no JS.
 *
 * Three states, and nothing else:
 *   actionable   → matches here, brackets lock, `cursor: pointer` underneath
 *   text entry   → the native I-beam (excluded by the shell, never hidden)
 *   reading      → brackets spin, the page is not claiming a hit area
 *
 * Disabled controls, decorative canvases and `.sr-only` skip links stay out:
 * a promise the pointer cannot keep is worse than no promise.
 */
export const CURSOR_TARGETS = [
  "a[href]:not(.sr-only)",
  "button:not(:disabled)",
  "[role='button']:not([aria-disabled='true'])",
  "[role='switch']:not([disabled])",
  "summary",
  "select:not(:disabled)",
  "label[for]",
  "[data-cursor-target]",
].join(", ");
