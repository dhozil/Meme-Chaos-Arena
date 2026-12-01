import { ArrowUpRight, RefreshCw } from 'lucide-react'
import PageHead from '../components/PageHead'
import WalletPanel from '../components/WalletPanel'
import { CONTRACT, EXPLORER, shortAddress } from '../lib/arena'
import type { TokenInfo } from '../types'

interface LedgerPageProps {
  account: string | null
  balance: string
  arenaAllowance: string
  info: TokenInfo | null
  busy: boolean
  refreshing: boolean
  onConnect: () => void
  onRefresh: () => void
  onTransfer: (to: string, amount: string) => void
  onBurn: (amount: string) => void
  onApprove: (spender: string, amount: string) => void
  onTransferFrom: (owner: string, amount: string) => void
}

export default function LedgerPage({
  account,
  balance,
  arenaAllowance,
  info,
  busy,
  refreshing,
  onConnect,
  onRefresh,
  onTransfer,
  onBurn,
  onApprove,
  onTransferFrom,
}: LedgerPageProps) {
  return (
    <section className="page page--ledger">
      <PageHead
        copy="Balances, allowances, transfers and burns: the plumbing that lets a defender's stake get locked. The arena only spends an allowance you explicitly approved, and each battle spends it down. Everything else stays in your wallet."
        aside={
          <div className="contract-tag">
            <span>TOKEN CONTRACT</span>
            <a href={`${EXPLORER}/address/${CONTRACT}`} target="_blank" rel="noreferrer">
              {shortAddress(CONTRACT)} <ArrowUpRight size={13} />
            </a>
          </div>
        }
      >
        TOKEN<br />
        <span className="accent">BOOKKEEPING.</span>
      </PageHead>

      <WalletPanel
        account={account}
        balance={balance}
        info={info}
        busy={busy}
        onConnect={onConnect}
        onRefresh={onRefresh}
        onTransfer={onTransfer}
        onBurn={onBurn}
        onApprove={onApprove}
        onTransferFrom={onTransferFrom}
      />

      {account && (
        <div className="ledger__status">
          <span><RefreshCw size={13} className={refreshing ? 'spin' : ''} /> AUTO-REFRESH / 60S</span>
          <span>YOUR ARENA ALLOWANCE: {arenaAllowance} CHAOS</span>
          <span>WALLET: {shortAddress(account)}</span>
        </div>
      )}
    </section>
  )
}