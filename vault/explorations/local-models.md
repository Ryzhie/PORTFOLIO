---
slug: local-models
question: How much model does 48 GB of laptop hold?
state: open
since: 2026
on: ThinkPad P14s, 48 GB, Ollama, Qwen
order: 1
artefact: laptop
tried:
  - Ran Qwen at descending quantisation on the same machine, one step at a time, and read the output as the bits came off.
  - Watched memory and fan before watching scores.
found:
  - "Memory gives out before compute does: past a point the model still fits, runs, and stops being worth talking to."
  - The model that stays in memory earns its place over the larger one that pages.
  - I have no tokens-per-second figure to show for it.
open:
  - One fixed set of prompts, run against each size and each quantisation, with tokens per second recorded rather than estimated.
  - The point where quality breaks, written down at each step, so the trade between accuracy and memory becomes a table I can read.
holding:
  have: The ThinkPad P14s, Ollama and Qwen, and the notes from running the sizes one at a time.
---
