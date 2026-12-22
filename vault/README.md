# The vault

This folder is an Obsidian vault and the site's content source at the same time. Open `vault/` in Obsidian, write in markdown, commit and push. The site reads these files when it builds.

## How the site reads it

The site does not read the vault live. Vercel builds the site from the repo on every push. So the loop is:

1. Write or edit a note in Obsidian.
2. Commit and push the change.
3. Vercel rebuilds and the site updates.

If you edit a note and do not push, the live site does not change. If you push something broken, the build fails and the live site stays on the last good build. The build error names the file and the field.

## Folders

| folder | what goes in it | where it appears |
| --- | --- | --- |
| `writing/` | essays and notes | the Gallery, at `/gallery/writing/<slug>` |
| `library/` | books, with your review | the Gallery's shelf panel |
| `gallery/` | one note per photograph | the Gallery's photograph canvas |
| `explorations/` | open questions and what you tried | `/explorations` |
| `attachments/` | images for your notes | inside Obsidian |

Files and folders whose names start with `_` or `.` are ignored by the site, so you can keep templates or scratch notes there.

## Adding an essay or note

Create a file in `writing/`. Name the file after the slug, e.g. `writing/what-the-timer-measures.md`. Start with frontmatter, then write the body in markdown.

```markdown
---
title: What the timer measures
slug: what-the-timer-measures
kind: article
topic: Learning
date: 2026-12-22
excerpt: A personal best of 15.876 seconds is a real measurement of something narrow.
firstEntry: true
---

The first paragraph is set as the lede.

## A section heading

A normal paragraph. Wrap long lines however you like; the site joins them.

> A pull quote.
> — Who said it

> [!aside]
> A side note, set smaller beside the argument.

- A list item
- Another item

A sentence with a footnote.[^1]

[^1]: The footnote text.
```

### Writing fields

| field | required | what it is |
| --- | --- | --- |
| `title` | yes | the title on the page |
| `slug` | yes | the URL: `/gallery/writing/<slug>`. Lowercase letters, digits and single hyphens |
| `kind` | yes | `article` (shown as Essay) or `note` (shown as Note) |
| `topic` | yes | one word or phrase, e.g. `Learning` |
| `date` | yes | the publication day, `YYYY-MM-DD`. The page prints the month and year from it |
| `excerpt` | yes | the standfirst under the title and in the feed |
| `firstEntry` | no | `true` on the first piece you published; leave it off otherwise |

### Body syntax

- A blank line separates paragraphs.
- `## Heading` makes a section heading. One `#` or three `###` also work; the site has one heading level.
- `> text` makes a quote. Put `> — Attribution` as the last line of the quote to attribute it.
- `> [!aside]` followed by `> text` makes an aside. `> [!note]` works the same way.
- `- item` makes a list item.
- `[^1]` in the text and `[^1]: text` at the end makes a footnote. Every reference needs a definition and every definition needs a reference.
- `[[note-name]]` links to another note in the vault. See below.
- `![[image.png]]` or `![[image.png|alt text]]` on its own line places an image from `attachments/`. Standard `![alt text](image.png)` works too. See Images below.

Bold, italics and other markdown formatting are not rendered; the text is shown as typed. Links, footnotes, quotes, asides, headings, lists and wikilinks are.

## Adding a book

Create a file in `library/`, named after the slug.

```markdown
---
slug: the-book
title: The Book
author: Its Author
section: fiction
order: 1
about: A factual line about the work itself — what it is, not what you thought of it.
read: March 2026
review:
  - What it argued, in my own words.
  - Where it did not hold up.
links:
  - label: The post about it
    href: /gallery/writing/the-book
isbn: 9780000000000
cover:
  src: /gallery/the-book.webp
  alt: The cover of The Book
  source: https://covers.openlibrary.org/b/isbn/9780000000000-L.jpg
  colour: "#7A3B3F"
---
```

| field | required | what it is |
| --- | --- | --- |
| `slug` | yes | the anchor and the plate id |
| `title` | yes | the book's title |
| `author` | yes | the author |
| `section` | yes | `non-fiction` or `fiction`. The shelf files entries under these two sections; anything else fails the build |
| `review` | no | a list of paragraphs, one string each. Until it exists the plate prints an open slot saying what it waits for; an empty list is a build error |
| `about` | no | one factual line about the work itself, printed under the author |
| `read` | no | when you read it, in your words. Leave it off until you know |
| `links` | no | a list of `label` and `href` pairs |
| `isbn` | no | the ISBN of the edition whose cover sits on the shelf |
| `cover` | no | `src`, plus `source` (the covers.openlibrary.org URL the image came from) and `colour` (the cover's own colour, drawn as the spine's band). The plate is decorative, so there is no `alt`: the entry's name is the title |
| `order` | no | a number for the shelf order. Lower comes first; ties sort by slug |

