export interface Meme {
  id: string
  creator: string
  prompt: string
  name: string
  ticker: string
  emoji: string
  caption: string
  lore: string
  vibe: string
  aura: number
  chaos: number
  power: number
  minted: string
  wins: number
  losses: number
  battles: number
  tips: string
  created_at: string
  score?: number
  minted_now?: string
  new_balance?: string
}

export interface Battle {
  id: string
  attacker_meme: string
  defender_meme: string
  attacker: string
  defender: string
  stake: string
  winner: string
  winner_meme: string
  roast: string
  score_a: number
  score_b: number
  pot: string
  payout: string
  burned: string
  created_at: string
}

export interface TokenInfo {
  name: string
  symbol: string
  owner: string
  total_supply: string
  burned_total: string
  meme_count: number
  battle_count: number
}

export type MemeFilter =
  | 'all'
  | 'mine'
  | 'feral'
  | 'cosmic'
  | 'corporate'
  | 'cursed'
  | 'wholesome'

export type ToastKind = 'success' | 'error' | 'info'

export interface ToastState {
  id: number
  kind: ToastKind
  title: string
  detail?: string
}
