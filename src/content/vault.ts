/**
 * The vault: markdown in `vault/`, read at build time.
 *
 * Obsidian opens `vault/` as a vault. The site reads the same files when it
 * builds, so there is one copy of every piece of writing and one history. The
 * loader is deliberately strict: a missing field, an unparseable date, a
 * duplicate slug or a wikilink to a note that does not exist fails the build
 * with the file and the field named. Nothing is defaulted, because a date the
 * author did not type is a claim the site would be making on their behalf.
 *
 * No YAML library: the frontmatter subset used here is mappings, sequences,
 * scalars and flow lists, and a small parser for that is easier to audit than
 * a dependency. See `vault/README.md` for the schema in the author's words.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import type { WritingBlock, WritingEntry, WritingKind, WritingNote } from "./writing";
import type { Book, BookLink, BookSection } from "./library";
import type { ExplorationEntry, ExplorationHolding, ExplorationState } from "./explorations";

type Raw = string | boolean | null | Raw[] | { [key: string]: Raw };

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

interface Line {
  indent: number;
  text: string;
  no: number;
}

interface ParsedFile {
  /** Path relative to the vault root, e.g. `writing/what-the-timer-measures.md`. */
  file: string;
  /** Basename without `.md`, the name Obsidian wikilinks resolve against. */
  name: string;
  data: Record<string, Raw>;
  body: string;
}

interface NoteRef {
  file: string;
  route: string;
  title: string;
}

