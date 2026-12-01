import { Crown, Flame } from 'lucide-react'
import type { Meme } from '../types'

export default function Leaderboard({ rows, loading = false }: { rows: Meme[]; loading?: boolean }) {
  const topScore = Math.max(1, ...rows.map((row) => row.score ?? row.power))
  return (
    <aside className="leaderboard">
      <div className="leaderboard__head">
        <span><Crown size={15} /> HALL OF FLAME</span>
        <span>CONTRACT SCORE</span>
      </div>

      {!rows.length && (
        <p className="leaderboard__empty">
          {loading ? 'Tallying the hall. Hold the confetti.' : 'The hall is empty. Forge something legendary.'}
        </p>
      )}

      {rows.map((meme, index) => {
        const score = meme.score ?? meme.power
        return (
          <div className={`leader-row ${index === 0 ? 'leader-row--first' : ''}`} key={meme.id}>
            <span className="leader-row__rank">{String(index + 1).padStart(2, '0')}</span>
            <span className="leader-row__emoji" aria-hidden="true">{meme.emoji}</span>
            <div className="leader-row__body">
              <div className="leader-row__name">
                <h3>{meme.name}</h3>
                <span>${meme.ticker}</span>
              </div>
              <div className="leader-row__bar">
                <i style={{ width: `${Math.max(6, (score / topScore) * 100)}%` }} />
              </div>
              <div className="leader-row__meta">
                <span>{meme.wins}W / {meme.losses}L</span>
                <span><Flame size={11} /> {meme.tips} tipped</span>
              </div>
            </div>
            <span className="leader-row__score">{score}</span>
          </div>
        )
      })}
    </aside>
  )
}
