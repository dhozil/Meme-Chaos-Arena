import { createClient, isSuccessful } from 'genlayer-js'
import { studionet } from 'genlayer-js/chains'
import { CalldataAddress } from 'genlayer-js/types'
import { hexToBytes, type Address } from 'viem'
import type { Battle, Meme, TokenInfo } from '../types'

const DEFAULT_CONTRACT = '0xAaBdD34B69F530d7694AeF0a801B73B5491CbcbE'

export const CONTRACT = (import.meta.env.VITE_CONTRACT_ADDRESS || DEFAULT_CONTRACT).trim() as Address
export const RPC_URL =
  import.meta.env.VITE_GENLAYER_RPC_URL ?? 'https://studio.genlayer.com/api'
export const CHAIN_ID = 61999
export const EXPLORER = 'https://genlayer-explorer.vercel.app'

export const readClient = createClient({ chain: studionet, endpoint: RPC_URL })

export function asAddress(value: string): CalldataAddress {
  return new CalldataAddress(hexToBytes(value as `0x${string}`))
}

export function isAddress(value: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(value)
}

export function formatCount(value: string | number | undefined): string {
  if (value === undefined || value === '') return '—'
  const numeric = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(numeric)) return String(value)
  return numeric.toLocaleString('en-US')
}

async function readRaw(functionName: string, args: unknown[] = []) {
  return readClient.readContract({
    address: CONTRACT,
    functionName,
    args: args as never[],
  })
}

export async function viewText(
  functionName: string,
  args: unknown[] = [],
): Promise<string> {
  const raw = await readRaw(functionName, args)
  return typeof raw === 'string' ? raw : String(raw)
}

export async function viewJson<T>(
  functionName: string,
  args: unknown[] = [],
): Promise<T> {
  const raw = await viewText(functionName, args)
  return JSON.parse(raw) as T
}

function buildLeaderboard(memes: Meme[], limit = 6): Meme[] {
  return memes
    .map((meme) => ({
      ...meme,
      score: meme.wins * 100 + meme.aura + Math.floor(meme.chaos / 2) - meme.losses * 20,
    }))
    .sort(
      (a, b) =>
        (b.score ?? 0) - (a.score ?? 0) ||
        b.wins - a.wins ||
        Number(b.minted ?? 0) - Number(a.minted ?? 0),
    )
    .slice(0, limit)
}

export async function loadArena(account?: string | null) {
  const results = await Promise.allSettled([
    viewJson<TokenInfo>('get_token_info'),
    viewJson<Meme[]>('get_memes', [0, 30]),
    viewJson<Battle[]>('get_recent_battles', [6]),
    // The wall only needs the latest 30 tickets, but the leaderboard must
    // consider every meme. Let the contract rank the full set.
    viewJson<Meme[]>('get_leaderboard', [6]),
  ])

  // Studio enforces an hourly request cap. Keep the parts that answered instead of
  // blanking the whole arena because one read was throttled.
  if (results.every((result) => result.status === 'rejected')) {
    throw (results[0] as PromiseRejectedResult).reason
  }

  const info = results[0].status === 'fulfilled' ? results[0].value : null
  const memes = results[1].status === 'fulfilled' ? results[1].value : null
  const battles = results[2].status === 'fulfilled' ? results[2].value : null
  const contractLeaderboard = results[3].status === 'fulfilled' ? results[3].value : null
  const leaderboard = contractLeaderboard ?? (memes ? buildLeaderboard(memes) : null)

  let balance: string | null = null
  let allowance: string | null = null
  if (account) {
    const [nextBalance, nextAllowance] = await Promise.allSettled([
      viewText('balance_of', [asAddress(account)]),
      viewText('allowance', [asAddress(account), asAddress(CONTRACT)]),
    ])
    if (nextBalance.status === 'fulfilled') balance = nextBalance.value
    if (nextAllowance.status === 'fulfilled') allowance = nextAllowance.value
  }

  const throttled = results
    .filter((result) => result.status === 'rejected')
    .map((result) => (result as PromiseRejectedResult).reason)
  const partialError = throttled.length
    ? 'Studio throttled part of this read. Keeping what loaded and retrying quietly.'
    : null

  return { info, memes, battles, leaderboard, balance, allowance, partialError }
}

export async function readAllowance(owner: string): Promise<string> {
  if (!isAddress(owner)) return '0'
  return viewText('allowance', [asAddress(owner), asAddress(CONTRACT)])
}

export type TxStage = 'estimating' | 'signing' | 'consensus' | 'done'

/**
 * Subset of the GenLayer receipt we actually read. Keeping it local avoids
 * depending on a package-private receipt type while still giving the UI a
 * checked shape.
 */
export interface TxReceipt {
  statusName?: string
  status_name?: string
  txExecutionResultName?: string
  consensus_data?: {
    leader_receipt?: Array<{ result?: unknown }>
  }
}

export interface TxResult {
  hash: string
  receipt: TxReceipt
}

function parseJson(value: unknown): unknown {
  if (typeof value !== 'string') return value
  try {
    return JSON.parse(value)
  } catch {
    return null
  }
}

/**
 * Reads the contract's return value from the finalized leader receipt.
 * The SDK exposes the return payload as { readable } and a string return is
 * JSON-encoded, so unwrap up to three layers without trusting arbitrary data.
 */
