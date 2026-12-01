import {
  ArrowLeftRight,
  ChevronDown,
  ExternalLink,
  Flame,
  Loader2,
  RefreshCw,
  Send,
  ShieldCheck,
  Wallet,
} from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { CONTRACT, EXPLORER, shortAddress } from '../lib/arena'
import type { TokenInfo } from '../types'

interface WalletPanelProps {
  account: string | null
  balance: string
  info: TokenInfo | null
  busy: boolean
  onConnect: () => void
  onRefresh: () => void
  onTransfer: (to: string, amount: string) => void
  onBurn: (amount: string) => void
  onApprove: (spender: string, amount: string) => void
  onTransferFrom: (owner: string, amount: string) => void
}

export default function WalletPanel({
  account,
  balance,
  info,
  busy,
  onConnect,
  onRefresh,
  onTransfer,
  onBurn,
  onApprove,
  onTransferFrom,
}: WalletPanelProps) {
  const [recipient, setRecipient] = useState('')
  const [amount, setAmount] = useState('5')
  const [burnAmount, setBurnAmount] = useState('1')
  const [spender, setSpender] = useState<string>(CONTRACT)
  const [approveAmount, setApproveAmount] = useState('20')
  const [owner, setOwner] = useState('')
  const [heistAmount, setHeistAmount] = useState('5')

  function transfer(event: FormEvent) {
    event.preventDefault()
    onTransfer(recipient.trim(), amount)
  }

  function approve(event: FormEvent) {
    event.preventDefault()
    onApprove(spender.trim(), approveAmount)
  }

  function heist(event: FormEvent) {
    event.preventDefault()
    onTransferFrom(owner.trim(), heistAmount)
  }

  return (
    <div className="ledger__grid">
      <div className="wallet-card">
        <div className="wallet-card__bar">
          <span><Wallet size={15} /> YOUR WALLET</span>
          <button type="button" className="icon-btn" onClick={onRefresh} aria-label="Refresh arena data" disabled={busy}>
            <RefreshCw size={14} className={busy ? 'spin' : ''} />
          </button>
        </div>
        {account ? (
          <>
            <p className="wallet-card__address">{shortAddress(account)}</p>
            <p className="wallet-card__label">CHAOS BALANCE</p>
            <p className="wallet-card__balance">{balance}</p>
            <div className="wallet-card__meta">
              <span>SUPPLY {info?.total_supply ?? '—'}</span>
              <span>BURNED {info?.burned_total ?? '—'}</span>
            </div>
            <a
              className="wallet-card__link"
              href={`${EXPLORER}/address/${account}`}
              target="_blank"
              rel="noreferrer"
            >
              View on explorer <ExternalLink size={12} />
            </a>
          </>
        ) : (
          <>
            <p className="wallet-card__label">NOT CONNECTED</p>
            <p className="wallet-card__copy">
              Connect a GenLayer Studio wallet to forge, tip, transfer and battle.
            </p>
            <button className="btn btn--lime" onClick={onConnect}>
              <Wallet size={16} /> Connect wallet
            </button>
          </>
        )}
      </div>

      <form className="ledger-card" onSubmit={transfer}>
        <div className="ledger-card__head">
          <Send size={16} />
          <h3>Send CHAOS</h3>
        </div>
        <p className="ledger-card__copy">
          Move the arena token to another wallet. No fee beyond the network's fee.
        </p>
        <label className="field">
          <span>RECIPIENT</span>
          <input
            value={recipient}
            onChange={(event) => setRecipient(event.target.value)}
            placeholder="0x…"
            spellCheck={false}
            disabled={!account || busy}
          />
        </label>
        <label className="field">
          <span>AMOUNT</span>
          <input
            type="number"
            min={1}
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            disabled={!account || busy}
          />
        </label>
        <button className="btn btn--lime btn--full" type="submit" disabled={!account || busy}>
          {busy ? <Loader2 size={15} className="spin" /> : <ArrowLeftRight size={15} />}
          Send tokens
        </button>
      </form>

      <div className="ledger-card ledger-card--danger">
        <div className="ledger-card__head">
          <Flame size={16} />
          <h3>Burn your own</h3>
        </div>
        <p className="ledger-card__copy">
          Burned tokens leave the supply forever. The arena keeps a receipt.
        </p>
        <label className="field">
          <span>AMOUNT TO BURN</span>
          <input
            type="number"
            min={1}
            value={burnAmount}
            onChange={(event) => setBurnAmount(event.target.value)}
            disabled={!account || busy}
          />
        </label>
        <button className="btn btn--coral btn--full" type="button" onClick={() => onBurn(burnAmount)} disabled={!account || busy}>
          {busy ? <Loader2 size={15} className="spin" /> : <Flame size={15} />}
          Burn it
        </button>
      </div>

      <details className="ledger-card ledger-card--advanced">
        <summary>
          <ShieldCheck size={16} />
          <span>Allowance control room</span>
          <ChevronDown className="ledger-card__chevron" size={16} aria-hidden="true" />
        </summary>
        <p className="ledger-card__copy">
          Approve a spender, or spend an allowance someone gave you. The battle arena needs an
          allowance to lock the defender's stake, and each battle spends it down.
        </p>

        <form className="ledger-form" onSubmit={approve}>
          <label className="field">
            <span>SPENDER</span>
            <input
              value={spender}
              onChange={(event) => setSpender(event.target.value)}
              placeholder="0x…"
              spellCheck={false}
              disabled={!account || busy}
            />
          </label>
          <label className="field">
            <span>ALLOWANCE</span>
            <input
              type="number"
              min={0}
              value={approveAmount}
              onChange={(event) => setApproveAmount(event.target.value)}
              disabled={!account || busy}
            />
          </label>
          <button className="btn btn--ink btn--full" type="submit" disabled={!account || busy}>
            Approve spender
          </button>
        </form>

        <hr />

        <form className="ledger-form" onSubmit={heist}>
          <label className="field">
            <span>ALLOWANCE OWNER</span>
            <input
              value={owner}
              onChange={(event) => setOwner(event.target.value)}
              placeholder="0x…"
              spellCheck={false}
              disabled={!account || busy}
            />
          </label>
          <label className="field">
            <span>AMOUNT TO PULL</span>
            <input
              type="number"
              min={1}
              value={heistAmount}
              onChange={(event) => setHeistAmount(event.target.value)}
              disabled={!account || busy}
            />
          </label>
          <button className="btn btn--ink btn--full" type="submit" disabled={!account || busy}>
            Spend allowance
          </button>
        </form>
      </details>
    </div>
  )
}
