import { AlertTriangle, Check, Coins, Loader2, ShieldCheck, Swords } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { asAddress, readAllowance, shortAddress, viewText } from '../lib/arena'
import type { Meme } from '../types'

export interface BattlePick {
  role: 'attacker' | 'defender'
  id: string
  nonce: number
}

interface BattleStageProps {
  memes: Meme[]
  account: string | null
  balance: string
  busy: boolean
  refreshKey: number
  pick: BattlePick | null
  onConnect: () => void
  onApproveArena: (amount: number) => void
  onBattle: (attacker: string, defender: string, stake: string) => void
}

function Combatant({ meme, side }: { meme: Meme; side: 'A' | 'B' }) {
  return (
    <div className="combatant">
      <div className="combatant__tag">{side === 'A' ? 'CHALLENGER' : 'DEFENDER'}</div>
      <div className="combatant__emoji" aria-hidden="true">{meme.emoji}</div>
      <div className="combatant__body">
        <h3>{meme.name}</h3>
        <span className="combatant__ticker">${meme.ticker}</span>
        <p>{meme.caption}</p>
      </div>
      <div className="combatant__stats">
        <span>PWR <b>{meme.power}</b></span>
        <span>AURA <b>{meme.aura}</b></span>
        <span>CHAOS <b>{meme.chaos}</b></span>
      </div>
      <div className="combatant__owner">{shortAddress(meme.creator)}</div>
    </div>
  )
}

