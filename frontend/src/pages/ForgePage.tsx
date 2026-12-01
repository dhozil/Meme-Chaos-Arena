import ForgeLab from '../components/ForgeLab'
import PageHead from '../components/PageHead'

interface ForgePageProps {
  busy: boolean
  disabled: boolean
  onForge: (idea: string) => void
}

export default function ForgePage({ busy, disabled, onForge }: ForgePageProps) {
  return (
    <section className="page page--forge">
      <PageHead
        copy="Describe something that should not exist. The contract asks an LLM for a name, ticker, emoji, caption, lore, aura and chaos; a GenLayer validator quorum re-runs it and only accepts a bounded match before anything mints. Forging is a wallet write, so expect one to four minutes of consensus."
      >
        FEED THE MACHINE<br />
        <span className="outline-word">A TERRIBLE IDEA.</span>
      </PageHead>
      <ForgeLab busy={busy} disabled={disabled} onForge={onForge} />
    </section>
  )
}