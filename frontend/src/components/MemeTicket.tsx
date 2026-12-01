import { Coins, Swords, Trophy } from 'lucide-react'
import type { CSSProperties } from 'react'
import { dateLabel, shortAddress, vibeColor } from '../lib/arena'
import type { Meme } from '../types'

interface MemeTicketProps {
  meme: Meme
  index: number
  account: string | null
  featured?: boolean
  fresh?: boolean
  onTip: (meme: Meme, amount: number) => void
  onPick: (meme: Meme, role: 'attacker' | 'defender') => void
}

export default function MemeTicket({
  meme,
  index,
  account,
  featured = false,
  fresh = false,
  onTip,
  onPick,
}: MemeTicketProps) {
  const mine = Boolean(account && meme.creator.toLowerCase() === account.toLowerCase())

  return (
    <article
      className={`ticket ${featured ? 'ticket--featured' : ''} ${fresh ? 'ticket--fresh' : ''}`}
      style={{ '--accent': vibeColor(meme.vibe) } as CSSProperties}
    >
      <div className="ticket__perf ticket__perf--left" />
      <div className="ticket__perf ticket__perf--right" />

      <div className="ticket__head">
        <span className="ticket__id">{meme.id.toUpperCase()}</span>
        <span className="ticket__vibe">{meme.vibe}</span>
        {featured && <span className="ticket__featured-tag">FEATURED</span>}
        {mine && <span className="ticket__mine">YOURS</span>}
      </div>

      <div className="ticket__face">
        <div className="ticket__emoji" aria-hidden="true">
          {meme.emoji}
        </div>
        <div className="ticket__titlewrap">
          <span className="ticket__index">NO. {String(index + 1).padStart(2, '0')}</span>
          <h3>{meme.name}</h3>
          <span className="ticket__ticker">${meme.ticker}</span>
        </div>
      </div>

      <p className="ticket__caption">{meme.caption}</p>
      <p className="ticket__lore">{meme.lore}</p>

      <div className="ticket__stats">
        <div className="ticket__stat">
          <span>AURA</span>
          <strong>{meme.aura}</strong>
        </div>
        <div className="ticket__stat">
          <span>CHAOS</span>
          <strong>{meme.chaos}</strong>
        </div>
        <div className="ticket__stat">
          <span>POWER</span>
          <strong>{meme.power}</strong>
        </div>
        <div className="ticket__stat">
          <span>W / L</span>
          <strong>
            {meme.wins} / {meme.losses}
          </strong>
        </div>
      </div>

      <div className="ticket__meta">
        <span>
          <Trophy size={12} /> {meme.tips} tipped
        </span>
        <span>{dateLabel(meme.created_at)}</span>
      </div>

      <div className="ticket__footer">
        <span className="ticket__creator">{mine ? 'YOU' : shortAddress(meme.creator)}</span>
        <span>{meme.minted} minted</span>
      </div>

      <div className="ticket__actions">
        {mine ? (
          <button className="btn btn--ink btn--small" onClick={() => onPick(meme, 'attacker')}>
            <Swords size={14} /> Throw in
          </button>
        ) : (
          <button className="btn btn--ink btn--small" onClick={() => onPick(meme, 'defender')}>
            <Swords size={14} /> Challenge
          </button>
        )}
        <button
          className="btn btn--ghost-ink btn--small"
          onClick={() => onTip(meme, 5)}
          disabled={!account}
          title={account ? 'Send 5 CHAOS to the creator' : 'Connect a wallet to tip'}
        >
          <Coins size={14} /> Tip 5
        </button>
      </div>
    </article>
  )
}
