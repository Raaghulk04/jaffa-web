import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import type { MouseEvent } from 'react'
import { getMatchIndex } from '../api/matches'
import type { Match } from '../api/matches'
import { AboutPage } from './components/AboutPage'
import { MatchesPage } from './components/MatchesPage'
import { prepareMatches } from './lib/matches'

const MatchPage = lazy(() => import('./components/MatchPage'))

export default function App() {
  const [path, setPath] = useState(window.location.pathname)
  const [matches, setMatches] = useState<Match[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [attempt, setAttempt] = useState(0)
  const [query, setQuery] = useState('')
  const [season, setSeason] = useState('')
  const [team, setTeam] = useState('')
  const [visible, setVisible] = useState(20)
  const isAbout = path === '/about'
  const isHome = path === '/'
  const matchId = /^\/matches\/([^/]+)\/?$/.exec(path)?.[1]
  const indexed = useMemo(() => prepareMatches(matches), [matches])

  useEffect(() => {
    const onPopState = () => setPath(window.location.pathname)
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  useEffect(() => {
    if (!isHome) return
    let active = true
    getMatchIndex().then((data) => {
      if (active) { setMatches(data); setStatus('ready') }
    }).catch(() => {
      if (active) setStatus('error')
    })
    return () => { active = false }
  }, [isHome, attempt])

  useEffect(() => {
    document.title = isAbout ? 'About · Jaffa' : matchId ? 'Match · Jaffa' : 'Jaffa — A different ending'
  }, [isAbout, matchId])

  function navigate(event: MouseEvent<HTMLDivElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    const anchor = (event.target as Element).closest<HTMLAnchorElement>('a[href]')
    if (!anchor || anchor.target || anchor.hasAttribute('download')) return
    const url = new URL(anchor.href)
    if (url.origin !== window.location.origin || url.hash) return
    event.preventDefault()
    if (url.pathname !== path) {
      window.history.pushState({}, '', url.pathname)
      setPath(url.pathname)
      window.scrollTo({ top: 0, behavior: 'instant' })
      requestAnimationFrame(() => document.querySelector<HTMLElement>('main')?.focus())
    }
  }

  function updateSearch(field: 'query' | 'season' | 'team', value: string) {
    if (field === 'query') setQuery(value)
    if (field === 'season') setSeason(value)
    if (field === 'team') setTeam(value)
    setVisible(20)
  }

  function clearSearch() {
    setQuery(''); setSeason(''); setTeam(''); setVisible(20)
  }

  const retry = () => {
    setStatus('loading')
    setAttempt((value) => value + 1)
  }

  return (
    <div className="app" onClick={navigate}>
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="site-header shell">
        <a href="/" className="wordmark" aria-label="Jaffa home">
          <span className="ball-mark" aria-hidden="true" />jaffa<span className="wordmark-dot">.</span>
        </a>
        <nav aria-label="Main navigation">
          <a href="/" aria-current={!isAbout ? 'page' : undefined}>Matches</a>
          <a href="/about" aria-current={isAbout ? 'page' : undefined}>About</a>
        </nav>
        <span className="header-note">A little change. A whole new game.</span>
      </header>
      <main id="main" className="shell" tabIndex={-1}>
        {isAbout ? <AboutPage /> : matchId ? (
          <Suspense fallback={<div className="empty-state" role="status"><p>Opening the match workspace…</p></div>}><MatchPage key={matchId} matchId={matchId} /></Suspense>
        ) : path === '/' ? (
          <MatchesPage matches={indexed} status={status} query={query} season={season} team={team}
            visible={visible} onSearch={updateSearch} onClear={clearSearch}
            onLoadMore={() => setVisible((value) => value + 20)} onRetry={retry} />
        ) : (
          <section className="empty-state"><span className="eyebrow">404 · OUTSIDE THE BOUNDARY</span>
            <h1>Nothing on this pitch.</h1><p>Let’s get you back to the matches.</p><a className="button" href="/">Browse matches ↗</a>
          </section>
        )}
      </main>
      <footer className="site-footer shell">
        <span>Made for the <em>what if.</em></span>
        <div><span>Historical data from <a href="https://cricsheet.org/" target="_blank" rel="noreferrer">Cricsheet ↗</a></span><a href="/about">The story behind Jaffa</a></div>
      </footer>
    </div>
  )
}
