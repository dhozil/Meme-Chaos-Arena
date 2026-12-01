import { RefreshCw, Sparkles } from 'lucide-react'
import MemeTicket from '../components/MemeTicket'
import PageHead from '../components/PageHead'
import { Link } from '../lib/router'
import type { Meme, MemeFilter } from '../types'

export const FILTERS: { key: MemeFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'mine', label: 'Mine' },
  { key: 'feral', label: 'Feral' },
  { key: 'cosmic', label: 'Cosmic' },
  { key: 'corporate', label: 'Corporate' },
  { key: 'cursed', label: 'Cursed' },
  { key: 'wholesome', label: 'Wholesome' },
]

interface WallPageProps {
  account: string | null
  memes: Meme[]
  filtered: Meme[]
  filter: MemeFilter
  loading: boolean
  loadError: string | null
  freshId: string | null
  onFilter: (filter: MemeFilter) => void
  onTip: (meme: Meme, amount: number) => void
  onPick: (meme: Meme, role: 'attacker' | 'defender') => void
  onRetry: () => void
}

export default function WallPage({
  account,
  memes,
  filtered,
  filter,
  loading,
  loadError,
  freshId,
  onFilter,
  onTip,
  onPick,
  onRetry,
}: WallPageProps) {
  const filters = (
    <div className="gallery__toolbar">
      <div className="filters" role="group" aria-label="Filter memes">
        {FILTERS.map((item) => (
          <button
            key={item.key}
            type="button"
            className={filter === item.key ? 'is-active' : ''}
            onClick={() => onFilter(item.key)}
            aria-pressed={filter === item.key}
          >
            {item.label}
          </button>
        ))}
      </div>
      <span className="gallery__count">{filtered.length} TICKETS</span>
    </div>
  )

  return (
    <section className="page page--wall">
      <PageHead
        copy="Every ticket is a real on-chain meme with its own supply, aura and fight record. Tip the funny ones, or throw one into the ring. Filters narrow the pile; they do not hide the receipts."
        aside={filters}
      >
        FRESH FROM THE<br />
        <span className="accent">COMPOST HEAP.</span>
      </PageHead>

      {loadError && !memes.length && !loading ? (
        <div className="empty-state">
          <span>THE FEED IS JAMMED</span>
          <p>{loadError}</p>
          <button type="button" className="btn btn--lime" onClick={onRetry}>
            <RefreshCw size={16} /> Retry reads
          </button>
        </div>
      ) : loading ? (
        <div className="gallery">
          {[0, 1, 2].map((index) => (
            <div className="ticket ticket--skeleton" key={index}>
              <div className="skel skel--short" />
              <div className="skel skel--title" />
              <div className="skel skel--line" />
              <div className="skel skel--line" />
              <div className="skel skel--stats" />
            </div>
          ))}
        </div>
      ) : filtered.length ? (
        <div
          className={`gallery${filtered.length === 1 ? ' gallery--single' : filtered.length === 2 ? ' gallery--pair' : ''}`}
        >
          {filtered.map((meme, index) => (
            <MemeTicket
              key={meme.id}
              meme={meme}
              index={index}
              account={account}
              featured={index === 0}
              fresh={meme.id === freshId}
              onTip={onTip}
              onPick={onPick}
            />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <span>NOTHING IN THIS PILE</span>
          <p>
            {filter === 'mine'
              ? 'You have not forged a meme yet. The machine is right there.'
              : 'No memes match this filter. Try another vibe.'}
          </p>
          <Link className="btn btn--lime" to="/forge">
            <Sparkles size={16} /> Go forge one
          </Link>
        </div>
      )}
    </section>
  )
}