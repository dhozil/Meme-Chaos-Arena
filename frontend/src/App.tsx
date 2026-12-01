import { AlertTriangle, ArrowUpRight, Loader2, Menu, Wallet, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import Toast from './components/Toast'
import type { BattlePick } from './components/BattleStage'
import { Link, navigate, usePath } from './lib/router'
import {
  CONTRACT,
  EXPLORER,
  asAddress,
  connectWallet,
  errorMessage,
  isAddress,
  isRateLimit,
  loadArena,
  receiptObject,
  shortAddress,
  switchToStudio,
  transact,
  type TxStage,
} from './lib/arena'
import ForgePage from './pages/ForgePage'
import HomePage from './pages/HomePage'
import LedgerPage from './pages/LedgerPage'
import RingPage from './pages/RingPage'
import WallPage from './pages/WallPage'
import type { Battle, Meme, MemeFilter, ToastState, TokenInfo } from './types'

type ArenaSnapshot = Awaited<ReturnType<typeof loadArena>>

interface Eip1193Provider {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>
  on?: (event: string, handler: (payload: unknown) => void) => void
  removeListener?: (event: string, handler: (payload: unknown) => void) => void
}

function getEthereum(): Eip1193Provider | undefined {
  return (window as unknown as { ethereum?: Eip1193Provider }).ethereum
}

export default function App() {
  const path = usePath()
  const [info, setInfo] = useState<TokenInfo | null>(null)
  const [memes, setMemes] = useState<Meme[]>([])
  const [battles, setBattles] = useState<Battle[]>([])
  const [leaderboard, setLeaderboard] = useState<Meme[]>([])
  const [balance, setBalance] = useState('0')
  const [arenaAllowance, setArenaAllowance] = useState('0')
  const [account, setAccount] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const [busyLabel, setBusyLabel] = useState<string | null>(null)
  const [txStage, setTxStage] = useState<TxStage | null>(null)
  const [toast, setToast] = useState<ToastState | null>(null)
  const [filter, setFilter] = useState<MemeFilter>('all')
  const [freshId, setFreshId] = useState<string | null>(null)
  const [pick, setPick] = useState<BattlePick | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)

  const pushToast = useCallback((kind: ToastState['kind'], title: string, detail?: string) => {
    setToast({ id: Date.now() + Math.random(), kind, title, detail })
  }, [])

  const closeToast = useCallback(() => setToast(null), [])

  const refresh = useCallback(
    async (quiet = false): Promise<ArenaSnapshot | null> => {
      if (!CONTRACT) {
        setLoading(false)
        return null
      }
      if (!quiet) setRefreshing(true)
      try {
        const snapshot = await loadArena(account)
        if (snapshot.info) setInfo(snapshot.info)
        if (snapshot.memes) setMemes(snapshot.memes)
        if (snapshot.battles) setBattles(snapshot.battles)
        if (snapshot.leaderboard) setLeaderboard(snapshot.leaderboard)
        if (snapshot.balance) setBalance(snapshot.balance)
        if (snapshot.allowance) setArenaAllowance(snapshot.allowance)
        setLoadError(snapshot.partialError)
        return snapshot
      } catch (error) {
        const rateLimited = isRateLimit(error)
        setLoadError(
          rateLimited
            ? 'Studionet is rate-limiting reads. The arena will retry quietly.'
            : errorMessage(error),
        )
        if (!quiet && !rateLimited) {
          pushToast('error', 'The arena did not answer', errorMessage(error))
        }
        return null
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    [account, pushToast],
  )

  useEffect(() => {
    void refresh()
  }, [refresh, refreshKey])

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!busyLabel && !document.hidden) void refresh(true)
    }, 60000)
    return () => window.clearInterval(timer)
  }, [refresh, busyLabel])

  useEffect(() => {
    if (!freshId) return
    const timer = window.setTimeout(() => setFreshId(null), 12000)
    return () => window.clearTimeout(timer)
  }, [freshId])

  useEffect(() => {
    setMenuOpen(false)
  }, [path])

  useEffect(() => {
    const ethereum = getEthereum()
    if (!ethereum) return
    let live = true

    ethereum
      .request({ method: 'eth_accounts' })
      .then((accounts) => {
        if (!live) return
        const list = accounts as string[]
        setAccount(list[0] ?? null)
      })
      .catch(() => undefined)

    const handleAccounts = (payload: unknown) => {
      const list = payload as string[]
      setAccount(list[0] ?? null)
    }
    const handleChain = () => {
      setRefreshKey((value) => value + 1)
    }

    ethereum.on?.('accountsChanged', handleAccounts)
    ethereum.on?.('chainChanged', handleChain)
    return () => {
      live = false
      ethereum.removeListener?.('accountsChanged', handleAccounts)
      ethereum.removeListener?.('chainChanged', handleChain)
    }
  }, [])

  const runTx = useCallback(
    async (
      label: string,
      functionName: string,
      args: unknown[],
      successTitle: string,
    ) => {
      if (!CONTRACT) {
        pushToast('error', 'No contract configured', 'Add VITE_CONTRACT_ADDRESS to frontend/.env.local.')
        return null
      }
      if (!account) {
        pushToast('info', 'Connect a wallet first', 'The arena needs a signer for this move.')
        return null
      }
      setBusyLabel(label)
      setTxStage('estimating')
      try {
        const result = await transact(account, functionName, args, setTxStage)
        setTxStage('done')
        pushToast(
          'success',
          successTitle,
          `Tx ${shortAddress(result.hash)} finalized on Studionet.`,
        )
        const snapshot = await refresh(true)
        return { snapshot, receipt: result.receipt }
      } catch (error) {
        pushToast('error', `${label} failed`, errorMessage(error))
        return null
      } finally {
        setBusyLabel(null)
        setTxStage(null)
      }
    },
    [account, pushToast, refresh],
  )

  const handleConnect = useCallback(async () => {
    try {
      const next = await connectWallet()
      setAccount(next)
      pushToast('success', 'Wallet linked', shortAddress(next))
    } catch (error) {
      pushToast('error', 'Wallet connection failed', errorMessage(error))
    }
  }, [pushToast])

  const handleSwitch = useCallback(async () => {
    try {
      await switchToStudio()
      pushToast('success', 'Network switched', 'GenLayer Studio · chain 61999')
    } catch (error) {
      pushToast('error', 'Could not switch network', errorMessage(error))
    }
  }, [pushToast])

  const handleForge = async (idea: string) => {
    const knownIds = new Set(memes.map((meme) => meme.id))
    const result = await runTx('Forge', 'forge_meme', [idea], 'A new meme crawls out')
    if (!result) return

    // Prefer the id returned by the exact finalized transaction. If an older
    // Studio receipt cannot be decoded, only accept a meme belonging to this
    // wallet that did not exist before the forge. Never highlight memes[0].
    const returned = receiptObject(result.receipt)
    const returnedId = typeof returned?.id === 'string' ? returned.id : null
    const fallback =
      result.snapshot?.memes?.find(
        (meme) =>
          Boolean(account) &&
          meme.creator.toLowerCase() === account?.toLowerCase() &&
          !knownIds.has(meme.id),
      ) ?? null
    const fresh = returnedId ?? fallback?.id ?? null
    if (fresh) setFreshId(fresh)
    navigate('/wall')
  }

  const handleTip = async (meme: Meme, amount: number) => {
    if (!account) {
      pushToast('info', 'Connect a wallet to tip', 'Tips go straight to the meme creator.')
      return
    }
    await runTx('Tip', 'tip_meme', [meme.id, BigInt(amount)], `Tipped ${meme.name}`)
  }

  const handlePick = (meme: Meme, role: 'attacker' | 'defender') => {
    setPick({ role, id: meme.id, nonce: Date.now() })
    navigate('/ring')
  }

  const handleApproveArena = async (amount: number) => {
    await runTx(
      'Arm arena',
      'approve',
      [asAddress(CONTRACT), BigInt(amount)],
      'The arena is armed',
    )
  }

  const handleBattle = async (attacker: string, defender: string, stake: string) => {
    await runTx('Battle', 'battle', [attacker, defender, BigInt(stake)], 'The verdict is in')
    setPick(null)
  }

  const handleTransfer = async (to: string, amount: string) => {
    if (!isAddress(to)) {
      pushToast('error', 'Bad recipient', 'Enter a complete 0x… address.')
      return
    }
    if (!Number.isInteger(Number(amount)) || Number(amount) <= 0) {
      pushToast('error', 'Bad amount', 'Use a whole number above zero.')
      return
    }
    await runTx('Transfer', 'transfer', [asAddress(to), BigInt(amount)], 'Tokens sent')
  }

  const handleBurn = async (amount: string) => {
    if (!Number.isInteger(Number(amount)) || Number(amount) <= 0) {
      pushToast('error', 'Bad amount', 'Use a whole number above zero.')
      return
    }
    await runTx('Burn', 'burn', [BigInt(amount)], 'Tokens reduced to ash')
  }

  const handleApprove = async (spender: string, amount: string) => {
    if (!isAddress(spender)) {
      pushToast('error', 'Bad spender', 'Enter a complete 0x… address.')
      return
    }
    if (!Number.isInteger(Number(amount)) || Number(amount) < 0) {
      pushToast('error', 'Bad allowance', 'Use a whole number zero or above.')
      return
    }
    await runTx('Approve', 'approve', [asAddress(spender), BigInt(amount)], 'Allowance updated')
  }

  const handleTransferFrom = async (owner: string, amount: string) => {
    if (!account) return
    if (!isAddress(owner)) {
      pushToast('error', 'Bad owner', 'Enter a complete 0x… address.')
      return
    }
    if (!Number.isInteger(Number(amount)) || Number(amount) <= 0) {
      pushToast('error', 'Bad amount', 'Use a whole number above zero.')
      return
    }
    await runTx(
      'Allowance pull',
      'transfer_from',
      [asAddress(owner), asAddress(account), BigInt(amount)],
      'Allowance spent',
    )
  }

  const filtered = useMemo(() => {
    return memes.filter((meme) => {
      if (filter === 'all') return true
      if (filter === 'mine') {
        return Boolean(account && meme.creator.toLowerCase() === account.toLowerCase())
      }
      return meme.vibe === filter
    })
  }, [memes, filter, account])

  const busy = Boolean(busyLabel)
  const stageText =
    txStage === 'estimating'
      ? 'Simulating the move and pricing its fees.'
      : txStage === 'signing'
        ? 'Confirm the transaction in your wallet.'
        : txStage === 'consensus'
          ? 'Validators are arguing. LLM consensus can take one to four minutes.'
          : 'Settling on chain.'

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="topbar">
        <Link className="brand" to="/" onClick={() => setMenuOpen(false)} aria-label="Meme Chaos Arena home">
          <span className="brand__mark" aria-hidden="true">M</span>
          <span className="brand__text">
            MEME CHAOS
            <span>ARENA</span>
          </span>
        </Link>

        <nav id="main-nav" className={`nav ${menuOpen ? 'nav--open' : ''}`} aria-label="Main pages">
          <Link
            to="/forge"
            aria-current={path === '/forge' ? 'page' : undefined}
            onClick={() => setMenuOpen(false)}
          >
            Forge
          </Link>
          <Link
            to="/wall"
            aria-current={path === '/wall' ? 'page' : undefined}
            onClick={() => setMenuOpen(false)}
          >
            The wall
          </Link>
          <Link
            to="/ring"
            aria-current={path === '/ring' ? 'page' : undefined}
            onClick={() => setMenuOpen(false)}
          >
            The ring
          </Link>
          <Link
            to="/ledger"
            aria-current={path === '/ledger' ? 'page' : undefined}
            onClick={() => setMenuOpen(false)}
          >
            Ledger
          </Link>
        </nav>

        <div className="topbar__tools">
          <button
            type="button"
            className="network-pill"
            onClick={handleSwitch}
            title="Switch to GenLayer Studio"
          >
            <i aria-hidden="true" data-impeccable-ignore="pulsing-dot" /> STUDIO / 61999
          </button>
          <button
            type="button"
            className="wallet-btn"
            onClick={account ? () => navigate('/ledger') : handleConnect}
          >
            <Wallet size={15} />
            {account ? shortAddress(account) : 'Connect wallet'}
          </button>
          <button
            type="button"
            className="menu-btn"
            onClick={() => setMenuOpen((value) => !value)}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="main-nav"
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </header>

      {!CONTRACT && (
        <div className="config-warning" role="alert">
          No contract address. Add <code>VITE_CONTRACT_ADDRESS</code> to{' '}
          <code>frontend/.env.local</code> and restart the dev server.
        </div>
      )}

      {loadError && CONTRACT && (
        <div className="sync-banner" role="status">
          <span><AlertTriangle size={14} /> {loadError}</span>
          <button type="button" onClick={() => setRefreshKey((value) => value + 1)}>
            Retry reads
          </button>
        </div>
      )}

      <main id="main">
        <div className="route-view" key={path}>
          {path === '/' && <HomePage info={info} />}
          {path === '/forge' && (
            <ForgePage
              busy={busyLabel === 'Forge'}
              disabled={!CONTRACT}
              onForge={handleForge}
            />
          )}
          {path === '/wall' && (
            <WallPage
              account={account}
              memes={memes}
              filtered={filtered}
              filter={filter}
              loading={loading}
              loadError={loadError}
              freshId={freshId}
              onFilter={setFilter}
              onTip={handleTip}
              onPick={handlePick}
              onRetry={() => setRefreshKey((value) => value + 1)}
            />
          )}
          {path === '/ring' && (
            <RingPage
              memes={memes}
              battles={battles}
              leaderboard={leaderboard}
              account={account}
              balance={balance}
              busy={busy}
              loading={loading}
              refreshKey={refreshKey}
              pick={pick}
              onConnect={handleConnect}
              onApproveArena={handleApproveArena}
              onBattle={handleBattle}
            />
          )}
          {path === '/ledger' && (
            <LedgerPage
              account={account}
              balance={balance}
              arenaAllowance={arenaAllowance}
              info={info}
              busy={busy}
              refreshing={refreshing}
              onConnect={handleConnect}
              onRefresh={() => setRefreshKey((value) => value + 1)}
              onTransfer={handleTransfer}
              onBurn={handleBurn}
              onApprove={handleApprove}
              onTransferFrom={handleTransferFrom}
            />
          )}
        </div>
      </main>

      <footer className="footer">
        <div className="footer__brand">
          <span className="brand__mark" aria-hidden="true">M</span>
          <div>
            <strong>MEME CHAOS ARENA</strong>
            <span>AN INTELLIGENT CONTRACT EXPERIMENT</span>
          </div>
        </div>
        <div className="footer__meta">
          <span>GENLAYER / STUDIONET / 61999</span>
          <span>CONTRACT {shortAddress(CONTRACT)}</span>
          <span>LLM-JUDGED · 5% BURN · NO TIES</span>
        </div>
        <div className="footer__links">
          <a href={`${EXPLORER}/address/${CONTRACT}`} target="_blank" rel="noreferrer">
            Explorer <ArrowUpRight size={14} />
          </a>
          <a href="https://docs.genlayer.com/" target="_blank" rel="noreferrer">
            GenLayer docs <ArrowUpRight size={14} />
          </a>
        </div>
      </footer>

      {busyLabel && (
        <div className="tx-rig" role="status" aria-live="polite">
          <div className="tx-rig__head">
            <Loader2 size={16} className="spin" />
            <strong>{busyLabel}</strong>
            <span>{txStage ?? 'working'}</span>
          </div>
          <p>{stageText}</p>
          <div className="tx-rig__track">
            <i className={txStage === 'consensus' ? 'is-consensus' : ''} />
          </div>
        </div>
      )}

      <Toast toast={toast} onClose={closeToast} />
    </div>
  )
}