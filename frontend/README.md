# Meme Chaos Arena — frontend

React 19 + Vite + TypeScript client for the Meme Chaos Arena contract on GenLayer Studio.

## Run

```powershell
npm install
copy .env.example .env.local
npm run dev
```

Defaults to the deployed Studio contract. Override with `VITE_CONTRACT_ADDRESS`, `VITE_GENLAYER_NETWORK` and `VITE_GENLAYER_RPC_URL`.

## Build

```powershell
npm run build
npm run preview -- --port 4180 --strictPort
```

## What is here

- `src/lib/arena.ts` — genlayer-js reads, fee estimation, write pipeline.
- `src/lib/router.tsx` — path router with direct URLs, back/forward support, document titles and focus management.
- `src/App.tsx` — app shell, shared state, 60s refresh, connect and write handlers.
- `src/pages/` — five rooms: landing (`/`), forge (`/forge`), wall (`/wall`), ring (`/ring`), ledger (`/ledger`).
- `src/components/` — forge, tickets, battle stage, ledger, orb host, toast.
- `src/index.css` — design tokens and layout; the contract is `DESIGN.md` at the repo root.

Navigation uses real paths, not in-page scroll targets. Unknown paths return to `/`, and the dev/preview server falls back to `index.html` so direct links work.

## Data budget

Studio rate-limits shared RPC traffic. Each refresh does four reads: the arena, the latest 30 tickets, recent battles, and the contract-ranked leaderboard. Polling is 60 seconds. Partial failures keep the last clean snapshot and show a retry banner; total failure shows a dedicated jammed-feed state.

## Writes

All writes estimate fees first via `estimateTransactionFeesForWrite`, then sign through the injected EIP-1193 wallet. LLM-backed writes (`forge_meme`, `battle`) take one to four minutes to finalize, and the UI reports success only after a successful finalized receipt. The transaction rail exposes four honest stages: estimating, signing, consensus, done.
