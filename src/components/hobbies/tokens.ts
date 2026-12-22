/**
 * Reading the live token values, for the parts of the page that draw in a
 * canvas. Canvas cannot resolve `var(--…)`, so the two instrument panels read
 * the computed value once and re-read it whenever the theme attribute changes.
 */

export function readTokens(names: readonly string[]): string[] {
  if (typeof window === "undefined") return names.map(() => "transparent");
  const style = getComputedStyle(document.documentElement);
  return names.map((name) => style.getPropertyValue(name).trim() || "transparent");
}

/** Calls `fn` whenever the document's theme attribute or class list changes. */
export function watchTheme(fn: () => void): () => void {
  const root = document.documentElement;
  const observer = new MutationObserver(fn);
  observer.observe(root, {
    attributes: true,
    attributeFilter: ["data-theme", "class"],
  });
  return () => observer.disconnect();
}