export default function BattleStage({
  memes,
  account,
  balance,
  busy,
  refreshKey,
  pick,
  onConnect,
  onApproveArena,
  onBattle,
}: BattleStageProps) {
  const [attackerId, setAttackerId] = useState('')
  const [defenderId, setDefenderId] = useState('')
  const [stake, setStake] = useState('10')
  const [defenderAllowance, setDefenderAllowance] = useState('0')
  const [defenderBalance, setDefenderBalance] = useState('0')

  const mine = useMemo(
    () => memes.filter((meme) => account && meme.creator.toLowerCase() === account.toLowerCase()),
    [memes, account],
  )
  const rivals = useMemo(
    () => memes.filter((meme) => !account || meme.creator.toLowerCase() !== account.toLowerCase()),
    [memes, account],
  )

  const attacker = memes.find((meme) => meme.id === attackerId)
  const defender = memes.find((meme) => meme.id === defenderId)

  useEffect(() => {
    if (!mine.some((meme) => meme.id === attackerId)) {
      setAttackerId(mine[0]?.id ?? '')
    }
  }, [mine, attackerId])

  useEffect(() => {
    if (!pick) return
    const target = pick.role === 'attacker' ? mine : rivals
    if (target.some((meme) => meme.id === pick.id)) {
      if (pick.role === 'attacker') setAttackerId(pick.id)
      else setDefenderId(pick.id)
    }
  }, [pick, mine, rivals])

  useEffect(() => {
    if (!rivals.some((meme) => meme.id === defenderId)) {
      setDefenderId(rivals[0]?.id ?? '')
    }
  }, [rivals, defenderId])

  useEffect(() => {
    let live = true
    if (!defender) {
      setDefenderAllowance('0')
      setDefenderBalance('0')
      return
    }
    Promise.all([
      readAllowance(defender.creator),
      viewText('balance_of', [asAddress(defender.creator)]),
    ])
      .then(([allowance, rivalBalance]) => {
        if (!live) return
        setDefenderAllowance(allowance)
        setDefenderBalance(rivalBalance)
      })
      .catch(() => {
        if (!live) return
        setDefenderAllowance('0')
        setDefenderBalance('0')
      })
    return () => {
      live = false
    }
  }, [defender, refreshKey])

  const stakeValue = Number(stake)
  const validStake = Number.isFinite(stakeValue) && stakeValue > 0 && Number.isInteger(stakeValue)
  const armed = Number(defenderAllowance) >= stakeValue && validStake
  const isDefender = Boolean(
    account && defender && defender.creator.toLowerCase() === account.toLowerCase(),
  )
  const enoughBalance = Number(balance) >= stakeValue
  const defenderCanCover = Number(defenderBalance) >= stakeValue
  const canBattle = Boolean(
    account &&
      attacker &&
      defender &&
      attacker.creator.toLowerCase() === account.toLowerCase() &&
      defender.creator.toLowerCase() !== account.toLowerCase() &&
      armed &&
      enoughBalance &&
      defenderCanCover &&
      validStake,
  )

  function statusCopy() {
    if (!account) return 'Connect a wallet to pick a side.'
    if (!attacker) return 'Forge a meme first. The ring needs a challenger.'
    if (!defender) return 'No rival memes yet. Another wallet has to forge one.'
    if (attacker.creator.toLowerCase() !== account.toLowerCase()) {
      return 'You can only throw a meme you created.'
    }
    if (!validStake) return 'Set a whole-number stake above zero.'
    if (!enoughBalance) return `You only have ${balance} CHAOS to stake.`
    if (!defenderCanCover) return `${shortAddress(defender.creator)} cannot cover a ${stake} CHAOS stake.`
    if (!armed && isDefender) {
      return `You are defending. Arming sets a spending budget: each battle uses the stake, and any challenger can draw from what remains. Arm with at least ${stake} CHAOS.`
    }
    if (!armed) {
      return `${shortAddress(defender.creator)} has to arm the arena with a ${stake} CHAOS budget first.`
    }
    return 'Both sides are covered. The judge is warming up.'
  }

  return (
    <div className="battle-stage">
      <div className="battle-stage__selects">
        <label className="select-field">
          <span>YOUR CHALLENGER</span>
          <select
            value={attackerId}
            onChange={(event) => setAttackerId(event.target.value)}
            disabled={!mine.length || busy}
          >
            {!mine.length && <option value="">{account ? 'No memes yet' : 'Connect to load yours'}</option>}
            {mine.map((meme) => (
              <option key={meme.id} value={meme.id}>
                {meme.name} — ${meme.ticker} / PWR {meme.power}
              </option>
            ))}
          </select>
        </label>

        <label className="select-field">
          <span>RIVAL DEFENDER</span>
          <select
            value={defenderId}
            onChange={(event) => setDefenderId(event.target.value)}
            disabled={!rivals.length || busy}
          >
            {!rivals.length && <option value="">No rivals yet</option>}
            {rivals.map((meme) => (
              <option key={meme.id} value={meme.id}>
                {meme.name} — ${meme.ticker} / PWR {meme.power}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="battle-card">
        <div className="battle-card__side battle-card__side--a">
          {attacker ? <Combatant meme={attacker} side="A" /> : (
            <div className="combatant combatant--empty">
              <div className="combatant__tag">CHALLENGER</div>
              <div className="combatant__empty-mark">01</div>
              <p>{account ? 'Forge a meme to fill this slot.' : 'Connect to field a challenger.'}</p>
            </div>
          )}
        </div>

        <div className="versus" aria-hidden="true">
          <span>VS</span>
          <small>LLM<br />JUDGE</small>
        </div>

        <div className="battle-card__side battle-card__side--b">
          {defender ? <Combatant meme={defender} side="B" /> : (
            <div className="combatant combatant--empty">
              <div className="combatant__tag">DEFENDER</div>
              <div className="combatant__empty-mark">02</div>
              <p>Wait for a rival meme.</p>
            </div>
          )}
        </div>
      </div>

      <div className="battle-controls">
        <div className="stake-box">
          <label htmlFor="stake">STAKE PER SIDE</label>
          <div className="stake-box__row">
            <Coins size={18} />
            <input
              id="stake"
              type="number"
              min={1}
              step={1}
              value={stake}
              onChange={(event) => setStake(event.target.value)}
              disabled={busy}
            />
            <span>CHAOS</span>
          </div>
          <div className="stake-box__presets">
            {[5, 10, 25].map((amount) => (
              <button key={amount} type="button" onClick={() => setStake(String(amount))} disabled={busy}>
                {amount}
              </button>
            ))}
          </div>
        </div>

        <div className="battle-status">
          <div className={`battle-status__line ${armed ? 'battle-status__line--ok' : ''}`}>
            {armed ? <Check size={15} /> : <AlertTriangle size={15} />}
            <span>{statusCopy()}</span>
          </div>
          <div className="battle-status__meta">
            <span>
              <ShieldCheck size={13} /> Arena allowance: {defenderAllowance} CHAOS
            </span>
            <span>
              <Swords size={13} /> Pot: {validStake ? stakeValue * 2 : 0} CHAOS · 5% burned
            </span>
          </div>
        </div>

        <div className="battle-actions">
          {!account ? (
            <button className="btn btn--lime" onClick={onConnect}>
              Connect to enter
            </button>
          ) : isDefender && !armed ? (
            <button className="btn btn--coral" onClick={() => onApproveArena(Math.max(20, stakeValue || 0))} disabled={busy}>
              {busy ? <Loader2 size={16} className="spin" /> : <ShieldCheck size={16} />}
              Arm arena
            </button>
          ) : (
            <button
              className="btn btn--coral"
              disabled={!canBattle || busy}
              onClick={() => onBattle(attackerId, defenderId, stake)}
            >
              {busy ? <Loader2 size={16} className="spin" /> : <Swords size={16} />}
              {busy ? 'Fighting…' : 'Throw down'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
