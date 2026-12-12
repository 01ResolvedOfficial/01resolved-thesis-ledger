# 01Resolved Thesis Ledger

Immutable, wallet-signed price calls — scored in public at 00:00 UTC.

Built for the CoinGecko competition (Trading & Financial Markets track).

## What it is

A thesis is a signed commitment: an author signs a canonical message with their
Solana ed25519 key stating an asset, a direction (`at-or-above` / `at-or-below`),
a target price, and a check date that always falls on 00:00 UTC. Once posted, a
thesis is immutable. Scoring is deterministic — anyone can replay the tape and
arrive at the same `Hit` / `Missed` / `Open` verdict.

## Stack

- Next.js 15 (App Router) + React 19 + strict TypeScript
- Tailwind CSS v4, visual tokens mirroring 01Resolved's light design
- Vitest for the pure scoring math
- `MarketDataAdapter` boundary in `src/adapters/` — CoinGecko for the
  competition build, 01Resolved's internal API post-submission. Nothing outside
  `src/adapters/` knows which provider is behind it.

## Setup

```bash
cp .env.example .env   # fill in your keys — never commit .env
pnpm install
pnpm dev
```

Verify before every push:

```bash
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

## Layout

```
src/types/thesis.ts      core domain types — thesis, signature, positions, results
src/adapters/            market-data boundary + CoinGecko / Solana implementations
src/lib/scoring.ts       pure, fully-tested scoring and replay math
tests/                   vitest unit tests
src/app/                 minimal UI shell
```
