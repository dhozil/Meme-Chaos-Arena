# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

GenLayer hackathon judges and crypto-curious meme makers evaluating whether an LLM can run a real on-chain game. They arrive with a browser wallet, a little Studionet GEN, and low patience for a static NFT gallery. (Inferred from the hackathon brief and the shipped wallet flow.)

## Product Purpose

Meme Chaos Arena turns a bad prompt into a tradeable on-chain meme, then lets two of those memes fight for a staked pot under LLM consensus. Success is a visitor connecting a wallet, forging a meme, seeing it on the wall, and understanding exactly how a battle settled without trusting a hidden server.

## Positioning

The same intelligent contract mints the character, prices the fight, and writes the roast. A GenLayer validator quorum re-runs the creative output and only accepts a bounded match, and the token accounting is real: mint, tip, stake, payout, burn. A normal NFT drop or a chat wrapper cannot truthfully copy that loop.

## Operating Context

GenLayer Studio testnet, chain 61999. The app talks directly to the deployed contract from the browser; there is no backend or indexer. Wallet writes require an explicit fee estimate and a signature, and LLM-backed writes can take one to four minutes to reach consensus. Studio rate-limits reads at roughly 500 requests per hour, so the client loads four reads per refresh and polls every 60 seconds.

## Capabilities and Constraints

- Forge: 4–320 character idea; the contract returns name, ticker, emoji, caption, lore, vibe, aura, chaos, power, and mints 100 + aura + chaos // 2 CHAOS.
- Wall: every meme is a ticket with creator, supply, stats, tips, and fight record. Tips transfer CHAOS to the creator; the wall's tip control currently sends 5.
- Ring: the attacker must be the meme's creator; both memes cover the stake; the defender approves an arena allowance that is reduced by each battle; the winner takes 95% of the pot and 5% is burned. A score tie resolves to A, so every battle has a winner.
- Ledger: transfer, approve, transfer_from, and burn are exposed directly. A defender's arena allowance is what lets the battle contract lock their stake.
- Read surface: 11 view methods including token info, balances, allowances, memes, leaderboard, battles, and counts. Write surface: 7 methods.
- The UI must keep last clean data when one read is throttled, and must never imply a write succeeded before consensus.
- This is a testnet experiment, not an audited financial product. No fiat value, yield, or mainnet availability is promised.

## Brand Commitments

The name is Meme Chaos Arena, the ticker is CHAOS, and the host is Orb-9000. The voice is a deadpan public-access game-show announcer: short sentences, real numbers, no corporate wellness language, no fake audience quotes.

## Evidence on Hand

- Deployment: `deployment/deployment.json` records contract `0xAaBdD34B69F530d7694AeF0a801B73B5491CbcbE` on StudioNet, deploy tx `0x182aefdeb38aa62a218cd864ab972420da421883b15389185b22d61bdbfe86ba`.
- End-to-end evidence: `deployment/onchain-test-report.json` covers all 18 contract methods, including arena allowance depletion and fund conservation; the test script exits cleanly.
- Live state at the time of this record: 2 memes, 1 battle, 426 CHAOS supply, 4 burned.
- Explorer: https://explorer-studio.genlayer.com/address/0xAaBdD34B69F530d7694AeF0a801B73B5491CbcbE
- Absent: audits, testimonials, benchmarks, token sale, mainnet deployment. Do not invent them.

## Product Principles

1. The joke has to settle on-chain. If a claim is not in contract state or a finalized transaction, label it as fiction or leave it out.
2. Show the machinery. Consensus waits, stakes, allowances, burns, and validator disagreement are part of the entertainment, not error states to hide.
3. One contract, four doors. Forge, wall, ring, and ledger are distinct jobs, but they share one state and one wallet.
4. Make the next move obvious. Every dead end offers a real route back to forging, connecting, or retrying.

## Accessibility & Inclusion

Keyboard focus, reduced-motion support, and a usable 320px layout are part of the shipped bar. Body copy stays at or above 4.5:1 contrast. Do not hide essential controls behind hover or color alone.