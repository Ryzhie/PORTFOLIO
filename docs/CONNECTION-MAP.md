# CONNECTION-MAP — how the pages relate, and the links that will say so

Branch `swarm/architecture-docs` @ `origin/swarm/integration` `0d20c13a`.

**What exists today** is thin and one-directional. The complete inventory of in-site links outside
the header/footer chrome: `/about` → profile, projects, hobbies, `/explorations#bench`, the timer
essay (`about.ts:19-23,65-68,78`); `/library` → `/hobbies` (`library/page.tsx:40-46`);
`/hobbies` → `/profile` (`hobbies/page.tsx:265-272`); record pages → their indexes;
`/gate`, `not-found`, `error` → `/`. Nothing links hobbies to explorations, nothing links
projects to the writing that came out of it, nothing links the objects on `/hobbies` to their
playable twins on the desk.

**The rule for every link below** (chrome ban): a link earns its place only if the page already
raised the question it answers. Forms used: **copy** = one line of prose with an inline link;
**component** = a small structured element (a row, a chip, a pointer into the dock) — still not
decoration, it carries the destination's name and the reason to go.

| Page | Relates to | The concrete cross-links | Form |
|---|---|---|---|
| `/` (home) | Everything, one step away | The three "live now" thinking items (`home.ts`) each name a thing the site has a page for — the cube's measurement, the models on own hardware, the timer essay's argument. Each item gains its link: cube item → `/hobbies#cube-heading` and `/writing/what-the-timer-measures`, models item → `/explorations`, and the items say where the record lives. | Component (each item carries its own href; no new section) |
| `/about` | The four records it narrates | Already the best-linked page (6 links). Add: the story ¶1 Arch sentence → the rice entry (`/explorations`, ryoku), the ¶3 guitar/cube sentences → their `/hobbies` sections. Verify `/explorations#bench` resolves (anchor debt, KEEP-REMOVE-TABLE). | Copy (inline links in existing sentences) |
| `/explorations` | The claims that live elsewhere | Desk box captions gain one line each: cube → "the 15.876 record is on hobbies", guitar → "the physics, on hobbies", rice → "the investigation this desk renders"; the entries list (`ExplorationsIndex`) links the matching `/profile` skill line where the same fact is claimed. Inbound links from `/about` and `/hobbies` give the desk its second entrance. | Component (per-box caption row) + copy |
| `/writing` | The work the essays measure | The index stays an index; the *essay* carries the links. `what-the-timer-measures` → `/hobbies#cube-heading` (the stopwatch single it argues about — the essay's subject is the cube time, already linked from `/about`'s exchange section) and → `/explorations` (the bench it was written beside). | Copy (inside the article body / source stack) |
| `/writing/what-the-timer-measures` | Cube · About · projects | Inbound: `/about` exchange (exists), home cube item (new), `/hobbies` cube section (new: "why a single measures something narrow" — `home.ts:98` already states the argument). Outbound: back to `/writing` (exists), next entry (exists). | Copy |
| `/library` | Hobbies (reading) · Writing | The existing hobbies link stays. When the first books land, `Book.links` (`library.ts:43-47`) is the structured route to any written piece — the schema already exists, no component needed. | Existing schema (data-driven) |
| `/hobbies` | Explorations (cube, guitar) · Library (reading) · Writing (timer essay) · Profile (levels) | Cube section → desk cube + timer essay; guitar section → desk guitar; music section → opens the dock panel (the radio *is* the dock — `hobbies/page.tsx:187`); reading section → `/library`; sketching → `/profile` certificate shelf. The closing line to `/profile` stays. | Component for the dock-open control and the desk pointers; copy for the rest |
| `/projects` | Explorations (the split between built and investigated) | The register's own comment states the split (`projects.ts:73-77`): things built here, investigations in `/explorations`. One line above the register says so to a visitor, linking `/explorations`. After Strata's removal the register holds `this-archive` — the line matters more, not less. | Copy (one line in `RegisterHeader`) |
| `/projects/this-archive` | Writing (the essay about measuring), the repo | Holding → repo (exists). Add: the essay link, since the archive is the thing the essay's method produced. | Copy |
| `/profile` | Hobbies (the same three levels) · Explorations (Linux) | The three-word levels are shared vocabulary (`profile.ts` bands ↔ `hobbies.ts` levels) — the profile page says where the hobbies live and the Linux skill line links the rice entry. Inbound: `/about`, `/hobbies` (both exist). | Copy + one ledger-line link |
| `/links` | The four pages worth opening | Already carries them as rows (`links/page.tsx:34-39`) — the card is the connection map in miniature. No change. | Existing |
| `/gate` | Home | Existing ("Everything the archive holds is a page in the index"). | Existing |
| `not-found` / `error` | Home + section list | Existing. | Existing |

## What this map deliberately does not do

- No "related pages" grids, no footer link farms, no see-also blocks — every link above lives
  inside a sentence or a component that already names the thing.
- No links into `/gate` (it stays address-only by design).
- No KRYPT//ON row: nothing may be written until Rishi's facts arrive (RYZHE-CONTENT-001).
