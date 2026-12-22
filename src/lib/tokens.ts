/**
 * Reading the live token values, for the parts of the page that draw in a
 * canvas. Canvas cannot resolve `var(--…)`, so every canvas reads the computed
 * value once and re-reads it whenever the theme attribute changes.
 */

export function readTokens(
  names: readonly string[],
  fallback = "transparent",
  element?: Element | null
): string[] {
  if (typeof window === "undefined") return names.map(() => fallback);
  const style = getComputedStyle(element ?? document.documentElement);
  return names.map((name) => style.getPropertyValue(name).trim() || fallback);
}

/** Calls `fn` whenever the document's theme attribute or class list changes. */
export function watchTheme(fn: () => void): () => void {
  const root = document.documentElement;
  const observer = new MutationObserver(fn);
  observer.observe(root, {
    attributes: true,
    attributeFilter: ["data-theme", "class", "data-page"],
  });
  return () => observer.disconnect();
}
