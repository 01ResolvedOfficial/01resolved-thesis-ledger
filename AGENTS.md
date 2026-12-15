# Thesis Ledger

Next.js 15 system for recording, verifying and scoring immutable Solana price calls.

## UI copy is not yours to rewrite

- **Never change user-facing copy (labels, headings, button text, empty states, error messages) unless the task explicitly asks for that copy change.** A bug fix, refactor or feature touches the code around the copy, not the copy.
- Copy in this repo is written by people. Do not "improve", reword, shorten, normalize or clean it up, even as a drive-by. When a diff you are about to commit rewrites copy you were not asked to touch, revert those lines.
- When a new feature genuinely needs new copy, match the voice of the surrounding screen exactly: same casing, same length, same directness. Write it plainly, the way a person would label it — no marketing filler, no em dashes, no exclamation points.
- If existing copy looks wrong to you, flag it in the PR body as a question instead of editing it. The owner decides.

## Rules

- Never commit keys, env files or real partner data. Commits are one short line with no names and no attribution trailers; PR bodies are a few bullets.

## In-repo agent skills

This repo ships agent skills in `.agents/skills/<name>/SKILL.md`, the cross-agent convention both Claude Code and Devin load:

- `01resolved-pr-rules` — copy, authorship and PR process rules. Read before opening any PR.
- `neon-postgres` — Neon Postgres branching, migrations and connection patterns (upstream, Apache-2.0). Read before database work.
- `react-best-practices`, `composition-patterns`, `web-design-guidelines` — React and design discipline (upstream, Vercel). Read before component refactors or new UI.
- `karpathy-guidelines`, `ponytail`, `find-bugs`, `humanizer` — general coding and writing discipline (upstream, see each folder for attribution).
