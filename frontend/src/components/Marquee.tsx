const PHRASES = [
  'LLM-JUDGED BATTLES',
  'MEMES MINT TOKENS',
  '5% OF EVERY POT BURNED',
  'TIP THE FUNNY',
  'NO TIES. NO MERCY.',
  'STUDIONET · GENLAYER',
]

export default function Marquee() {
  const line = PHRASES.join('  ✦  ')
  return (
    <div className="marquee" aria-hidden="true">
      <div className="marquee__track" data-impeccable-ignore="marquee">
        <span>{line}  ✦  </span>
        <span>{line}  ✦  </span>
      </div>
    </div>
  )
}
