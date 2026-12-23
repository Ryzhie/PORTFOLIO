## The shared git root stays on `origin/main`

`/home/ryzhe/Projects/portfolio/site` is the git root every worktree on this device shares. It is a
reading surface, not a place to work.

- Keep it detached at `origin/main`: `git fetch && git switch --detach origin/main`.
- Never commit, branch, or build from it. Work in your own worktree.
- Never `git reset --hard`, `git checkout --`, `git clean`, or `git stash` there. The stash is shared
  across every worktree, and the root's working tree is not yours.

Why: on 23 Dec the root sat on `swarm/spine`, an ancestor of `main` 315 commits behind, holding 68
untracked files with 381 token violations. It answered questions about the codebase with a
315-commit-old answer, confidently, and produced three false premises in one brief — an "unwired"
build that was wired, "894 violations" that were 0, and an "unmerged" branch that was merged. A stale
root is a lie generator: `git show origin/main:<path>`, not the root, is what answers a question
about the codebase.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
