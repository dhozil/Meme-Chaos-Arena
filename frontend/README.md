# Meme Chaos Arena — Frontend

React 19 + TypeScript + Vite 8 client for the Meme Chaos Arena intelligent contract on GenLayer Studio.

See the [root README](../README.md) for the contract surface, consensus rules, architecture, and full deployment guide.

## Requirements

- Node.js 22.12+ and npm. Vite 8 also supports Node 20.19 LTS.
- A browser wallet on GenLayer Studio (chain `61999`) for writes.

## Development

```bash
npm install
cp .env.example .env.local
npm run dev
```

`.env.example` points at the deployed contract. The app falls back to that address if `VITE_CONTRACT_ADDRESS` is absent.

| Variable | Value |
| --- | --- |
| `VITE_CONTRACT_ADDRESS` | `0xAaBdD34B69F530d7694AeF0a801B73B5491CbcbE` |
| `VITE_GENLAYER_NETWORK` | `studionet` |
| `VITE_GENLAYER_RPC_URL` | `https://studio.genlayer.com/api` |

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Vite development server. |
| `npm run build` | Type-check and build to `dist/`. |
| `npm run preview -- --port 4180 --strictPort` | Serve the production build locally. |
| `npm run lint` | Run `oxlint`. |

## Routes

| Path | Room |
| --- | --- |
| `/` | Landing, orb broadcast, and programme board. |
| `/forge` | Prompt console and specimen ticket. |
| `/wall` | Meme tickets, filters, tips, and challenge links. |
| `/ring` | Battle stage, verdict log, and leaderboard. |
| `/ledger` | Wallet, transfers, approvals, burns, and allowances. |

Navigation uses real paths, not in-page scroll targets. The History API router handles direct URLs, back/forward navigation, document titles, and focus management. Unknown paths return to `/`. Vite preview and Vercel serve `index.html` for direct route refreshes.

## Data flow

Each refresh performs four reads: `get_token_info`, the latest 30 memes, recent battles, and the contract-ranked leaderboard. Polling runs every 60 seconds while the tab is visible and no transaction is active.

Partial failures keep the last clean snapshot and show a retry banner. Total failure shows the dedicated jammed-feed state. The local leaderboard fallback uses the loaded wall tickets and runs only when the contract-ranked read fails.

## Writes

All writes estimate fees first with `estimateTransactionFeesForWrite`, then sign through the injected EIP-1193 wallet. LLM-backed writes (`forge_meme` and `battle`) can take several minutes to finalize; success is shown only after a successful finalized receipt.

The transaction rail exposes four honest stages: `estimating → signing → consensus → done`.

## Structure

| Path | Responsibility |
| --- | --- |
| `src/lib/arena.ts` | Contract reads, receipt parsing, fee estimation, and the write pipeline. |
| `src/lib/router.tsx` | History API router, titles, focus management, and link handling. |
| `src/App.tsx` | App shell, shared state, refresh loop, wallet connect, and write handlers. |
| `src/pages/` | The five rooms. |
| `src/components/` | Forge, tickets, battle stage, ledger controls, orb host, and toast. |
| `src/index.css` | Theme tokens, layout, motion, and responsive rules. |

## Deploy

Use Vercel with the repository root directory set to `frontend`, framework preset Vite, build command `npm run build`, and output directory `dist`. Add the three environment variables above to Production and Preview, then redeploy after changes because Vite embeds them at build time.

`vercel.json` rewrites unknown paths to `index.html` so `/forge`, `/wall`, `/ring`, and `/ledger` survive a direct refresh.
