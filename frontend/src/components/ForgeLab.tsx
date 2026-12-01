import { Loader2, Sparkles, Wand2 } from 'lucide-react'
import { useState } from 'react'

const IDEAS = [
  'a raccoon running a tiny hedge fund',
  'a pigeon lawyer who bills in breadcrumbs',
  'a cursed vending machine that only sells vibes',
  'a medieval knight doing customer support',
  'a sentient group chat that became a landlord',
]

interface ForgeLabProps {
  busy: boolean
  disabled: boolean
  onForge: (idea: string) => void
}

export default function ForgeLab({ busy, disabled, onForge }: ForgeLabProps) {
  const [idea, setIdea] = useState('')
  const [error, setError] = useState('')

  function submit(event: React.FormEvent) {
    event.preventDefault()
    const clean = idea.trim()
    if (clean.length < 4) {
      setError('Give the model at least four characters to work with.')
      return
    }
    setError('')
    onForge(clean)
  }

  return (
    <div className="forge__grid">
      <form className="console" onSubmit={submit}>
        <div className="console__bar">
          <span className="console__lights">
            <i className="console__light console__light--lime" />
            <i className="console__light console__light--coral" />
            <i className="console__light console__light--cyan" />
          </span>
          <span>PROMPT CONSOLE</span>
          <span className="console__version">LLM / VALIDATOR QUORUM</span>
        </div>

        <label className="console__label" htmlFor="meme-idea">
          What should crawl out of the machine?
        </label>
        <textarea
          id="meme-idea"
          className="console__input"
          value={idea}
          onChange={(event) => setIdea(event.target.value)}
          maxLength={320}
          rows={5}
          placeholder="a raccoon running a tiny hedge fund..."
          disabled={busy}
        />

        <div className="console__chips" aria-label="Prompt ideas">
          {IDEAS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              className="chip"
              onClick={() => setIdea(prompt)}
              disabled={busy}
            >
              {prompt}
            </button>
          ))}
        </div>

        <div className="console__submit">
          <div>
            <span className={`console__count ${idea.length > 280 ? 'console__count--hot' : ''}`}>
              {idea.length} / 320
            </span>
            <span className="console__hint">Aura, chaos, name and lore are generated on-chain.</span>
          </div>
          <button className="btn btn--lime" type="submit" disabled={busy || disabled}>
            {busy ? <Loader2 size={17} className="spin" /> : <Sparkles size={17} />}
            {busy ? 'Forging…' : 'Forge this meme'}
          </button>
        </div>
        {error && <p className="console__error">{error}</p>}
      </form>

      <aside className="specimen" aria-label="What the forge produces">
        <div className="specimen__top">
          <span>SPECIMEN TICKET</span>
          <span>NOT YET MINTED</span>
        </div>
        <div className="specimen__body">
          <div className="specimen__starburst">
            <Wand2 size={30} />
          </div>
          <p className="specimen__question">?</p>
          <p className="specimen__copy">
            Your prompt becomes a name, ticker, emoji, caption, lore, aura and chaos score.
            A GenLayer validator quorum re-runs it before anything mints.
          </p>
          <div className="specimen__stats">
            <span>AURA ??</span>
            <span>CHAOS ??</span>
            <span>POWER ??</span>
          </div>
        </div>
        <div className="specimen__bottom">
          <span>MINTED BY CONSENSUS</span>
          <span>GENLAYER / STUDIONET</span>
        </div>
      </aside>
    </div>
  )
}
