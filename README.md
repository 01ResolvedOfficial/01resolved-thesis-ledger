# 01Resolved Thesis Ledger

Price calls on Solana ownership coins that can't be quietly deleted. An author names a token, a level and a check date, signs the call with their wallet, and the ledger scores it on the CoinGecko price at 00:00 UTC that day. Next to every call it shows what the author held when they posted it.

Built for the CoinGecko hackathon as the Theses tab of [01Resolved](https://01resolved.com).

## The problem

Crypto calls are cheap. People post a target, delete it when it misses, and nobody can tell whether they were holding the token they were promoting. The Thesis Ledger fixes three things:

- **Calls can't be edited or deleted.** The wallet signs the exact call. The server verifies the signature before saving, and the database refuses updates and deletes.
- **Scoring is mechanical.** Every call is checked against one public number: CoinGecko's 00:00 UTC price on the check date.
- **Positions are public.** Holdings, average buy and PnL come from CoinGecko on-chain wallet data and 01Resolved ICO records. Where the cost of a holding is unknown, the page says how much is unknown and never fills the gap with a guess.

## What's in it

| Page                                                                              | Route                            |
| --------------------------------------------------------------------------------- | -------------------------------- |
| Theses list with open, checked and next-check cards                               | `/[slug]/theses`                 |
| Write: call chart, historical replay, live position preview, sign to publish      | `/[slug]/theses/new`             |
| Thesis: chart, reasoning, call card, author's position and trades, signed message | `/[slug]/theses/[id]`            |
| Author: record, calls table, positions in called tokens                           | `/[slug]/theses/author/[handle]` |
| Replay any past call                                                              | `/[slug]/theses/replay`          |
| JSON API: list, publish, get, position preview                                    | `/[slug]/theses/api/...`         |

`PUT`, `PATCH` and `DELETE` on the API return `405`.

## Architecture

```mermaid
flowchart LR
  W[Wallet<br/>signMessage] -->|signed call| API[/[slug]/theses/api/]
  subgraph App [Next.js app]
    API --> L[lib/ledger<br/>verify, snapshot, score]
    Pages[Pages<br/>features/theses] --> L
    L --> P[lib: calls, replay, pnl<br/>pure functions]
    L --> DB[(Postgres<br/>append-only)]
    L --> S[lib/services]
  end
  S --> CG[adapters/coingecko<br/>prices, balances, swaps, trades]
  S --> R[adapters/resolved<br/>projects, NAV/AS, proposals, ICO]
  L --> SOL[adapters/solana<br/>ed25519 verify]
```

- **Adapters** (`src/adapters/`) are the only code that knows an external API. `market-data.ts` and `project-data.ts` define the interfaces. `coingecko.ts` and `resolved.ts` implement them, and `http.ts` adds caching, request dedup and 429 retry.
- **Pure logic** (`src/lib/calls.ts`, `replay.ts`, `pnl.ts`, `days.ts`) does no I/O and never reads the clock.
- **The ledger** (`src/lib/ledger.ts`) rebuilds the canonical message on the server, verifies the signature, fetches the position itself (it never trusts one the client sends) and stores everything in one insert.
- **The database** (`db/migrations/001_init.sql`) has row triggers that refuse `UPDATE` and `DELETE` and statement triggers that refuse `TRUNCATE`, on every ledger table. The fixed-window rate-limit table is the only mutable table.

### What the wallet signs

```
Sign to post a thesis on 01Resolved

You're posting a price call. Once posted, it can't be edited or deleted.

Call: UMBRA at or above $0.3 on Jan 11, 2027
Scored with: the CoinGecko price at 00:00 UTC that day
Title: V2 launch re-rates UMBRA
Author: @kai
On: the UMBRA token
Token address: PRVT6TB7uss3FrUd2D9xs2zqDBsa3GbMJMwCQsgmeta
Wallet: <public key>
Thesis fingerprint (SHA-256): <hash of the reasoning>
Posted: Dec 12, 2026, 09:00:00 UTC
```

The reasoning is hashed into the message, so the text can't change after signing. A signature older than 5 minutes is refused, and each signature can be used once.

### Scoring and replay

A call is due 35 minutes after 00:00 UTC on its check date, which is when CoinGecko publishes that day's price. It's scored once and the result is stored. It is never recomputed.

Replay asks how often a call like this would have hit before. A window starts on any day with a 00:00 UTC price and ends the same number of days later. A window hits when end ÷ start clears the same ratio the call needs. "91 of 398 past windows (23%)" means exactly that.

### Cost basis

Average cost over tokens whose cost is known:

- **Known cost:** swaps (CoinGecko wallet PnL totals) and ICO allocations (01Resolved, contribution minus refund).
- **Unknown cost:** anything that arrived another way, such as transfers or airdrops. It is never priced at zero. It lowers **Cost known** instead, and PnL covers only the known share.
- Sells use up known-cost tokens first. If a wallet sold more than it ever bought, realised PnL shows `—`.

PnL never appears without its cost-known share next to it.

## Swapping a data source

Every provider is chosen in `src/lib/services.ts`. To move market data from CoinGecko to 01Resolved's internal data after the merge:

1. Write a class that implements `MarketDataAdapter` (`src/adapters/market-data.ts`).
2. Return it from `marketData()` in `src/lib/services.ts`.

No page, route or lib file changes. The same applies to `ProjectDataAdapter`.

## Setup in 60 seconds

Needs Node 22.18+, pnpm and Postgres.

```bash
pnpm install
cp .env.example .env.local        # fill in keys; .env.local is gitignored
createdb thesis_ledger && pnpm db:migrate
pnpm dev                          # http://localhost:3000/umbra/theses
```

Checks, all run in CI:

```bash
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

The database tests need `TEST_DATABASE_URL` pointing at a database they are allowed to wipe.

### API limits

- **CoinGecko Analyst** (`COINGECKO_PLAN=pro`): full price history, plus the on-chain wallet balance, PnL and trades endpoints this app needs. Demo keys get 365 days of history and no wallet endpoints.
- **01Resolved partner key**: projects, NAV/AS history, proposals and ICO participation. Attribution "Data: 01Resolved" is shown in the footer.

Responses are cached in memory (prices 10 minutes, trades 5 minutes), identical in-flight requests are shared, and a `429` waits for `retry-after` once before failing.

The app also rate-limits abuse at its own edge, with fixed windows shared through Postgres: publishing is 6 requests per IP per hour and 5 verified publish attempts per wallet per day; position and figure previews allow 60 requests per IP per hour, and snapshots 120. Publish bodies are capped at 4 MiB, covering four maximum-size images plus the signed fields. Client addresses come from the unforgeable CloudFront viewer header or the Amplify/Cloudflare forwarding chain.

## Deploying under 01resolved.com

The app runs standalone, e.g. at `thesis.01resolved.com`. Every route lives under `/[slug]/theses`, so the main site needs one rewrite:

```js
// 01resolved-web next.config
rewrites: async () => [
  { source: '/:slug/theses', destination: 'https://thesis.01resolved.com/:slug/theses' },
  { source: '/:slug/theses/:path*', destination: 'https://thesis.01resolved.com/:slug/theses/:path*' },
];
```

Set `SITE_ORIGIN=https://thesis.01resolved.com` so link previews use absolute snapshot URLs, and `ASSET_PREFIX=https://thesis.01resolved.com` so scripts and styles load from the ledger's own host. Navigation links are relative by default so the proxy keeps visitors on the current host; set `RESOLVED_WEB_ORIGIN` only when the app is served standalone away from the proxy. Open Sauce One is inlined into the stylesheet because cross-origin font files do not reliably get CORS headers on Amplify static assets.

## Known limits

- CoinGecko doesn't document how its wallet PnL treats MetaDAO ICO claims. If it counts a claim as a buy, the ICO cost is counted twice. Wallets that only claimed show this most.
- The table owner or a superuser can disable the triggers. In production, run the app as a separate role that owns nothing and has no `UPDATE`, `DELETE` or `TRUNCATE` grants on the ledger tables; it needs those writes only on `rate_limit_windows`.
- Trades and the last-trade date come from CoinGecko's on-chain trades endpoint, so only swaps are listed. Transfers are not trades.

## License

MIT
