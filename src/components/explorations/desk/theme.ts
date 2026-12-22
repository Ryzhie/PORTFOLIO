export interface ThemeColors {
  canvas: number;
  surface: number;
  elevated: number;
  hover: number;
  rule: number;
  ruleStrong: number;
  ink: number;
  inkSecondary: number;
  inkMuted: number;
  accent: number;
  accentHover: number;
  data: number;
  pageHue: number;
  onSignal: number;
}

function parseColor(value: string): number {
  const v = value.trim();
  if (!v) return 0;
  if (v.startsWith("#")) {
    let h = v.slice(1);
    if (h.length === 3) h = h.replace(/./g, (c) => c + c);
    if (h.length < 6) return 0;
    return parseInt(h.slice(0, 6), 16);
  }
  const m = v.match(/rgba?\(([^)]+)\)/);
  if (m) {
    const [r, g, b] = m[1].split(/[, ]+/).map((n) => parseFloat(n));
    return ((Math.round(r) & 255) << 16) | ((Math.round(g) & 255) << 8) | (Math.round(b) & 255);
  }
  return 0;
}

/** Read the site's live design tokens from the element the scene lives in. */
export function readTheme(host: Element | null): ThemeColors {
  const root = host ?? document.documentElement;
  const s = getComputedStyle(root);
  const get = (name: string) => parseColor(s.getPropertyValue(name));
  return {
    canvas: get("--bg-canvas"),
    surface: get("--bg-surface"),
    elevated: get("--bg-elevated"),
    hover: get("--bg-hover"),
    rule: get("--border-rule"),
    ruleStrong: get("--border-strong"),
    ink: get("--text-ink"),
    inkSecondary: get("--text-secondary"),
    inkMuted: get("--text-muted"),
    accent: get("--color-signal"),
    accentHover: get("--color-signal-hover"),
    data: get("--accent-data"),
    pageHue: get("--page-hue") || get("--color-signal"),
    onSignal: get("--text-on-signal"),
  };
}

export function watchTheme(host: HTMLElement | null, onChange: (colors: ThemeColors) => void): () => void {
  let last = "";
  const emit = () => {
    const colors = readTheme(host);
    const key = Object.values(colors).join(",");
    if (key === last) return;
    last = key;
    onChange(colors);
  };
  emit();
  const observer = new MutationObserver(emit);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  const page = host?.closest("[data-page]");
  if (page) observer.observe(page, { attributes: true, attributeFilter: ["data-page", "class"] });
  return () => observer.disconnect();
}