The markdown body of a library note is not read. Put the review in the `review` list.

## Adding an exploration

Create a file in `explorations/`, named after the slug.

```markdown
---
slug: local-models
question: How much model does 48 GB of laptop hold?
state: open
since: "2026"
on: ThinkPad P14s, 48 GB, Ollama, Qwen
order: 1
tried:
  - Ran Qwen at descending quantisation on the same machine.
found:
  - Memory gives out before compute does.
open:
  - One fixed set of prompts, run against each size.
holding:
  have: The ThinkPad P14s, Ollama and Qwen, and the notes from running the sizes one at a time.
---
```

| field | required | what it is |
| --- | --- | --- |
| `slug` | yes | the anchor on `/explorations` |
| `question` | yes | the question, in the words you asked it |
| `state` | yes | `open`, `parked` or `resolved` |
| `since` | yes | when it started, at the precision you know |
| `on` | yes | what it is being asked of: the machine, the bench, the parts |
| `tried` | yes | a list of what was done, in order |
| `found` | yes | a list of what came back, including nothing |
| `open` | yes | a list of what is still loose. An empty list is fine |
| `holding` | yes | either `have: what exists`, or `href`, `label` and `detail` |
| `order` | no | a number for the order on the page. Lower comes first; ties sort by slug |

The markdown body of an exploration note is not read. Put the fields in the frontmatter.

## Linking notes

Write `[[note-name]]` anywhere in a writing body or footnote, where `note-name` is the file name without `.md` (normally the slug). `[[note-name|the words shown]]` sets the link text.

- A link to a writing note opens `/gallery/writing/<slug>`.
- A link to a book opens `/gallery#book-<slug>`, and the shelf opens that book.
- A link to an exploration opens `/explorations#<slug>`.

In Obsidian this is the same link that draws the graph view. On the site it becomes a link. If the target note does not exist, the build fails and names the file and the link. In library and exploration fields, a wikilink is checked and shown as its label text.

## What fails the build

The build stops, with the file and field named, when:

- a required field is missing or empty
- a field has the wrong type, or a field name is not in the schema above
- `date` is not a real `YYYY-MM-DD` day
- a slug is not lowercase letters, digits and single hyphens
- two notes share a slug or a file name
- a wikilink points at a note that does not exist
- an image points at a file that is not in `attachments/`, or is not on its own line
- a footnote reference has no definition, or a definition is never referenced
- a writing note has an empty body, or a library/exploration/photograph note has a body
- the frontmatter is missing or not closed

Nothing is filled in for you. A date you did not type is not defaulted, because the site would be making a claim you did not make.

## Plugins

Obsidian plugins are how you write, not how the site reads. The site reads plain markdown and YAML frontmatter, so the vault works with no plugins installed. ZettelFlow and similar tools can create notes with this frontmatter, but nothing on the site depends on them. Plugin data lives in `.obsidian/` and is ignored by git; only `.obsidian/app.json` is shared.

## Images

Put images for your notes in `attachments/` and embed them in Obsidian as usual. On its own line, `![[image.png]]` or `![[image.png|alt text]]` places the image in the note; standard `![alt text](image.png)` works too. The site serves the file at `/attachments/image.png`, so the image appears without copying it anywhere else. A reference to a file that is not in `attachments/` fails the build and names the note and the image.

For a book cover on the Gallery's shelf, put the image in `public/gallery/` and set `cover.src` to `/gallery/<file>`.

## Photographs for the Gallery

The photograph canvas reads `gallery/`: one note per photograph, the image file itself under `public/gallery/`.

```markdown
---
image: corridor.webp
---
```

| field | required | what it is |
| --- | --- | --- |
| `image` | yes | a bare file name under `public/gallery/`. The site serves it at `/gallery/<file>` |
| `title` | no | the caption. Until you write one the plate prints a slot that says so |
| `year` | no | when it was taken, in your words |
| `slug` | no | the anchor; it defaults to the note's own name |
| `order` | no | a number for the order on the canvas. Lower comes first; ties sort by slug |

The markdown body of a photograph note is not read. Nothing is ever pulled from Instagram or anywhere else: the photographs appear when the files land.

## Pushing

```sh
git add vault
git commit -m "Add a note about ..."
git push
```

The push triggers the Vercel build. If the build fails, read the error, fix the named file, and push again.
