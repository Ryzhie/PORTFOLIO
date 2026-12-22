import { fileDates } from "@/content/revisions";
import { routePaths, type RoutePath } from "@/content/site";
import { archiveItems } from "./archive";
import { newestDay } from "./dates";

/**
 * When the site says a page changed, and on what authority.
 *
 * Two kinds of date exist here and they are not interchangeable:
 *
 *   - A date the content prints — an essay's publication day, a certificate's
 *     date on the paper. Those are facts about the world and they are written
 *     by hand in `src/content/`.
 *   - A date the *file* changed, read from git into `src/content/revisions.ts`
 *     by `npm run dates`. Those are facts about the repository. They are the
 *     only honest source for "last updated", because a hand-typed one is a
 *     claim about the author's memory.
 *
 * Nothing in the site turns a file date into a claim about a project, a piece
 * of writing or a hobby. A file date says one thing: this page's copy changed
 * on this day.
 */

/** The files whose text is each route. Flip any one and the page changed. */
const ROUTE_FILES: Record<RoutePath, readonly string[]> = {
  "/": ["src/app/(site)/page.tsx", "src/content/site.ts"],
  "/projects": ["src/app/(site)/projects/page.tsx", "src/content/projects.ts"],
  "/explorations": [
    "src/app/(site)/explorations/page.tsx",
    "src/content/hobbies.ts",
  ],
  "/gallery": [
    "src/app/(site)/gallery/page.tsx",
    "src/content/library.ts",
    "src/content/writing.ts",
  ],
  "/journey": [
    "src/app/(site)/journey/page.tsx",
    "src/content/profile.ts",
    "src/content/certificates.ts",
  ],
  "/socials": ["src/app/(socials)/socials/page.tsx", "src/content/site.ts"],
  "/about": ["src/app/(site)/about/page.tsx", "src/content/about.ts"],
};

/**
 * Vault folders whose notes are the copy for a route. Every markdown file under
 * the folder counts, so a new note moves the route without editing this table.
 * The gallery reads three folders: the essays, the shelf and the photographs.
 */
const VAULT_ROUTES: Partial<Record<RoutePath, readonly string[]>> = {
  "/gallery": ["vault/writing/", "vault/library/", "vault/gallery/"],
  "/explorations": ["vault/explorations/"],
};

/** The day a route's copy last changed, or undefined where git could not say. */
export function routeRevised(path: RoutePath): string | undefined {
  const prefixes = VAULT_ROUTES[path];
  const vaultFiles = prefixes?.length
    ? Object.keys(fileDates).filter((file) =>
        prefixes.some((prefix) => file.startsWith(prefix)),
      )
    : [];
  return newestDay(
    ...ROUTE_FILES[path].map((file) => fileDates[file]),
    ...vaultFiles.map((file) => fileDates[file]),
  );
}

/** The day the project register last changed. Datable to the file, not a record. */
export const projectsRevised = newestDay(fileDates["src/content/projects.ts"]);

/** A piece of writing is dated by its own publication day, not by the file. */
export function writingRevised(entry: { dateISO: string }): string {
  return entry.dateISO;
}

/**
 * The newest day anything on the site changed, which is what the footer prints.
 * It takes the route revisions plus every dated entry in `archiveItems`, so a
 * new kind of entry counts the day it lands without a second edit here.
 */
export const siteUpdated = newestDay(
  ...routePaths.map(routeRevised),
  ...archiveItems.map((entry) => entry.dateISO),
);