function isRecord(value: Raw | undefined): value is Record<string, Raw> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isIsoDay(value: string): boolean {
  const match = ISO_DAY.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function monthYear(iso: string): string {
  const [year, month] = iso.split("-");
  return `${MONTHS[Number(month) - 1]} ${year}`;
}

function splitFlow(value: string): string[] {
  const parts: string[] = [];
  let current = "";
  let quote: string | null = null;
  let depth = 0;
  for (const char of value) {
    if (quote) {
      current += char;
      if (char === quote) quote = null;
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      current += char;
    } else if (char === "[") {
      depth += 1;
      current += char;
    } else if (char === "]") {
      depth -= 1;
      current += char;
    } else if (char === "," && depth === 0) {
      parts.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

function parseScalar(raw: string): Raw {
  const value = raw.trim();
  if (value === "true") return true;
  if (value === "false") return false;
  if (value === "null" || value === "~") return null;
  if (value === "[]") return [];
  if (value.startsWith("[") && value.endsWith("]")) {
    const inner = value.slice(1, -1).trim();
    return inner ? splitFlow(inner).map(parseScalar) : [];
  }
  if (value.startsWith('"') && value.endsWith('"') && value.length >= 2) {
    try {
      return JSON.parse(value);
    } catch {
      return value.slice(1, -1);
    }
  }
  if (value.startsWith("'") && value.endsWith("'") && value.length >= 2) {
    return value.slice(1, -1).replace(/''/g, "'");
  }
  return value;
}

function tokenizeYaml(source: string, file: string, errors: string[]): Line[] {
  const lines: Line[] = [];
  source.split("\n").forEach((raw, index) => {
    if (!raw.trim()) return;
    if (/^\s*#/.test(raw)) return;
    const indent = raw.match(/^ */)![0].length;
    if (raw.slice(0, indent).includes("\t")) {
      errors.push(`${file}: line ${index + 1}: indent with spaces, not tabs`);
      return;
    }
    lines.push({ indent, text: raw.slice(indent), no: index + 1 });
  });
  return lines;
}

function parseBlock(
  lines: Line[],
  start: number,
  indent: number,
  file: string,
  errors: string[],
): [Raw, number] {
  const first = lines[start];
  if (first.text === "-" || first.text.startsWith("- ")) {
    return parseSequence(lines, start, indent, file, errors);
  }
  return parseMapping(lines, start, indent, file, errors);
}

function parseMapping(
  lines: Line[],
  start: number,
  indent: number,
  file: string,
  errors: string[],
): [Record<string, Raw>, number] {
  const map: Record<string, Raw> = {};
  let i = start;
  while (i < lines.length) {
    const line = lines[i];
    if (line.indent < indent) break;
    if (line.indent > indent) {
      errors.push(`${file}: line ${line.no}: unexpected indentation`);
      i += 1;
      continue;
    }
    if (line.text === "-" || line.text.startsWith("- ")) break;
    const match = /^([A-Za-z0-9_-]+):(?:\s+(.*))?$/.exec(line.text);
    if (!match) {
      errors.push(`${file}: line ${line.no}: expected "key: value", got "${line.text}"`);
      i += 1;
      continue;
    }
    const key = match[1];
    const rest = (match[2] ?? "").trim();
    if (Object.prototype.hasOwnProperty.call(map, key)) {
      errors.push(`${file}: line ${line.no}: duplicate field "${key}"`);
    }
    i += 1;
    if (rest === "") {
      if (i < lines.length && lines[i].indent > indent) {
        const [value, next] = parseBlock(lines, i, lines[i].indent, file, errors);
        map[key] = value;
        i = next;
      } else {
        map[key] = null;
      }
    } else if (rest === "|" || rest === ">" || rest === "|-" || rest === ">-") {
      errors.push(
        `${file}: line ${line.no}: field "${key}": block scalars are not supported; keep the value on one line`,
      );
      map[key] = null;
    } else {
      map[key] = parseScalar(rest);
    }
  }
  return [map, i];
}

function parseSequence(
  lines: Line[],
  start: number,
  indent: number,
  file: string,
  errors: string[],
): [Raw[], number] {
  const list: Raw[] = [];
  let i = start;
  while (i < lines.length) {
    const line = lines[i];
    if (line.indent < indent) break;
    if (line.indent > indent) {
      errors.push(`${file}: line ${line.no}: unexpected indentation`);
      i += 1;
      continue;
    }
    if (!(line.text === "-" || line.text.startsWith("- "))) break;
    const rest = line.text === "-" ? "" : line.text.slice(2).trim();
    i += 1;
    if (rest === "") {
      if (i < lines.length && lines[i].indent > indent) {
        const [value, next] = parseBlock(lines, i, lines[i].indent, file, errors);
        list.push(value);
        i = next;
      } else {
        list.push(null);
      }
    } else if (/^[A-Za-z0-9_-]+:(?:\s|$)/.test(rest)) {
      const map: Record<string, Raw> = {};
      const match = /^([A-Za-z0-9_-]+):(?:\s+(.*))?$/.exec(rest)!;
      const key = match[1];
      const value = (match[2] ?? "").trim();
      if (value === "") {
        if (i < lines.length && lines[i].indent > indent) {
          const [nested, next] = parseBlock(lines, i, lines[i].indent, file, errors);
          map[key] = nested;
          i = next;
        } else {
          map[key] = null;
        }
      } else {
        map[key] = parseScalar(value);
      }
      if (i < lines.length && lines[i].indent > indent) {
        const [more, next] = parseMapping(lines, i, lines[i].indent, file, errors);
        Object.assign(map, more);
        i = next;
      }
      list.push(map);
    } else {
      list.push(parseScalar(rest));
    }
  }
  return [list, i];
}

function splitFrontmatter(
  raw: string,
  file: string,
  errors: string[],
): { data: Record<string, Raw>; body: string } {
  const text = raw.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
  const lines = text.split("\n");
  if (lines[0] !== "---") {
    errors.push(`${file}: missing frontmatter: the file must start with a line containing only ---`);
    return { data: {}, body: text };
  }
  let close = -1;
  for (let i = 1; i < lines.length; i += 1) {
    if (lines[i] === "---") {
      close = i;
      break;
    }
  }
  if (close === -1) {
    errors.push(`${file}: frontmatter is not closed: add a line containing only --- after the fields`);
    return { data: {}, body: text };
  }
  const yaml = lines.slice(1, close).join("\n");
  const body = lines
    .slice(close + 1)
    .join("\n")
    .replace(/^\n+/, "")
    .replace(/\s+$/, "");
  const parsed = parseMapping(tokenizeYaml(yaml, file, errors), 0, 0, file, errors);
  return { data: parsed[0], body };
}

function walkMarkdown(dir: string, vaultRoot: string): string[] {
  let entries: string[];
  try {
    entries = readdirSync(dir);
  } catch {
    return [];
  }
  const files: string[] = [];
  for (const entry of entries.sort()) {
    if (entry.startsWith(".") || entry.startsWith("_")) continue;
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) {
      files.push(...walkMarkdown(path, vaultRoot));
    } else if (entry.endsWith(".md")) {
      files.push(relative(vaultRoot, path).split(sep).join("/"));
    }
  }
  return files;
}

function walkAttachments(dir: string, root: string): string[] {
  let entries: string[];
  try {
    entries = readdirSync(dir);
  } catch {
    return [];
  }
  const files: string[] = [];
  for (const entry of entries.sort()) {
    if (entry.startsWith(".") || entry.startsWith("_")) continue;
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) {
      files.push(...walkAttachments(path, root));
    } else {
      files.push(relative(root, path).split(sep).join("/"));
    }
  }
  return files;
}

function readVault(vaultRoot: string, errors: string[]): ParsedFile[] {
  const files: ParsedFile[] = [];
  for (const folder of ["writing", "library", "explorations"]) {
    for (const file of walkMarkdown(join(vaultRoot, folder), vaultRoot)) {
      const raw = readFileSync(join(vaultRoot, file), "utf8");
      const { data, body } = splitFrontmatter(raw, file, errors);
      const name = file.split("/").pop()!.replace(/\.md$/, "");
      files.push({ file, name, data, body });
    }
  }
  return files;
}

function checkKeys(
  data: Record<string, Raw>,
  allowed: readonly string[],
  file: string,
  errors: string[],
) {
  for (const key of Object.keys(data)) {
    if (!allowed.includes(key)) {
      errors.push(
        `${file}: unknown field "${key}" (allowed: ${allowed.join(", ")})`,
      );
    }
  }
}

function requiredString(
  data: Record<string, Raw>,
  key: string,
  file: string,
  errors: string[],
): string | undefined {
  const value = data[key];
  if (value === undefined || value === null) {
    errors.push(`${file}: field "${key}" is required`);
    return undefined;
  }
  if (typeof value !== "string" || value.trim() === "") {
    errors.push(`${file}: field "${key}" must be a non-empty string`);
    return undefined;
  }
  return value.trim();
}

function optionalString(
  data: Record<string, Raw>,
  key: string,
  file: string,
  errors: string[],
): string | undefined {
  const value = data[key];
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "string" || value.trim() === "") {
    errors.push(`${file}: field "${key}" must be a non-empty string when present`);
    return undefined;
  }
  return value.trim();
}

function requiredSlug(
  data: Record<string, Raw>,
  file: string,
  errors: string[],
): string | undefined {
  const slug = requiredString(data, "slug", file, errors);
  if (slug !== undefined && !SLUG.test(slug)) {
    errors.push(
      `${file}: field "slug": "${slug}" must be lowercase letters, digits and single hyphens`,
    );
    return undefined;
  }
  return slug;
}

function stringList(
  data: Record<string, Raw>,
  key: string,
  file: string,
  errors: string[],
  options: { required: boolean; allowEmpty: boolean },
): string[] | undefined {
  const value = data[key];
  if (value === undefined || value === null) {
    if (options.required) errors.push(`${file}: field "${key}" is required`);
    return undefined;
  }
  if (!Array.isArray(value)) {
    errors.push(`${file}: field "${key}" must be a list of strings`);
    return undefined;
  }
  const items: string[] = [];
  value.forEach((item, index) => {
    if (typeof item !== "string" || item.trim() === "") {
      errors.push(`${file}: field "${key}[${index}]" must be a non-empty string`);
    } else {
      items.push(item.trim());
    }
  });
  if (!options.allowEmpty && items.length === 0) {
    errors.push(`${file}: field "${key}" must contain at least one entry`);
  }
  return items;
}

function optionalOrder(
  data: Record<string, Raw>,
  file: string,
  errors: string[],
): number | undefined {
  const value = data.order;
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "string" || !/^-?\d+$/.test(value.trim())) {
    errors.push(`${file}: field "order" must be a whole number`);
    return undefined;
  }
  return Number(value.trim());
}

function parseWritingBody(
  body: string,
  file: string,
  attachments: string[],
  errors: string[],
): { blocks: WritingBlock[]; footnotes: Map<number, string> } {
  const lines = body.split("\n");
  const footnotes = new Map<number, string>();
  const content: string[] = [];
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const definition = /^\[\^(\d+)\]:\s*(.*)$/.exec(line);
    if (definition) {
      const id = Number(definition[1]);
      if (footnotes.has(id)) {
        errors.push(`${file}: duplicate footnote definition [^${id}]`);
      }
      let text = definition[2].trim();
      while (i + 1 < lines.length && /^(?: {2,}|\t)\S/.test(lines[i + 1])) {
        i += 1;
        text += ` ${lines[i].trim()}`;
      }
      footnotes.set(id, text);
      continue;
    }
    content.push(line);
  }

  const blocks: WritingBlock[] = [];
  let i = 0;
  while (i < content.length) {
    const line = content[i];
    if (!line.trim()) {
      i += 1;
      continue;
    }
    const trimmed = line.trim();
    const embed = /^!\[\[([^\[\]]+)\]\]$/.exec(trimmed);
    const markdownImage = /^!\[([^\]]*)\]\(([^)]+)\)$/.exec(trimmed);
    if (embed || markdownImage) {
      const inner = embed ? embed[1] : "";
      const target = embed ? inner.split("|")[0] : markdownImage![2];
      const rawAlt = embed ? inner.split("|").slice(1).join("|") : markdownImage![1];
      const alt = /^\d+(?:x\d+)?$/.test(rawAlt.trim()) ? "" : rawAlt.trim();
      const src = resolveAttachment(target, file, `body line ${i + 1}`, attachments, errors);
      if (src) blocks.push({ type: "image", src, alt });
      i += 1;
      continue;
    }
    const heading = /^#{1,6}\s+(.*)$/.exec(line);
    if (heading) {
      const text = heading[1].trim();
      if (!text) errors.push(`${file}: empty heading`);
      else blocks.push({ type: "heading", text });
      i += 1;
      continue;
    }
    if (/^>\s?/.test(line)) {
      const quoteLines: string[] = [];
      while (i < content.length && /^>\s?/.test(content[i])) {
        quoteLines.push(content[i].replace(/^>\s?/, ""));
        i += 1;
      }
      const nonEmpty = quoteLines.map((entry) => entry.trim()).filter(Boolean);
      const callout = /^\[!(aside|note)\]\s*(.*)$/i.exec(nonEmpty[0] ?? "");
      if (callout) {
        const text = [callout[2], ...nonEmpty.slice(1)].filter(Boolean).join(" ");
        if (!text) errors.push(`${file}: empty aside`);
        else blocks.push({ type: "aside", text });
      } else {
        let attribution: string | undefined;
        if (nonEmpty.length > 1 && /^—\s+/.test(nonEmpty[nonEmpty.length - 1])) {
          attribution = nonEmpty.pop()!.replace(/^—\s+/, "").trim();
        }
        const text = nonEmpty.join(" ").trim();
        if (!text) {
          errors.push(`${file}: empty quote block`);
        } else if (attribution) {
          blocks.push({ type: "quote", text, attribution });
        } else {
          blocks.push({ type: "quote", text });
        }
      }
      continue;
    }
    if (/^[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < content.length && /^[-*]\s+/.test(content[i])) {
        let item = content[i].replace(/^[-*]\s+/, "").trim();
        i += 1;
        while (
          i < content.length &&
          /^(?: {2,}|\t)\S/.test(content[i]) &&
          !/^[-*]\s+/.test(content[i].trim())
        ) {
          item += ` ${content[i].trim()}`;
          i += 1;
        }
        items.push(item);
      }
      blocks.push({ type: "list", items });
      continue;
    }
    const paragraph: string[] = [];
    while (
      i < content.length &&
      content[i].trim() &&
      !/^#{1,6}\s+/.test(content[i]) &&
      !/^>\s?/.test(content[i]) &&
      !/^[-*]\s+/.test(content[i])
    ) {
      if (/!\[\[|!\[[^\]]*\]\(/.test(content[i])) {
        errors.push(`${file}: image embeds must be on their own line`);
      }
      paragraph.push(content[i].trim());
      i += 1;
    }
    blocks.push({ type: "paragraph", text: paragraph.join(" ") });
  }

  return { blocks, footnotes };
}

