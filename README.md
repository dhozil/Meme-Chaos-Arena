# Meme Chaos Arena

A GenLayer Studio dApp where an LLM mints your worst idea into a tradeable meme, then two memes fight for a pot while validators decide who gets roasted.

**Network:** GenLayer Studio · chain `61999` · contract [`0xAaBdD34B69F530d7694AeF0a801B73B5491CbcbE`](https://genlayer-explorer.vercel.app/address/0xAaBdD34B69F530d7694AeF0a801B73B5491CbcbE)

---

## What it does

| Surface | What happens |
| --- | --- |
| **Forge** | You submit an idea (4–320 chars). Validators ask an LLM for a name, ticker, emoji, caption, lore, vibe, aura and chaos. The contract stores the meme and mints `100 + aura + chaos // 2` CHAOS to you. |
| **Tip** | Send CHAOS to a meme's creator; the wall button tips 5. The tip total is part of its public record and leaderboard score. |
| **Battle** | Pick a meme you created, a rival, and a stake. Both sides must cover the stake; the defender approves an arena allowance for it. Each battle consumes the defender's stake from that allowance, so a 20 CHAOS budget can only fund 20 CHAOS of losses. An LLM judge scores both memes and writes the roast. Winner takes 95% of the pot, 5% is burned forever. |
| **Ledger** | Real ERC-20-style token surface: balance, transfer, approve, transfer_from and burn. The allowance is what lets the arena pull a defender's stake, and every pull reduces it. |

Every card in **The Wall** is an on-chain record, not a mock. The wall shows the latest 30 tickets; the leaderboard is ranked by the contract across every meme, so an older high scorer cannot fall out of the hall.

## Routes

The app uses a small path-based router rather than a single scrolling page. A direct URL, the browser back/forward buttons, and the sticky nav all resolve to the same room; unknown paths return to the landing page.

| Path | Room |
| --- | --- |
| `/` | Landing: hero, orb broadcast, marquee, and the four-room programme board. |
| `/forge` | Forge lab: prompt console and specimen ticket. |
| `/wall` | Every meme ticket, filters, tips, and challenge links. |
| `/ring` | Battle stage, verdict log, and leaderboard. |
| `/ledger` | Wallet, transfers, approvals, burns, and allowance controls. |

## Why GenLayer

The funny parts are non-deterministic, so they run through GenLayer consensus:

- `forge_meme` runs one LLM call. The leader's JSON is normalized and clamped; the validator re-runs it and requires the same vibe, aura and chaos within ±15, and a non-empty name and caption before state is written. The mint follows the accepted leader's normalized stats. Because the stat match is bounded, mint size is bounded by consensus rather than byte-identical across validator reruns.
- `battle` runs an LLM judge, then a validator re-runs the judgment. They must agree on the winner and stay within ±25 points on each score. The winner is derived from the scores, so a contradictory `winner` field cannot change the payout; a score tie resolves to A. The defender's arena allowance is spent down by the stake, so approval is a budget, not an unlimited licence.
- Every payout is computed from the agreed winner and deterministic integer arithmetic; no fee, escrow, or owner withdrawal can redirect it.
- The contract never writes storage inside a non-deterministic block. The LLM returns a value, consensus settles it, then deterministic code moves tokens, burns the fee and stores the result.

## Contract surface

`contracts/MemeChaosArena.py` — a standard GenVM intelligent contract with a pinned runner.

### Writes

| Method | Purpose |
| --- | --- |
| `forge_meme(idea)` | LLM-forged meme, minted to the caller. |
| `tip_meme(meme_id, amount)` | Tip the creator; increments the meme's tip total. |
| `battle(attacker_meme, defender_meme, stake)` | LLM-judged battle; winner takes 95%, 5% burned. |
| `transfer(to, amount)` | Move CHAOS. |
| `approve(spender, amount)` | Set an allowance. |
| `transfer_from(owner, to, amount)` | Spend an allowance. |
| `burn(amount)` | Destroy your own CHAOS. |

### Views

`get_token_info()`, `balance_of(account)`, `allowance(owner, spender)`, `get_meme(meme_id)`, `get_memes(offset, limit)`, `get_memes_by_creator(creator, limit)`, `get_leaderboard(limit)`, `get_battle(battle_id)`, `get_recent_battles(limit)`, `get_meme_count()`, `get_battle_count()`.

JSON-returning views return strings so they are easy to consume from JS; numeric views return decimal strings. Address arguments are passed as `CalldataAddress` from the client.

## Architecture

```text
contracts/
  MemeChaosArena.py        GenVM contract (storage, token, LLM consensus)
scripts/
  deploy.py                repeatable deploy from GENLAYER_DEV_KEY
  seed_meme.py             seeds the deployer meme
  onchain_test.py          end-to-end contract test, exits non-zero on failure
deployment/
  deployment.json          network + deployed address + deploy tx
  onchain-test-report.json latest test evidence
frontend/
  src/lib/arena.ts         genlayer-js read/write layer, fee estimation
  src/lib/router.tsx       path router, navigation, focus and title updates
  src/App.tsx              app shell, shared state, polling, write handlers
  src/pages/               landing, forge, wall, ring, ledger
  src/components/          forge, tickets, battle stage, ledger, orb host
  src/index.css            global styles and custom properties
```

## Run the frontend

```powershell
cd frontend
npm install
copy .env.example .env.local   # then set the deployed address
npm run dev
```

`.env.local` used for this deployment:

```dotenv
VITE_CONTRACT_ADDRESS=0xAaBdD34B69F530d7694AeF0a801B73B5491CbcbE
VITE_GENLAYER_NETWORK=studionet
VITE_GENLAYER_RPC_URL=https://studio.genlayer.com/api
```

Production build:

```powershell
npm run build
npm run preview -- --port 4180 --strictPort
```

The browser wallet must be on GenLayer Studio (`61999`). Connect Wallet opens the EIP-1193 provider; the app estimates fees with `estimateTransactionFeesForWrite` before signing. LLM writes typically take one to four minutes to reach `finalized`, and the UI reports success only after a successful finalized receipt.

## Deploy and test

The scripts read the project wallet directly from `D:\Genlayer-project\wallet\.env` at runtime. No key is stored in this repository and none is printed. Run from the repo root:

```powershell
python scripts/deploy.py
python scripts/seed_meme.py
python scripts/onchain_test.py
```

`onchain_test.py` uses the same deployed contract and exercises token transfers, approvals, `transfer_from`, burns, tipping, forging and a full battle. Its report is written to `deployment/onchain-test-report.json`.

**Latest verified run**

- Deploy tx: `0x182aefdeb38aa62a218cd864ab972420da421883b15389185b22d61bdbfe86ba`
- Test result: all checks passed
- Contract counts at test time: 2 memes, 1 battle, supply 426, burned 4
- Test wallet: the project wallet, never printed by the scripts

## Studio rate limits

Studio applies a shared request budget (observed at 500 requests/hour). The app therefore:

- loads the arena with **four reads** per refresh (`get_token_info`, `get_memes`, `get_recent_battles`, `get_leaderboard`),
- uses the contract-ranked `get_leaderboard(6)` over every meme, with a local score fallback only if that read fails,
- polls every **60 seconds**,
- keeps the last clean data when one read is throttled and shows a retry banner,
- shows an honest **THE FEED IS JAMMED** state when all reads fail.

## Tech stack

- **Contract:** Python on GenVM with a pinned `py-genlayer` runner; public methods exchange JSON strings.
- **Frontend:** React 19 + TypeScript, bundled with Vite 8.
- **Chain client:** `genlayer-js` 2.2 for contract reads, fee estimation and injected EIP-1193 writes.
- **3D:** Three.js through React Three Fiber and Drei; the orb host is lazy-loaded.
- **Motion and UI:** Motion for transitions, Lucide for icons, hand-authored CSS with custom properties.
- **Routing:** a small History API router; no `react-router-dom`.
- **Checks:** `tsc -b`, `oxlint` and a Vite production build; `genvm-lint` for the contract.

## Notes and limits

- Studio is a testnet. Treat CHAOS as a toy, not an asset.
- LLM calls are slow by nature; the UI shows `estimating → signing → consensus → done` rather than a fake instant success.
- The frontend is client-only; there is no backend or indexer. All state comes from contract views.
- The 3D orb has a static fallback and the page respects `prefers-reduced-motion`.
