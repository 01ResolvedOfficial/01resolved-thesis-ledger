# 01Resolved Thesis Ledger — engineering guardrails

Strict TypeScript, zero `any`, immutable data. This repo is public-facing code for the CoinGecko competition — treat every commit as if a judge reads it.

## Think before coding

- State the problem in one sentence before writing anything. If you cannot, ask.
- Read the files you are about to touch first. Types in `src/types/thesis.ts` are the contract; extend them deliberately, never casually.

## Simplicity first

- The best code is no code. Take the smallest complete change that fully works.
- No abstractions, wrappers, options or configuration nobody asked for. Deletion beats addition.
- A pure function in `src/lib/` beats a class. A typed interface beats a clever generic.

## Surgical changes

- Touch only what the task requires. No drive-by refactors, no reformatting of files you did not need to edit.
- Bug fixes go at the root cause, once, in shared code — but grep every caller before you edit.

## Goal-driven execution

- Verify before claiming done: `pnpm typecheck && pnpm lint && pnpm test && pnpm build` must all pass.
- New non-trivial logic gets a Vitest unit test in `tests/`. Scoring math changes get tests first.

## Architecture rules

- **The `MarketDataAdapter` boundary is strict.** Nothing outside `src/adapters/` may import CoinGecko types, URLs or response shapes. The adapter is swappable for 01Resolved's internal API post-submission without touching app code.
- Scoring is pure and deterministic: no I/O, no clock access inside `src/lib/scoring.ts` — all times come in as arguments.
- 00:00 UTC is a hard invariant. A check instant that is not exactly a UTC midnight throws.
- PnL figures must never be displayed without their `costKnownPct` coverage alongside.

## Security — zero tolerance

- **Zero secrets in the repo.** Keys come from env vars only; `.env` is gitignored; `.env.example` holds placeholders only. Never commit a key, token, RPC URL with credentials, or connection string.
- No fake production paths: no dead feature flags, no commented-out blocks, no placeholder endpoints that would 404 in production.
- Never log API keys or wallet signatures. Verification failures return false — they never leak the inputs.
- Dependencies stay minimal and battle-tested. Justify every new one in the PR body.

## Commits

One short line, no attribution trailers. PR bodies are a few bullets.
