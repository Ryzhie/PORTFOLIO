# TAXONOMY — the words a badge may carry

Every badge on the site states exactly one of two things: how far a piece of
**work** has got, or how much **the person** has actually done a subject. Two
vocabularies, never mixed in one badge. This document names both, says where
each applies, and pins the words each one is allowed to use. Written on
`swarm/mp-shell-audio` (masterplan P1-6).

## The two vocabularies

| | Work status | Personal confidence |
|---|---|---|
| **The words** | planned · ongoing · resolved · archived | practised · familiar · exploring |
| **What it describes** | the work: how far a project has actually got | the person: how much a subject has been done, by hand |
| **Answers** | "how far did this get?" | "what can its author actually do?" |
| **Where it appears** | `/projects` register rows and `/projects/<slug>` records | `/explorations` `#hobbies` entries and the `/journey` skills ledger |
| **Rendered by** | `StatusLevel` (glyph + word + tooltip), the progress band's leading word | `LevelMark` (squares + word), `SloshGauge` (meter + word) |
| **Pinned in code by** | the `ProjectStatus` union in `src/content/projects.ts` | the `HobbyLevel` union in `src/content/hobbies.ts` and the skill groups in `src/content/profile.ts` |

## The rule

**A badge carries one axis and nothing from the other.** A work-status badge
never carries a confidence word; a confidence badge never carries a status
word. The two axes answer different questions, and a badge that answers both
either inflates the work ("completed" doing the job of "practised") or
under-credits the person ("exploring" doing the job of "planned"). The badge
itself stays one word; the explanation beside it — the tooltip on a project
row, the evidence line under a skill — carries the meaning the word cannot.

The words are lowercase in prose; the interface prints them as the site prints
any label (capitalised where it stands alone). The vocabulary is the word set,
not the casing.

## What each word commits to

**Work status** (projects):

- **planned** — named, not started. Nothing on the bench to photograph.
- **ongoing** — the work is in progress. The record grows as the work does.
- **resolved** — the work reached its end, and its account and evidence are on
  the record.
- **archived** — the work stopped. What exists stays on the record; nothing
  more is promised.

**Personal confidence** (hobbies and skills):

- **exploring** — the direction is being studied; nothing is claimed past that.
- **familiar** — real hands-on use, in bursts, without a run of results.
- **practised** — regular use that has produced things the record can show.

A level word is a claim about the person, so it is written at the honest level,
not the flattering one (decision 0003). Evidence-first applies to the status
words too: a project is `resolved` only when its account is actually filed.

## The third axis, so it is not confused with either

`/explorations` carries its own state for notebook entries: **open · parked ·
resolved** (`ExplorationState` in `src/content/explorations.ts`). It describes
a *question* — still being turned over, set down for now, or answered — not
work progress and not personal confidence. The word `resolved` therefore
appears in two vocabularies with different meanings: a resolved **project** has
finished and filed its account; a resolved **investigation** has an answer
written down, which may be "nothing conclusive yet". The route and the sentence
around the word carry the difference; a badge still carries one word and one
axis.

## Not badges

- **Prose that names levels** — `/about` says the entries carry their real
  level, "practised, familiar, exploring". That is prose about the scale, not a
  badge.
- **The register row's meta line on a phone** — status, category and year in
  one line of small text. The status word there is still the work axis, the
  line is facts, and it is not a badge carrying a second vocabulary.
- **Tags** — a project's tags are technologies, not states. Bookshelf sections
  are non-fiction / fiction, a library fact, not either taxonomy.

## How the rule is asserted

The wave gate (`masterplan.mjs` in the crew's sweep folder) walks the badge
routes and asserts: every exact-word badge on `/projects` and its records is
one of the four work-status words; every one on `/explorations` and `/journey`
is one of the three confidence words (with the notebook's own open/parked/
resolved allowed there as the third axis); and no single element's text carries
a word from both vocabularies. The unions above are the enforcement point in
code: a status or level outside its set does not type-check.

## History

The register's earlier status words were `completed · ongoing · experimental ·
planned`. P1-6 folded them into this vocabulary: completed work is **resolved**
(its account is on file); a direction under test was never a project — it is an
investigation, and `/explorations`' state axis already describes it; **archived**
covers stopped work that stays on the record. Renamed on
`swarm/mp-shell-audio`; no filed entry changed status in the move.
