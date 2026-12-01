import { Flame, Radio, Trophy } from 'lucide-react'
import { dateLabel, shortAddress } from '../lib/arena'
import type { Battle, Meme } from '../types'

interface BattleLogProps {
  battles: Battle[]
  memes: Meme[]
  loading?: boolean
}

export default function BattleLog({ battles, memes, loading = false }: BattleLogProps) {
  const nameOf = (id: string) => memes.find((meme) => meme.id === id)?.name ?? id.toUpperCase()
  const emojiOf = (id: string) => memes.find((meme) => meme.id === id)?.emoji ?? '✦'

  return (
    <div className="battle-log">
      <div className="battle-log__head">
        <span><Radio size={15} /> RECENT VERDICTS</span>
        <span>{loading && !battles.length ? '— ON TAPE' : `${battles.length} ON TAPE`}</span>
      </div>

      {loading && !battles.length && (
        <div className="battle-log__empty">
          <span>TUNING THE VERDICT FEED</span>
          <p>The judge is checking the tape. This should only take a moment.</p>
        </div>
      )}

      {!loading && !battles.length && (
        <div className="battle-log__empty">
          <span>NO BATTLES YET</span>
          <p>The judge is bored. Pick two memes and give it something to roast.</p>
        </div>
      )}

      {battles.map((battle) => {
        const aWon = battle.winner === 'A'
        const bWon = battle.winner === 'B'
        return (
          <article className="verdict" key={battle.id}>
            <div className="verdict__top">
              <span className="verdict__id">VERDICT / {battle.id.toUpperCase()}</span>
              <span className="verdict__date">{dateLabel(battle.created_at)}</span>
            </div>

            <div className="verdict__matchup">
              <div className={`verdict__side ${aWon ? 'verdict__side--won' : ''}`}>
                <span className="verdict__emoji" aria-hidden="true">{emojiOf(battle.attacker_meme)}</span>
                <div>
                  <span className="verdict__side-label">A / CHALLENGER</span>
                  <h3>{nameOf(battle.attacker_meme)}</h3>
                  <span className="verdict__owner">{shortAddress(battle.attacker)}</span>
                </div>
                <strong>{battle.score_a}</strong>
              </div>

              <div className="verdict__versus">VS</div>

              <div className={`verdict__side ${bWon ? 'verdict__side--won' : ''}`}>
                <span className="verdict__emoji" aria-hidden="true">{emojiOf(battle.defender_meme)}</span>
                <div>
                  <span className="verdict__side-label">B / DEFENDER</span>
                  <h3>{nameOf(battle.defender_meme)}</h3>
                  <span className="verdict__owner">{shortAddress(battle.defender)}</span>
                </div>
                <strong>{battle.score_b}</strong>
              </div>
            </div>

            <div className="verdict__bars" aria-hidden="true">
              <div><i style={{ width: `${battle.score_a}%` }} /></div>
              <div><i style={{ width: `${battle.score_b}%` }} /></div>
            </div>

            <blockquote className="verdict__roast">“{battle.roast}”</blockquote>

            <div className="verdict__footer">
              <span className="verdict__winner">
                <Trophy size={13} /> {nameOf(battle.winner_meme)} takes {battle.payout}
              </span>
              <span><Flame size={13} /> {battle.burned} burned</span>
              <span>POT {battle.pot}</span>
              <span>STAKE {battle.stake}</span>
            </div>
          </article>
        )
      })}
    </div>
  )
}
