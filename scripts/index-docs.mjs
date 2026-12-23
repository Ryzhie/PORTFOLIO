#!/usr/bin/env node
// Builds docs/documents.json — the machine-readable index of the project's
// documentation. Deterministic and idempotent: the same tree produces the same
// bytes. `updated` comes from git (or the file's mtime for files outside a repo),
// never typed. Run `node scripts/index-docs.mjs` for the repo; add `--all` to also
// index the Captain's working folders (reports, handoffs, renders, plans).
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, statSync, readdirSync, existsSync } from "node:fs";
import { join, relative, basename, dirname, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { homedir } from "node:os";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const wantAll = process.argv.includes("--all");
const OUT = join(root, "docs", "documents.json");

// --- helpers ---------------------------------------------------------------

function gitDate(relPath) {
  try {
    return execFileSync("git", ["-C", root, "log", "-1", "--format=%cs", "--", relPath], {
      encoding: "utf8",
    }).trim() || null;
  } catch {
    return null;
  }
}

function mtime(relOrAbs) {
  try {
    return statSync(relOrAbs).mtime.toISOString().slice(0, 10);
  } catch {
    return null;
  }
}

function firstHeading(text) {
  const m = text.match(/^#\s+(.+)$/m);
  return m ? m[1].trim() : null;
}

// Strip markdown emphasis/links down to plain words for a one-line summary.
function plain(s) {
  return s
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[`*_>#]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

// The first sentence after a "## Outcome" heading, else the first prose line.
function outcomeLine(text) {
  const out = text.match(/##\s*Outcome\s*\n+([\s\S]+?)(\n\n|\n##)/i);
  const block = out ? out[1] : text.replace(/^#.*$/m, "");
  for (const raw of block.split("\n")) {
    const line = plain(raw);
    if (line.length > 24) return clip(line);
  }
  return clip(plain(block));
}

function clip(s, n = 200) {
  if (s.length <= n) return s;
  const cut = s.slice(0, n);
  const dot = cut.lastIndexOf(". ");
  return (dot > 60 ? cut.slice(0, dot + 1) : cut.slice(0, n - 1).trimEnd() + "…");
}

function slug(p) {
  return basename(p, extname(p))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

// --- repo documentation ----------------------------------------------------
// Summaries, kinds and tags are curated once here; `updated` is never typed.

const REPO = {
  "README.md": {
    kind: "guide",
    summary:
      "What RYZHE is, the two-layer identity, and the evidence-first rule the whole site is built around.",
    tags: ["orientation", "identity", "evidence"],
  },
  "CONTRIBUTING.md": {
    kind: "guide",
    summary:
      "How to run the site and the four gates (tokens, contrast, types, build) that must be green before a change ships.",
    tags: ["orientation", "gates", "process"],
  },
  "AGENTS.md": {
    kind: "guide",
    summary:
      "Agent rules Next.js regenerates on each build: read the installed Next docs before writing code, follow upgrade reminders.",
    tags: ["orientation", "nextjs", "generated"],
  },
  "DESIGN.md": {
    kind: "design",
    summary:
      "A pointer kept for its old address: the design system now lives in docs/design-system.md.",
    tags: ["design", "pointer"],
  },
  "docs/INDEX.md": {
    kind: "guide",
    summary:
      "The map of this documentation: every doc and decision one line each, what it covers and when to read it.",
    tags: ["orientation", "index"],
  },
  "docs/design-system.md": {
    kind: "design",
    summary:
      "The closed value set — five type sizes, six spacing steps, one radius, twelve colour slots, two themes — and the checks that enforce it.",
    tags: ["design", "tokens", "themes", "contrast"],
  },
  "docs/TAXONOMY.md": {
    kind: "design",
    summary:
      "The two badge vocabularies — work status for projects, personal confidence for hobbies and skills — the never-mix rule, and the notebook's third axis.",
    tags: ["design", "content", "badges", "evidence"],
  },
  "docs/decisions/0001-closed-token-set.md": {
    kind: "decision",
    summary:
      "Why every design value is a closed, machine-checked set: 513 off-scale values became 0.",
    tags: ["decision", "design", "tokens"],
  },
  "docs/decisions/0002-replacing-four-library-components.md": {
    kind: "decision",
    summary:
      "Why four component-library demos were replaced with CSS and markup: each failed under prerender as a measurable defect.",
    tags: ["decision", "interaction", "prerender"],
  },
  "docs/decisions/0003-evidence-first.md": {
    kind: "decision",
    summary:
      "Why every claim sits at the level it reached, and exactly what that rule forbids.",
    tags: ["decision", "evidence", "content"],
  },
  "docs/decisions/0004-halftone-and-dither.md": {
    kind: "decision",
    summary:
      "Why the site's only image language is procedural dither and halftone, driven by the pointer.",
    tags: ["decision", "imagery", "motion"],
  },
  "vault/README.md": {
    kind: "guide",
    summary:
      "How the Obsidian vault is the build-time content source: frontmatter schemas for writing, library and explorations, and what fails the build.",
    tags: ["orientation", "content", "vault"],
  },
};

const REPO_ORDER = [
  "README.md",
  "CONTRIBUTING.md",
  "AGENTS.md",
  "DESIGN.md",
  "docs/INDEX.md",
  "docs/design-system.md",
  "docs/TAXONOMY.md",
  "docs/decisions/0001-closed-token-set.md",
  "docs/decisions/0002-replacing-four-library-components.md",
  "docs/decisions/0003-evidence-first.md",
  "docs/decisions/0004-halftone-and-dither.md",
  "vault/README.md",
];

function repoEntries() {
  const entries = [];
  for (const rel of REPO_ORDER) {
    const abs = join(root, rel);
    if (!existsSync(abs)) {
      console.error(`skip missing: ${rel}`);
      continue;
    }
    const text = readFileSync(abs, "utf8");
    const meta = REPO[rel];
    entries.push({
      id: rel.startsWith("docs/decisions/") ? slug(rel) : rel === "vault/README.md" ? "vault-readme" : slug(rel),
      title: firstHeading(text) || basename(rel),
      kind: meta.kind,
      path: rel,
      summary: meta.summary,
      status: "current",
      updated: gitDate(rel) || mtime(abs),
      tags: meta.tags,
    });
  }
  return entries;
}

// --- Captain working folders (--all) --------------------------------------

function walkDocs() {
  const entries = [];
  const art = join(homedir(), ".capy", "artifacts", "captain-hook");
  const drive = join(homedir(), ".capy", "drive", "captain-hook");

  const reportsDir = join(art, "reports");
  if (existsSync(reportsDir)) {
    for (const f of readdirSync(reportsDir).sort()) {
      if (!f.endsWith(".md")) continue;
      const abs = join(reportsDir, f);
      const text = readFileSync(abs, "utf8");
      entries.push({
        id: `report-${slug(f)}`,
        title: firstHeading(text) || f,
        kind: "report",
        path: abs,
        summary: outcomeLine(text),
        status: "historical",
        updated: mtime(abs),
        tags: ["report", "captain-artifacts"],
      });
    }
  }

  const handoffsDir = join(art, "handoffs");
  if (existsSync(handoffsDir)) {
    for (const d of readdirSync(handoffsDir).sort()) {
      const abs = join(handoffsDir, d);
      if (!statSync(abs).isDirectory()) continue;
      const files = readdirSync(abs);
      const readme = files.includes("README.md") ? join(abs, "README.md") : null;
      let summary = `${files.length} file(s): ${files.slice(0, 4).join(", ")}${files.length > 4 ? "…" : ""}`;
      if (readme) summary = outcomeLine(readFileSync(readme, "utf8"));
      entries.push({
        id: `handoff-${slug(d)}`,
        title: `Handoff — ${d}`,
        kind: "handoff",
        path: abs,
        summary: clip(summary),
        status: "historical",
        updated: mtime(abs),
        tags: ["handoff", "captain-artifacts"],
      });
    }
  }

  const rendersDir = join(art, "renders");
  if (existsSync(rendersDir)) {
    for (const d of readdirSync(rendersDir).sort()) {
      const abs = join(rendersDir, d);
      if (!statSync(abs).isDirectory()) continue;
      const imgs = readdirSync(abs).filter((f) => /\.(png|jpe?g|webp|gif)$/i.test(f));
      entries.push({
        id: `render-${slug(d)}`,
        title: `Renders — ${d}`,
        kind: "render",
        path: abs,
        summary: `${imgs.length} screenshot${imgs.length === 1 ? "" : "s"} at 1440 and 360, both themes.`,
        status: "historical",
        updated: mtime(abs),
        tags: ["render", "captain-artifacts"],
      });
    }
  }

  const plansDir = join(drive, "plans");
  if (existsSync(plansDir)) {
    for (const f of readdirSync(plansDir).sort()) {
      if (!f.endsWith(".md") || f === "INDEX.md") continue;
      const abs = join(plansDir, f);
      const text = readFileSync(abs, "utf8");
      entries.push({
        id: `plan-${slug(f)}`,
        title: firstHeading(text) || f,
        kind: "plan",
        path: abs,
        summary: outcomeLine(text),
        status: "current",
        updated: mtime(abs),
        tags: ["plan", "captain-drive"],
      });
    }
  }

  return entries;
}

// --- build ----------------------------------------------------------------

const KNOWN_KINDS = ["decision", "design", "plan", "guide", "report", "handoff", "render"];
const VALID_STATUS = ["current", "superseded", "historical"];

const all = [...repoEntries(), ...(wantAll ? walkDocs() : [])];

for (const e of all) {
  if (!KNOWN_KINDS.includes(e.kind)) throw new Error(`bad kind ${e.kind} for ${e.path}`);
  if (!VALID_STATUS.includes(e.status)) throw new Error(`bad status ${e.status} for ${e.path}`);
  if (!e.id || !e.title || !e.path || !e.summary) throw new Error(`incomplete entry ${e.path}`);
}

all.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));

writeFileSync(OUT, JSON.stringify(all, null, 2) + "\n");
console.log(
  `docs/documents.json — ${all.length} document(s)${wantAll ? " (incl. Captain folders)" : ""}`
);
const byKind = all.reduce((m, e) => ((m[e.kind] = (m[e.kind] || 0) + 1), m), {});
console.log(Object.entries(byKind).sort().map(([k, n]) => `  ${k}: ${n}`).join("\n"));
