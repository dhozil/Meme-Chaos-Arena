# Meme Chaos Arena

<p align="center">
  <strong>Forge a bad idea. Send it into the ring. Let the validators decide who gets roasted.</strong>
</p>

<p align="center">
  <a href="https://explorer-studio.genlayer.com/address/0xAaBdD34B69F530d7694AeF0a801B73B5491CbcbE"><img alt="Contract on GenLayer Studio" src="https://img.shields.io/badge/contract-0xAaBd...bcbE-D7FF3F?style=flat-square&labelColor=0B0B0F"></a>
  <img alt="GenLayer Studio" src="https://img.shields.io/badge/network-Studionet-4CE0E8?style=flat-square&labelColor=0B0B0F">
  <img alt="Chain 61999" src="https://img.shields.io/badge/chain-61999-FF5C4D?style=flat-square&labelColor=0B0B0F">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-F4EFE4?style=flat-square&labelColor=0B0B0F">
  <img alt="Vite 8" src="https://img.shields.io/badge/Vite-8-D7FF3F?style=flat-square&labelColor=0B0B0F">
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#contract">Contract</a> ·
  <a href="#deploy-to-vercel">Deploy</a>
</p>

Meme Chaos Arena is a GenLayer Studio dApp where an LLM mints a bad idea into a tradeable meme, then two memes fight for a staked pot under validator consensus.

One intelligent contract owns the whole loop: mint, tip, stake, judge, pay out, burn. The frontend is a thin client over the chain; there is no backend, indexer, or hidden settlement service.

## The loop

| Step | What happens |
| --- | --- |
| **Forge** | Submit an idea (4–320 characters). Validators ask an LLM for a name, ticker, emoji, caption, lore, vibe, aura, and chaos. The contract stores the meme and mints `100 + aura + chaos // 2` CHAOS to the creator. |
| **Tip** | Send CHAOS to a meme creator. The wall button tips 5. The total is public record; it is not part of the leaderboard score. |
| **Battle** | Pick a meme you created, a rival, and a stake. The defender approves an arena allowance; every battle spends the defender's stake from it. A 20 CHAOS budget can back at most 20 CHAOS of stakes. |
| **Settle** | An LLM judge scores both memes and writes the roast. The winner receives the pot minus an integer 5% burn. Tokens move only after consensus. |

Every ticket on **The Wall** is an on-chain record, not a mock. The wall shows the latest 30 memes; the contract ranks every meme for the leaderboard and the UI requests the top 6.

## Routes

| Route | Room | Purpose |
| --- | --- | --- |
| `/` | Landing | Hero, orb broadcast, marquee, and the programme board. |
| `/forge` | Forge lab | Prompt console and the specimen ticket. |
| `/wall` | The Wall | Meme tickets, filters, tips, and challenge links. |
| `/ring` | The Ring | Battle stage, verdict log, and leaderboard. |
| `/ledger` | The Ledger | Wallet, transfers, approvals, burns, and allowance controls. |

The History API router supports direct links, back/forward navigation, document titles, and focus management. Unknown paths return to the landing page.

## Why GenLayer

The creative work is non-deterministic; the accounting is not.

- `forge_meme` runs one LLM call. The leader's JSON is normalized and clamped; the validator re-runs it and requires the same vibe, a non-empty name and caption, and aura/chaos within ±15 before state is written.
- `battle` runs an LLM judge. The validator re-runs the judgment, requires the same winner, and allows ±25 points on each score. The payout depends only on the agreed winner, not on the exact scores.
- The winner is derived from the scores, so a contradictory `winner` field cannot redirect funds. A score tie resolves to A.
- The contract never writes storage inside a non-deterministic block. The LLM returns a value, consensus settles it, then deterministic code moves tokens, burns the fee, and stores the result.

## Architecture