function resolveWikilinks(
  text: string,
  file: string,
  field: string,
  notes: Map<string, NoteRef>,
  errors: string[],
  mode: "link" | "plain",
): string {
  return text.replace(/\[\[([^\[\]]+)\]\]/g, (whole, inner: string) => {
    const [targetPart, labelPart] = inner.split("|");
    const target = targetPart.split("#")[0].trim();
    const label = (labelPart ?? targetPart).trim();
    if (!target) {
      errors.push(`${file}: field "${field}": empty wikilink ${whole}`);
      return whole;
    }
    const note = notes.get(target.toLowerCase());
    if (!note) {
      errors.push(
        `${file}: field "${field}": broken wikilink [[${target}]] — no note named "${target}" in the vault`,
      );
      return whole;
    }
    return mode === "link" ? `[${label}](${note.route})` : label;
  });
}

function resolveAttachment(
  target: string,
  file: string,
  field: string,
  attachments: string[],
  errors: string[],
): string | undefined {
  const cleaned = target
    .trim()
    .replace(/^\.?\//, "")
    .replace(/^attachments\//, "");
  if (!cleaned) {
    errors.push(`${file}: field "${field}": empty attachment reference`);
    return undefined;
  }
  const matches = cleaned.includes("/")
    ? attachments.filter((path) => path === cleaned)
    : attachments.filter((path) => path.split("/").pop() === cleaned);
  if (matches.length === 0) {
    errors.push(
      `${file}: field "${field}": attachment "${target.trim()}" not found in vault/attachments`,
    );
    return undefined;
  }
  if (matches.length > 1) {
    errors.push(
      `${file}: field "${field}": attachment "${target.trim()}" is ambiguous (${matches.join(", ")})`,
    );
    return undefined;
  }
  return `/attachments/${matches[0].split("/").map(encodeURIComponent).join("/")}`;
}

function collectFootnoteRefs(text: string): number[] {
  const ids: number[] = [];
  for (const match of text.matchAll(/\[\^(\d+)\]/g)) ids.push(Number(match[1]));
  return ids;
}

interface WritingDraft {
  file: string;
  slug: string;
  title: string;
  kind: WritingKind;
  topic: string;
  dateISO: string;
  excerpt: string;
  firstEntry?: boolean;
  blocks: WritingBlock[];
  footnotes: Map<number, string>;
}

interface LibraryDraft {
  file: string;
  order?: number;
  book: Book;
}

interface ExplorationDraft {
  file: string;
  order?: number;
  entry: ExplorationEntry;
}

function buildNotesRegistry(
  files: ParsedFile[],
  errors: string[],
): Map<string, NoteRef> {
  const notes = new Map<string, NoteRef>();
  for (const parsed of files) {
    const folder = parsed.file.split("/")[0];
    const slugValue = parsed.data.slug;
    const slug = typeof slugValue === "string" ? slugValue.trim() : "";
    const titleValue = parsed.data.title ?? parsed.data.question;
    const title = typeof titleValue === "string" ? titleValue.trim() : parsed.name;
    const route =
      folder === "writing"
        ? `/gallery/writing/${slug}`
        : folder === "library"
          ? `/gallery#book-${slug}`
          : `/explorations#${slug}`;
    const keys = new Set([parsed.name.toLowerCase()]);
    if (slug) keys.add(slug.toLowerCase());
    for (const key of keys) {
      const existing = notes.get(key);
      if (existing && existing.file !== parsed.file) {
        errors.push(
          `${parsed.file}: duplicate note name "${key}" (also ${existing.file}); wikilinks need one note per name`,
        );
      } else {
        notes.set(key, { file: parsed.file, route, title });
      }
    }
  }
  return notes;
}

/**
 * One vault, parsed once per root. The three content loaders read the same
 * `vault/` tree, so without the cache a process that imports all three parses
 * every note three times before the first page renders.
 */
let vaultCache: {
  root: string;
  content: { writing: WritingEntry[]; books: Book[]; explorations: ExplorationEntry[] };
} | null = null;

function loadVault(vaultRoot: string): {
  writing: WritingEntry[];
  books: Book[];
  explorations: ExplorationEntry[];
} {
  if (vaultCache && vaultCache.root === vaultRoot) return vaultCache.content;
  const errors: string[] = [];
  const files = readVault(vaultRoot, errors);
  const notes = buildNotesRegistry(files, errors);
  const attachments = walkAttachments(
    join(vaultRoot, "attachments"),
    join(vaultRoot, "attachments"),
  );

  const writingDrafts: WritingDraft[] = [];
  const libraryDrafts: LibraryDraft[] = [];
  const explorationDrafts: ExplorationDraft[] = [];
  const seenSlugs = new Map<string, string>();

  for (const parsed of files) {
    const { file, data, body } = parsed;
    const folder = file.split("/")[0];

    const slug = requiredSlug(data, file, errors);
    if (slug) {
      const existing = seenSlugs.get(slug);
      if (existing) {
        errors.push(`${file}: duplicate slug "${slug}" (also ${existing})`);
      } else {
        seenSlugs.set(slug, file);
      }
    }

    if (folder === "writing") {
      checkKeys(
        data,
        ["title", "slug", "kind", "topic", "date", "excerpt", "firstEntry"],
        file,
        errors,
      );
      const title = requiredString(data, "title", file, errors);
      const kindValue = requiredString(data, "kind", file, errors);
      let kind: WritingKind | undefined;
      if (kindValue !== undefined) {
        if (kindValue === "article" || kindValue === "note") kind = kindValue;
        else errors.push(`${file}: field "kind" must be "article" or "note", got "${kindValue}"`);
      }
      const topic = requiredString(data, "topic", file, errors);
      const dateValue = requiredString(data, "date", file, errors);
      let dateISO: string | undefined;
      if (dateValue !== undefined) {
        if (isIsoDay(dateValue)) dateISO = dateValue;
        else {
          errors.push(
            `${file}: field "date": "${dateValue}" is not a real date in YYYY-MM-DD form`,
          );
        }
      }
      const excerpt = requiredString(data, "excerpt", file, errors);
      let firstEntry: boolean | undefined;
      if (data.firstEntry !== undefined && data.firstEntry !== null) {
        if (typeof data.firstEntry !== "boolean") {
          errors.push(`${file}: field "firstEntry" must be true or false`);
        } else {
          firstEntry = data.firstEntry;
        }
      }
      const { blocks, footnotes } = parseWritingBody(body, file, attachments, errors);
      if (blocks.length === 0) {
        errors.push(`${file}: body is empty; a writing note needs at least one paragraph`);
      }
      if (slug && title && kind && topic && dateISO && excerpt) {
        writingDrafts.push({
          file,
          slug,
          title,
          kind,
          topic,
          dateISO,
          excerpt,
          firstEntry,
          blocks,
          footnotes,
        });
      }
    } else if (folder === "library") {
      checkKeys(
        data,
        [
          "slug",
          "title",
          "author",
          "section",
          "about",
          "read",
          "review",
          "links",
          "cover",
          "isbn",
          "order",
        ],
        file,
        errors,
      );
      if (body.trim()) {
        errors.push(
          `${file}: library notes keep their review in the "review" list; the markdown body is not read`,
        );
      }
      const title = requiredString(data, "title", file, errors);
      const author = requiredString(data, "author", file, errors);
      const sectionValue = requiredString(data, "section", file, errors);
      let section: BookSection | undefined;
      if (sectionValue !== undefined) {
        if (sectionValue === "non-fiction" || sectionValue === "fiction") {
          section = sectionValue;
        } else {
          errors.push(
            `${file}: field "section" must be "non-fiction" or "fiction", got "${sectionValue}"`,
          );
        }
      }
      const about = optionalString(data, "about", file, errors);
      const read = optionalString(data, "read", file, errors);
      const review = stringList(data, "review", file, errors, {
        required: false,
        allowEmpty: false,
      });
      let links: BookLink[] | undefined;
      if (data.links !== undefined && data.links !== null) {
        if (!Array.isArray(data.links)) {
          errors.push(`${file}: field "links" must be a list of { label, href }`);
        } else {
          links = [];
          data.links.forEach((item, index) => {
            if (!isRecord(item)) {
              errors.push(`${file}: field "links[${index}]" must be a map with label and href`);
              return;
            }
            for (const key of Object.keys(item)) {
              if (key !== "label" && key !== "href") {
                errors.push(`${file}: field "links[${index}]": unknown field "${key}"`);
              }
            }
            const label = requiredString(item, "label", `${file} links[${index}]`, errors);
            const href = requiredString(item, "href", `${file} links[${index}]`, errors);
            if (label && href) links!.push({ label, href });
          });
        }
      }
      const order = optionalOrder(data, file, errors);
      const isbnValue = data.isbn === undefined || data.isbn === null ? undefined : optionalString(data, "isbn", file, errors);
      let isbn: string | undefined;
      if (isbnValue !== undefined) {
        if (/^[0-9Xx][0-9Xx-]{8,16}$/.test(isbnValue.trim())) isbn = isbnValue.trim();
        else errors.push(`${file}: field "isbn": "${isbnValue}" is not an ISBN (digits, hyphens, a trailing X)`);
      }
      let cover: { src: string; source?: string; colour?: string } | undefined;
      if (data.cover !== undefined && data.cover !== null) {
        if (!isRecord(data.cover)) {
          errors.push(`${file}: field "cover" must be a map with src, and optionally source and colour`);
        } else {
          for (const key of Object.keys(data.cover)) {
            if (key !== "src" && key !== "source" && key !== "colour") {
              errors.push(`${file}: field "cover": unknown field "${key}"`);
            }
          }
          const src = requiredString(data.cover, "src", `${file} cover`, errors);
          const sourceValue = data.cover.source === undefined || data.cover.source === null ? undefined : requiredString(data.cover, "source", `${file} cover`, errors);
          const colourValue = data.cover.colour === undefined || data.cover.colour === null ? undefined : requiredString(data.cover, "colour", `${file} cover`, errors);
          let source: string | undefined;
          if (sourceValue !== undefined && !sourceValue.startsWith("https://")) {
            errors.push(`${file}: field "cover".source must be an https URL`);
          } else {
            source = sourceValue;
          }
          let colour: string | undefined;
          if (colourValue !== undefined && !/^#[0-9A-Fa-f]{6}$/.test(colourValue)) {
            errors.push(`${file}: field "cover".colour must be a #rrggbb hex colour`);
          } else {
            colour = colourValue;
          }
          if (src) cover = { src, ...(source ? { source } : {}), ...(colour ? { colour } : {}) };
        }
      }
      if (slug && title && author && section) {
        const book: Book = { slug, title, author, section };
        if (about !== undefined) book.about = about;
        if (read !== undefined) book.read = read;
        if (review && review.length > 0) book.review = review;
        if (links && links.length > 0) book.links = links;
        if (cover) book.cover = cover;
        if (isbn !== undefined) book.isbn = isbn;
        libraryDrafts.push({ file, order, book });
      }
    } else if (folder === "explorations") {
      checkKeys(
        data,
        [
          "slug",
          "question",
          "state",
          "since",
          "on",
          "tried",
          "found",
          "open",
          "holding",
          "order",
        ],
        file,
        errors,
      );
      if (body.trim()) {
        errors.push(
          `${file}: exploration notes keep their fields in the frontmatter; the markdown body is not read`,
        );
      }
      const question = requiredString(data, "question", file, errors);
      const stateValue = requiredString(data, "state", file, errors);
      let state: ExplorationState | undefined;
      if (stateValue !== undefined) {
        if (stateValue === "open" || stateValue === "parked" || stateValue === "resolved") {
          state = stateValue;
        } else {
          errors.push(
            `${file}: field "state" must be "open", "parked" or "resolved", got "${stateValue}"`,
          );
        }
      }
      const since = requiredString(data, "since", file, errors);
      const on = requiredString(data, "on", file, errors);
      const tried = stringList(data, "tried", file, errors, {
        required: true,
        allowEmpty: true,
      });
      const found = stringList(data, "found", file, errors, {
        required: true,
        allowEmpty: true,
      });
      const open = stringList(data, "open", file, errors, {
        required: true,
        allowEmpty: true,
      });
      let holding: ExplorationHolding | undefined;
      if (data.holding === undefined || data.holding === null) {
        errors.push(`${file}: field "holding" is required`);
      } else if (!isRecord(data.holding)) {
        errors.push(`${file}: field "holding" must be a map`);
      } else {
        const keys = Object.keys(data.holding);
        if (keys.includes("have")) {
          for (const key of keys) {
            if (key !== "have") {
              errors.push(`${file}: field "holding": cannot mix "have" with "${key}"`);
            }
          }
          const have = requiredString(data.holding, "have", `${file} holding`, errors);
          if (have) holding = { have };
        } else {
          for (const key of keys) {
            if (!["href", "label", "detail"].includes(key)) {
              errors.push(`${file}: field "holding": unknown field "${key}"`);
            }
          }
          const href = requiredString(data.holding, "href", `${file} holding`, errors);
          const label = requiredString(data.holding, "label", `${file} holding`, errors);
          const detail = requiredString(data.holding, "detail", `${file} holding`, errors);
          if (href && label && detail) holding = { href, label, detail };
        }
      }
      const order = optionalOrder(data, file, errors);
      if (slug && question && state && since && on && tried && found && open && holding) {
        const entry: ExplorationEntry = {
          slug,
          question,
          state,
          since,
          on,
          tried,
          found,
          open,
          holding,
        };
        explorationDrafts.push({ file, order, entry });
      }
    }
  }

  const writing: WritingEntry[] = [];
  for (const draft of writingDrafts) {
    const resolve = (text: string, field: string, mode: "link" | "plain") =>
      resolveWikilinks(text, draft.file, field, notes, errors, mode);

    const referenced = new Set<number>();
    const blocks: WritingBlock[] = draft.blocks.map((block, index) => {
      const field = `body[${index}]`;
      if (block.type === "image") return block;
      if (block.type === "list") {
        return {
          type: "list",
          items: block.items.map((item, itemIndex) => {
            for (const id of collectFootnoteRefs(item)) referenced.add(id);
            return resolve(item, `${field}.items[${itemIndex}]`, "link");
          }),
        };
      }
      if (block.type === "quote") {
        const text = resolve(block.text, `${field}.text`, "link");
        if (block.attribution) {
          return {
            type: "quote",
            text,
            attribution: resolve(block.attribution, `${field}.attribution`, "plain"),
          };
        }
        return { type: "quote", text };
      }
      for (const id of collectFootnoteRefs(block.text)) referenced.add(id);
      return { ...block, text: resolve(block.text, `${field}.text`, "link") };
    });

    const notesOut: WritingNote[] = [];
    for (const [id, text] of [...draft.footnotes.entries()].sort((a, b) => a[0] - b[0])) {
      if (!referenced.has(id)) {
        errors.push(`${draft.file}: footnote [^${id}] is defined but never referenced in the body`);
      }
      notesOut.push({ id, text: resolve(text, `footnote [^${id}]`, "link") });
    }
    for (const id of referenced) {
      if (!draft.footnotes.has(id)) {
        errors.push(`${draft.file}: footnote reference [^${id}] has no definition`);
      }
    }

    const entry: WritingEntry = {
      slug: draft.slug,
      title: draft.title,
      kind: draft.kind,
      topic: draft.topic,
      date: monthYear(draft.dateISO),
      dateISO: draft.dateISO,
      excerpt: resolve(draft.excerpt, "excerpt", "plain"),
      body: blocks,
    };
    if (draft.firstEntry !== undefined) entry.firstEntry = draft.firstEntry;
    if (notesOut.length > 0) entry.notes = notesOut;
    writing.push(entry);
  }
  writing.sort((a, b) =>
    a.dateISO < b.dateISO ? 1 : a.dateISO > b.dateISO ? -1 : a.slug.localeCompare(b.slug),
  );

  const books: Book[] = [];
  for (const draft of libraryDrafts) {
    const book = draft.book;
    if (book.review) {
      book.review = book.review.map((paragraph, index) =>
        resolveWikilinks(paragraph, draft.file, `review[${index}]`, notes, errors, "plain"),
      );
    }
    if (book.links) {
      book.links = book.links.map((link, index) => ({
        label: resolveWikilinks(link.label, draft.file, `links[${index}].label`, notes, errors, "plain"),
        href: link.href,
      }));
    }
    books.push(book);
  }
  const libraryOrder = new Map(libraryDrafts.map((draft) => [draft.book.slug, draft.order]));
  books.sort((a, b) => {
    const orderA = libraryOrder.get(a.slug) ?? Number.MAX_SAFE_INTEGER;
    const orderB = libraryOrder.get(b.slug) ?? Number.MAX_SAFE_INTEGER;
    return orderA - orderB || a.slug.localeCompare(b.slug);
  });

  const explorations: ExplorationEntry[] = [];
  for (const draft of explorationDrafts) {
    const entry = draft.entry;
    const resolve = (text: string, field: string) =>
      resolveWikilinks(text, draft.file, field, notes, errors, "plain");
    entry.question = resolve(entry.question, "question");
    entry.on = resolve(entry.on, "on");
    entry.tried = entry.tried.map((item, index) => resolve(item, `tried[${index}]`));
    entry.found = entry.found.map((item, index) => resolve(item, `found[${index}]`));
    entry.open = entry.open.map((item, index) => resolve(item, `open[${index}]`));
    if ("have" in entry.holding) {
      entry.holding = { have: resolve(entry.holding.have, "holding.have") };
    } else {
      entry.holding = {
        href: entry.holding.href,
        label: resolve(entry.holding.label, "holding.label"),
        detail: resolve(entry.holding.detail, "holding.detail"),
      };
    }
    explorations.push(entry);
  }
  const explorationOrder = new Map(
    explorationDrafts.map((draft) => [draft.entry.slug, draft.order]),
  );
  explorations.sort((a, b) => {
    const orderA = explorationOrder.get(a.slug) ?? Number.MAX_SAFE_INTEGER;
    const orderB = explorationOrder.get(b.slug) ?? Number.MAX_SAFE_INTEGER;
    return orderA - orderB || a.slug.localeCompare(b.slug);
  });

  if (errors.length > 0) {
    throw new Error(
      `vault validation failed (${errors.length} ${errors.length === 1 ? "problem" : "problems"}):\n` +
        errors.map((error) => `  - ${error}`).join("\n"),
    );
  }

  const content = { writing, books, explorations };
  vaultCache = { root: vaultRoot, content };
  return content;
}

function vaultRoot(): string {
  return join(process.cwd(), "vault");
}

export function loadWritingEntries(root: string = vaultRoot()): WritingEntry[] {
  return loadVault(root).writing;
}

export function loadBooks(root: string = vaultRoot()): Book[] {
  return loadVault(root).books;
}

export function loadExplorations(root: string = vaultRoot()): ExplorationEntry[] {
  return loadVault(root).explorations;
}

/**
 * The Gallery's photographs, one note per image under `vault/gallery/`.
 *
 * The drop-in format: the image file goes under `public/gallery/`, the note
 * names it, and every caption field stays optional — an untitled photograph
 * is rendered with the caption slot shown, never with an invented caption.
 * `order` is optional; without it the notes sort by name, so the canvas is
 * deterministic from build to build.
 */
export type GalleryPhotograph = {
  slug: string;
  /** The served path under `public/gallery/`, e.g. `/gallery/corridor.webp`. */
  image: string;
  title?: string;
  year?: string;
};

export function loadGalleryPhotographs(root: string = vaultRoot()): GalleryPhotograph[] {
  const dir = join(root, "gallery");
  if (!statSync(dir, { throwIfNoEntry: false })?.isDirectory()) return [];

  const errors: string[] = [];
  const drafts: Array<{ file: string; order: number | undefined; photo: GalleryPhotograph }> = [];

  for (const file of walkMarkdown(dir, root)) {
    /* turbopackIgnore keeps the tracer out of the whole-project warning the
       other vault loaders already draw; the vault folder is carried by
       `outputFileTracingIncludes`, not by call-site tracing. */
    const raw = readFileSync(join(/*turbopackIgnore: true*/ root, file), "utf8");
    const { data, body } = splitFrontmatter(raw, file, errors);
    const name = file.split("/").pop()!.replace(/\.md$/, "");

    if (body.trim()) {
      errors.push(
        `${file}: photograph notes keep their fields in the frontmatter; the markdown body is not read`,
      );
    }

    for (const key of Object.keys(data)) {
      if (!["slug", "image", "title", "year", "order"].includes(key)) {
        errors.push(`${file}: unknown field "${key}"`);
      }
    }
    const slug = (typeof data.slug === "string" ? data.slug.trim() : "") || name;
    const image = requiredString(data, "image", file, errors);
    const title = optionalString(data, "title", file, errors);
    const year = optionalString(data, "year", file, errors);
    const order = optionalOrder(data, file, errors);

    if (image) {
      if (image.startsWith("/") || image.includes("/") || image.includes("..")) {
        errors.push(`${file}: field "image" is a bare filename under public/gallery/, not a path`);
      } else {
        drafts.push({
          file,
          order,
          photo: { slug, image: `/gallery/${image}`, title, year },
        });
      }
    }
  }

  drafts.sort(
    (a, b) =>
      (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER) ||
      a.photo.slug.localeCompare(b.photo.slug),
  );

  if (errors.length > 0) {
    throw new Error(
      `vault/gallery validation failed (${errors.length} ${errors.length === 1 ? "problem" : "problems"}):\n` +
        errors.map((error) => `  - ${error}`).join("\n"),
    );
  }

  return drafts.map((draft) => draft.photo);
}
