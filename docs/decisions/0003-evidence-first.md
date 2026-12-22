# 0003 — Evidence first, and what it forbids

## Problem

A portfolio has one job in its usual form: to make the author look as impressive as possible. Every convention of the genre serves that — the stat strip that counts up, the skill bars filled to 90%, the eyebrow that says "PROFESSIONAL RECORD" over a list of subjects, the project written in the past tense whether or not it was finished.

I start things and do not always finish them. A site built on those conventions would manufacture an impressive version of me, and the first reader to ask a follow-up question would find it was not there. That is a worse outcome than a thin page: it makes every other claim on the site suspect, including the true ones.

## Decision

Every claim sits at the level it actually reached, and the structure of the data enforces it.

- **Projects carry a status**: `completed`, `ongoing`, `experimental` or `planned`. It is rendered as a drawn mark plus the word, and the mark's meaning is available in place, in a sentence, rather than assumed.
- **A record is eight parts**, not a prose page: objective, background, investigation, implementation, evidence, results, reflection, next steps. A ruler above the record shows which parts are on record, which are open slots and which this entry does not have. Parts with nothing in them are not rendered, unless the entry declares them in `unfiled` — a part that is known to exist and has not been written yet keeps its slot and says what it is waiting for. KRYPT//ON's record is the case this was added for: he named the project, so the record exists, and every part of it states that it is empty rather than being filled with a plausible sentence.
- **The evidence slot is always rendered.** If no photograph or measurement has been filed, the slot says "Awaiting evidence" and explains what that means for that entry's status. Its absence is information, so it is never hidden.
- **Skills are levelled by use** — `Practised`, `Familiar`, `Exploring` — and the evidence sentence is on the back of the card, with the note that nothing there claims established professional experience.
- **Documents are described as unaudited** until they have been checked: the certificate block states that the originals have not been verified against the page.
- **Numbers are text.** A measurement is printed, not counted up to. If it is not measured, it does not appear.

## What it forbids

Concretely, this rule has already killed:

- **A date for a personal best that does not exist in any source.** The cube figure stays as `15.876s` with no date, because there is no record of when it was set. The honest sentence is shorter than the impressive one.
- **A claim about languages spoken** that appeared in an early draft and traced to nothing in the content.
- **A publishable-looking write-up of an unfinished project.** An entry that has an objective and no evidence says exactly that, instead of being written in the past tense because the page looked empty.
- **Counters, badges and percentage bars**, which all render a value before the value is justified.
- **Captions richer than the document they describe.** A caption is what the photograph shows and nothing more.

## Consequences

**Good.** Every sentence on the site can be traced to a measurement, a document or a decision. That is the only reason a reader can trust the impressive parts. It also made the writing better: "familiarity, not a finished robot" is a more useful sentence than "robotics experience", because it tells the reader what they can ask about.

**Bad.** The site is thinner than a portfolio. Five project records, one essay, five evidence slots open. Readers who are scanning for volume will find less of it.

**Bad.** Honesty is an ongoing cost, not a one-time edit. A claim added later without a source does just as much damage as the original one, so the rule has to survive contact with every future edit — which is why it is in `CONTRIBUTING.md` and not only in this file.