export function receiptObject(receipt: TxReceipt): Record<string, unknown> | null {
  const leader = receipt.consensus_data?.leader_receipt?.[0]
  const result = leader?.result
  if (!result || typeof result !== 'object') return null

  const resultRecord = result as { payload?: unknown }
  const payload = resultRecord.payload
  const payloadRecord =
    payload && typeof payload === 'object' ? (payload as { readable?: unknown }) : null
  let value: unknown = payloadRecord?.readable ?? payload ?? result

  for (let depth = 0; depth < 4; depth += 1) {
    if (typeof value === 'string') {
      value = parseJson(value)
      if (value === null) return null
      continue
    }
    if (!value || typeof value !== 'object') return null
    if (Array.isArray(value)) return null
    const record = value as Record<string, unknown>
    if (typeof record.id === 'string' || typeof record.battle_id === 'string') return record
    if ('payload' in record) {
      value = (record as { payload?: unknown }).payload
      continue
    }
    return record
  }
  return null
}

export async function transact(
  account: string,
  functionName: string,
  args: unknown[],
  onStage?: (stage: TxStage) => void,
): Promise<TxResult> {
  const provider = (window as Window & { ethereum?: unknown }).ethereum
  if (!provider) throw new Error('No browser wallet found. Install MetaMask or Rabby.')

  const client = createClient({
    chain: studionet,
    endpoint: RPC_URL,
    account: account as Address,
    provider: provider as never,
  })

  onStage?.('estimating')
  const estimate = await client.estimateTransactionFeesForWrite({
    address: CONTRACT,
    functionName,
    args: args as never[],
  })

  onStage?.('signing')
  const hash = await client.writeContract({
    address: CONTRACT,
    functionName,
    args: args as never[],
    fees: {
      distribution: estimate.distribution,
      feeValue: estimate.feeValue,
    },
  })

  // A decided transaction is not necessarily a successful one. Wait for
  // finalization and require an actual successful execution before the UI
  // claims the move landed.
  onStage?.('consensus')
  const receipt = (await client.waitForTransactionReceipt({
    hash,
    waitUntil: 'finalized',
    interval: 3000,
    retries: 300,
  })) as unknown as TxReceipt

  if (!isSuccessful(receipt as never)) {
    const outcome =
      receipt.txExecutionResultName ?? receipt.status_name ?? receipt.statusName ?? 'UNKNOWN'
    throw new Error(`Transaction ${hash.slice(0, 10)} finished ${outcome.toLowerCase()}`)
  }

  onStage?.('done')
  return { hash, receipt }
}

export async function switchToStudio(): Promise<void> {
  const provider = (window as Window & { ethereum?: { request: (a: unknown) => Promise<unknown> } })
    .ethereum
  if (!provider) throw new Error('No browser wallet found.')

  const chainId = '0x' + CHAIN_ID.toString(16)
  try {
    await provider.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId }],
    })
  } catch (error) {
    const code = (error as { code?: number }).code
    if (code !== 4902) throw error
    await provider.request({
      method: 'wallet_addEthereumChain',
      params: [
        {
          chainId,
          chainName: 'GenLayer Studio',
          nativeCurrency: { name: 'GenLayer', symbol: 'GEN', decimals: 18 },
          rpcUrls: [RPC_URL],
          blockExplorerUrls: [EXPLORER],
        },
      ],
    })
  }
}

export async function connectWallet(): Promise<string> {
  const provider = (window as Window & { ethereum?: { request: (a: unknown) => Promise<unknown> } })
    .ethereum
  if (!provider) throw new Error('No browser wallet found. Install MetaMask or Rabby.')
  const accounts = (await provider.request({ method: 'eth_requestAccounts' })) as string[]
  if (!accounts?.[0]) throw new Error('Wallet returned no account.')
  await switchToStudio()
  return accounts[0]
}

export function shortAddress(value?: string | null): string {
  if (!value) return '—'
  return value.slice(0, 6) + '…' + value.slice(-4)
}

export function isRateLimit(error: unknown): boolean {
  const raw = error instanceof Error ? error.message : String(error)
  return /rate limit|too many requests|429/i.test(raw)
}

export function errorMessage(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error)
  const userError = raw.match(/UserError[:(]\s*([^\n)]+)/i)
  if (userError?.[1]) return userError[1].trim()
  const revert = raw.match(/reverted[^:]*:\s*([^\n]+)/i)
  if (revert?.[1]) return revert[1].trim().slice(0, 180)
  return raw.replace(/\s+/g, ' ').trim().slice(0, 180)
}

export function vibeColor(vibe: string): string {
  switch (vibe) {
    case 'feral':
      return 'var(--coral)'
    case 'cosmic':
      return 'var(--cyan)'
    case 'corporate':
      return 'var(--paper-dim)'
    case 'cursed':
      return 'var(--pink)'
    case 'wholesome':
      return 'var(--lime)'
    default:
      return 'var(--paper-dim)'
  }
}

export function dateLabel(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'ON CHAIN'
  return date
    .toLocaleDateString('en-US', { month: 'short', day: '2-digit' })
    .toUpperCase()
}