```mermaid
flowchart LR
    W[Browser wallet] -->|EIP-1193| UI[React + Vite]
    UI -->|genlayer-js| RPC[GenLayer Studio]
    RPC --> C[MemeChaosArena.py]
    C -->|prompt| Q[LLM + validator quorum]
    Q -->|accepted JSON| C
    C -->|state and return data| RPC
    RPC -->|finalized receipt| UI
```

The browser never talks to an LLM directly. Reads and writes go through Studio; the contract invokes the model inside GenVM and only deterministic code moves tokens after consensus.

## Contract

- **Address:** [`0xAaBdD34B69F530d7694AeF0a801B73B5491CbcbE`](https://explorer-studio.genlayer.com/address/0xAaBdD34B69F530d7694AeF0a801B73B5491CbcbE)
- **Network:** GenLayer Studio, chain `61999`
- **Runner:** pinned `py-genlayer` image, no floating alias

### Writes

| Method | Purpose |
| --- | --- |
| `forge_meme(idea)` | LLM-forged meme, minted to the caller. |
| `tip_meme(meme_id, amount)` | Tip the creator and increment the meme's public tip total. |
| `battle(attacker_meme, defender_meme, stake)` | LLM-judged battle; winner receives the pot minus the burn. |
| `transfer(to, amount)` | Move CHAOS. |
| `approve(spender, amount)` | Set an allowance. |
| `transfer_from(owner, to, amount)` | Spend an allowance. |
| `burn(amount)` | Destroy your own CHAOS. |

### Views

- **Token:** `get_token_info()`, `balance_of(account)`, `allowance(owner, spender)`.
- **Memes:** `get_meme(meme_id)`, `get_memes(offset, limit)`, `get_memes_by_creator(creator, limit)`, `get_leaderboard(limit)`, `get_meme_count()`.
- **Battles:** `get_battle(battle_id)`, `get_recent_battles(limit)`, `get_battle_count()`.

JSON-returning views return strings so they are easy to consume from JS; numeric views return decimal strings. Address arguments are passed as `CalldataAddress` from the client.

### Leaderboard score

```text
score = wins * 100 + aura + chaos // 2 - losses * 20
```

The contract ranks every meme with this formula and returns the requested top N. Ties break on wins, then minted supply. Tips are public, but they do not affect the score.

## Consensus and settlement

### Forge

`forge_meme` asks for one structured meme. The leader JSON is normalized and clamped to the token's bounds before storage. The mint is `100 + aura + chaos // 2`; the validator requires the same vibe, non-empty name/caption, and aura/chaos within ±15.

> [!NOTE]
> The forge mint is bounded by consensus, not byte-identical across validator reruns. That tolerance is deliberate for creative output. It is not a battle payout path.

### Battle

`battle` requires a meme created by the attacker, a different creator for the defender, and enough balance on both sides. The defender must have approved the arena; the stake is drawn from that allowance and the allowance is reduced before balances move.

The judge returns scores and a roast. The contract derives the winner from the scores, requires the validator to agree on that winner, then pays `pot - (pot * 5 // 100)` to the winner and burns the remainder. A score tie resolves to A.

### Settlement invariants

- No token moves before the non-deterministic result is accepted.
- Storage is written only after consensus; the LLM block has no side effects.
- Token math uses integers only; no floating-point division.
- An allowance is a spending budget, not an unlimited license.
- There are no cross-contract calls, no reentrancy surface, and no pending settlement state.
- The owner field is metadata; there are no owner-only withdrawals, fees, or pause controls.

## Quick start

Requirements: Node.js 22.12+ and npm. The Vite 8 build also supports Node 20.19 LTS.

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

`.env.example` already points at the deployed contract. Copy it when you want a local override; the app falls back to the deployed address if `VITE_CONTRACT_ADDRESS` is absent.

### Environment

| Variable | Value |
| --- | --- |
| `VITE_CONTRACT_ADDRESS` | `0xAaBdD34B69F530d7694AeF0a801B73B5491CbcbE` |
| `VITE_GENLAYER_NETWORK` | `studionet` |
| `VITE_GENLAYER_RPC_URL` | `https://studio.genlayer.com/api` |

```bash
npm run build
npm run lint
npm run preview -- --port 4180 --strictPort
```

The browser wallet must be on GenLayer Studio (`61999`). Connect Wallet uses the injected EIP-1193 provider; the app estimates fees with `estimateTransactionFeesForWrite` before signing. LLM writes can take several minutes to finalize, and the UI reports success only after a successful finalized receipt.

## Deploy to Vercel

| Setting | Value |
| --- | --- |
| Root Directory | `frontend` |
| Framework Preset | Vite |
| Install Command | `npm ci` |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Node.js | 22.12+ |

Add the three variables from [Environment](#environment) to **Production** and **Preview**. Vite embeds `VITE_*` values at build time, so redeploy after changing them.

`frontend/vercel.json` rewrites unknown paths to `index.html`, so direct visits to `/forge`, `/wall`, `/ring`, and `/ledger` survive a refresh. Set the Root Directory to `frontend`; the repository root has no `package.json`.

## Contract scripts and tests

Requires Python 3.12+ and the GenLayer Python SDK. The scripts load `GENLAYER_DEV_KEY` from a local wallet environment outside this repository; no key is committed or printed.

```bash
python scripts/deploy.py
python scripts/seed_meme.py
python scripts/onchain_test.py
```

`onchain_test.py` exercises the full surface: transfers, approvals, `transfer_from`, burns, tipping, forging, and a battle. It exits non-zero on failure and writes [`deployment/onchain-test-report.json`](./deployment/onchain-test-report.json).

**Latest verified run**

- Deploy tx: `0x182aefdeb38aa62a218cd864ab972420da421883b15389185b22d61bdbfe86ba`
- All checks passed; 18 contract methods covered.
- Test state: 2 memes, 1 battle, supply 426, burned 4.
- Arena allowance after one 10 CHAOS battle: 20 → 10.
- Sum of test balances equals total supply.

Deployment metadata lives in [`deployment/deployment.json`](./deployment/deployment.json).

## Studio rate limits

> [!NOTE]
> Studio applies a shared request budget. Treat it as a finite resource, not a local RPC.

- Each refresh performs four reads: `get_token_info`, `get_memes`, `get_recent_battles`, and `get_leaderboard`.
- The leaderboard read is contract-ranked across every meme; a local fallback from the loaded wall tickets is used only if that read fails.
- The app polls every 60 seconds while the tab is visible and idle.
- Partial failures keep the last clean snapshot and show a retry banner.
- Total failure shows the explicit **THE FEED IS JAMMED** state.

## Tech stack

| Layer | Choice |
| --- | --- |
| Contract | Python on GenVM with a pinned `py-genlayer` runner |
| Frontend | React 19, TypeScript, Vite 8 |
| Chain client | `genlayer-js` 2.2 for reads, fee estimation, and writes |
| 3D | Three.js through React Three Fiber and Drei; lazy-loaded orb host |
| UI and motion | Motion, Lucide icons, hand-authored CSS with custom properties |
| Routing | History API router; no `react-router-dom` |
| Tooling | `tsc -b`, `oxlint`, Vite build, `genvm-lint` |

## Repository layout

```text
contracts/MemeChaosArena.py
scripts/
  deploy.py
  seed_meme.py
  onchain_test.py
deployment/
  deployment.json
  onchain-test-report.json
frontend/
  src/
  vercel.json
  .env.example
```

## Scope and limits

- Studio is a testnet. CHAOS is a toy token, not a financial asset.
- The frontend is client-only: no backend, database, or indexer. All state comes from contract views.
- LLM writes are slow by nature. The UI shows `estimating → signing → consensus → done` instead of fake instant success.
- Battles settle atomically. There is no escrow, milestone, refund, dispute, or appeal flow.
- The contract charges no platform fee and exposes no owner withdrawal. The only protocol-level value sink is the 5% battle burn.
- The judge reads the two meme records; there is no external evidence oracle.
- The 3D orb has a static fallback and the page respects `prefers-reduced-motion`.
