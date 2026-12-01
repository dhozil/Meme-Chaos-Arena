import type { ReactNode } from 'react'

interface PageHeadProps {
  children: ReactNode
  copy: ReactNode
  aside?: ReactNode
}

export default function PageHead({ children, copy, aside }: PageHeadProps) {
  return (
    <header className="page-head">
      <div className="page-head__copy">
        <h1 id="page-title" tabIndex={-1}>{children}</h1>
        <p>{copy}</p>
      </div>
      {aside ? <div className="page-head__aside">{aside}</div> : null}
    </header>
  )
}