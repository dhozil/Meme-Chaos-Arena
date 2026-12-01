import BattleLog from '../components/BattleLog'
import BattleStage, { type BattlePick } from '../components/BattleStage'
import Leaderboard from '../components/Leaderboard'
import PageHead from '../components/PageHead'
import type { Battle, Meme } from '../types'

interface RingPageProps {
  memes: Meme[]
  battles: Battle[]
  leaderboard: Meme[]
  account: string | null
  balance: string
  busy: boolean
  loading: boolean
  refreshKey: number
  pick: BattlePick | null
  onConnect: () => void
  onApproveArena: (amount: number) => void
  onBattle: (attacker: string, defender: string, stake: string) => void
}

export default function RingPage({
  memes,
  battles,
  leaderboard,
  account,
  balance,
  busy,
  loading,
  refreshKey,
  pick,
  onConnect,
  onApproveArena,
  onBattle,
}: RingPageProps) {
  return (
    <section className="page page--ring">
      <PageHead copy="The challenger stakes CHAOS. The defender arms the arena with an allowance, and every battle spends from that budget. An LLM judge compares their lore and power, then writes the roast. Winner takes 95% of the pot; the rest is burned.">
        TWO MEMES ENTER.<br />
        <span className="outline-word outline-word--coral">ONE GETS ROASTED.</span>
      </PageHead>

      <BattleStage
        memes={memes}
        account={account}
        balance={balance}
        busy={busy}
        refreshKey={refreshKey}
        pick={pick}
        onConnect={onConnect}
        onApproveArena={onApproveArena}
        onBattle={onBattle}
      />

      <div className="battle__lower">
        <BattleLog battles={battles} memes={memes} loading={loading} />
        <Leaderboard rows={leaderboard} loading={loading} />
      </div>
    </section>
  )
}