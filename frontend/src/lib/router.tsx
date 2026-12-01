import { useEffect, useRef, useState, type AnchorHTMLAttributes, type ReactNode } from 'react'

export const ROUTES = ['/', '/forge', '/wall', '/ring', '/ledger'] as const
export type RoutePath = (typeof ROUTES)[number]

export const ROUTE_TITLES: Record<RoutePath, string> = {
  '/': 'Meme Chaos Arena — an LLM game show on GenLayer',
  '/forge': 'Forge a meme · Meme Chaos Arena',
  '/wall': 'The wall · Meme Chaos Arena',
  '/ring': 'The ring · Meme Chaos Arena',
  '/ledger': 'Ledger · Meme Chaos Arena',
}

const ROUTE_EVENT = 'arena:navigate'

function normalize(pathname: string): RoutePath {
  const clean = pathname.replace(/\/+$/, '') || '/'
  return ROUTES.includes(clean as RoutePath) ? (clean as RoutePath) : '/'
}

export function navigate(to: RoutePath) {
  if (window.location.pathname === to) {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
    window.dispatchEvent(new Event(ROUTE_EVENT))
    return
  }
  window.history.pushState({}, '', to)
  window.dispatchEvent(new Event(ROUTE_EVENT))
}

export function usePath(): RoutePath {
  const [path, setPath] = useState<RoutePath>(() => normalize(window.location.pathname))
  const firstRender = useRef(true)

  useEffect(() => {
    const sync = () => setPath(normalize(window.location.pathname))
    window.addEventListener('popstate', sync)
    window.addEventListener(ROUTE_EVENT, sync)
    return () => {
      window.removeEventListener('popstate', sync)
      window.removeEventListener(ROUTE_EVENT, sync)
    }
  }, [])

  useEffect(() => {
    document.title = ROUTE_TITLES[path]
    if (window.location.pathname !== path) {
      window.history.replaceState({}, '', path)
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })

    if (firstRender.current) {
      firstRender.current = false
      return
    }
    const timer = window.setTimeout(() => {
      document.getElementById('page-title')?.focus({ preventScroll: true })
    }, 80)
    return () => window.clearTimeout(timer)
  }, [path])

  return path
}

interface LinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  to: RoutePath
  children: ReactNode
}

export function Link({ to, onClick, children, ...rest }: LinkProps) {
  return (
    <a
      href={to}
      onClick={(event) => {
        onClick?.(event)
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey ||
          rest.target === '_blank'
        ) {
          return
        }
        event.preventDefault()
        navigate(to)
      }}
      {...rest}
    >
      {children}
    </a>
  )
}