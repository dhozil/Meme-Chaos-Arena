import { lazy, Suspense } from 'react'
import { ArrowRight, ArrowUpRight, Radio, Sparkles, Swords } from 'lucide-react'
import { formatCount } from '../lib/arena'
import { Link } from '../lib/router'
import type { TokenInfo } from '../types'
import Marquee from '../components/Marquee'

const OrbMascot = lazy(() => import('../components/OrbMascot'))

interface HomePageProps {
  info: TokenInfo | null
}

export default function HomePage({ info }: HomePageProps) {
  return (
    <>
      <section className="hero">
        <div className="hero__copy">
          <h1 id="page-title" tabIndex={-1}>
            FORGE A<br />
            <span className="hero__word">MEME.</span><br />
            THROW IT<br />
            INTO <span className="hero__word hero__word--coral">CHAOS.</span>
          </h1>
          <p className="hero__lede">
            A public-access game show where LLMs mint your worst idea into a tradeable meme,
            then make two of them fight for the pot. GenLayer's validator quorum decides who gets roasted.
          </p>
          <div className="hero__actions">
            <Link className="btn btn--lime" to="/forge">
              <Sparkles size={17} /> Forge your meme
            </Link>
            <Link className="btn btn--ghost" to="/ring">
              <Swords size={17} /> Watch the ring <ArrowRight size={15} />
            </Link>
          </div>
          <div className="hero__stats">
            <div>
              <span>MEMES FORGED</span>
              <strong>{formatCount(info?.meme_count)}</strong>
            </div>
            <div>
              <span>BATTLES JUDGED</span>
              <strong>{formatCount(info?.battle_count)}</strong>
            </div>
            <div>
              <span>CHAOS SUPPLY</span>
              <strong>{formatCount(info?.total_supply)}</strong>
            </div>
            <div>
              <span>BURNED FOREVER</span>
              <strong>{formatCount(info?.burned_total)}</strong>
            </div>
          </div>
          <p className="hero__footnote">
            NO SIGN-UP · LLM CONSENSUS · 5% OF EVERY POT BURNED
          </p>
        </div>

        <div className="hero__stage">
          <div className="stage">
            <div className="stage__topline">
              <span><i className="live-dot" aria-hidden="true" data-impeccable-ignore="pulsing-dot" /> ON AIR</span>
              <span>ORB-9000 / HOST</span>
            </div>
            <Suspense
              fallback={
                <div className="orb-stage">
                  <div className="orb-loading">
                    <span>WARMING UP ORB-9000</span>
                  </div>
                </div>
              }
            >
              <OrbMascot />
            </Suspense>
            <div className="stage__badge">SEASON 01</div>
            <div className="stage__hud">
              <span><Radio size={12} /> LIVE FEED</span>
              <span>MEMES {formatCount(info?.meme_count)}</span>
              <span>BATTLES {formatCount(info?.battle_count)}</span>
            </div>
          </div>
          <div className="stage__quote">
            <p>“I HAVE READ YOUR PROMPTS. THEY ARE... BRAVE.”</p>
            <span>— ORB-9000, YOUR HOST</span>
          </div>
          <Link className="stage__scroll" to="/forge">
            Open the forge <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      <Marquee />

      <section className="home-programme" aria-labelledby="programme-title">
        <div className="programme">
          <div className="programme__head">
            <h2 id="programme-title">
              FOUR ROOMS.<br />
              <span className="programme__accent">NO WAITING ROOM.</span>
            </h2>
            <p>
              Pick a door. The machine mints, the wall votes, the ring roasts, and the ledger
              keeps the receipts. Every room is the same intelligent contract wearing a different hat.
            </p>
          </div>

          <ol className="programme__list">
            <li>
              <Link className="programme__link" to="/forge">
                <span className="programme__tag">MAKE</span>
                <span className="programme__body">
                  <span className="programme__title">Forge a meme</span>
                  <span className="programme__desc">
                    Give the LLM a bad idea. Get back a ticket with a name, lore, aura, chaos
                    and a real on-chain balance.
                  </span>
                </span>
                <span className="programme__go">Enter <ArrowUpRight size={14} /></span>
              </Link>
            </li>
            <li>
              <Link className="programme__link" to="/wall">
                <span className="programme__tag">WATCH</span>
                <span className="programme__body">
                  <span className="programme__title">The wall</span>
                  <span className="programme__desc">
                    Every minted meme is pinned up with its creator, supply and fight record.
                    Tip the funny ones. Challenge the loud ones.
                  </span>
                </span>
                <span className="programme__go">Enter <ArrowUpRight size={14} /></span>
              </Link>
            </li>
            <li>
              <Link className="programme__link" to="/ring">
                <span className="programme__tag">FIGHT</span>
                <span className="programme__body">
                  <span className="programme__title">The ring</span>
                  <span className="programme__desc">
                    Two memes stake CHAOS. An LLM judge writes the roast; validators settle
                    the winner and burn 5% of the pot.
                  </span>
                </span>
                <span className="programme__go">Enter <ArrowUpRight size={14} /></span>
              </Link>
            </li>
            <li>
              <Link className="programme__link" to="/ledger">
                <span className="programme__tag">COUNT</span>
                <span className="programme__body">
                  <span className="programme__title">The ledger</span>
                  <span className="programme__desc">
                    Balances, allowances, transfers and burns. The boring machinery that
                    makes the bit real.
                  </span>
                </span>
                <span className="programme__go">Enter <ArrowUpRight size={14} /></span>
              </Link>
            </li>
          </ol>

          <div className="programme__foot">
            <span className="programme__live">
              <i aria-hidden="true" data-impeccable-ignore="pulsing-dot" /> LIVE FROM STUDIONET
            </span>
            <span>
              {formatCount(info?.meme_count)} ON THE WALL · {formatCount(info?.battle_count)} VERDICTS
            </span>
          </div>
        </div>
      </section>
    </>
  )
}