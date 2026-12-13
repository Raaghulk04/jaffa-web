import { useMemo, useRef } from 'react'
import type { CSSProperties } from 'react'
import { filterMatches } from '../lib/matches'
import type { SearchableMatch, Team } from '../lib/matches'

interface Props {
  matches: SearchableMatch[];
  status: 'idle' | 'loading' | 'ready' | 'error';
  query: string;
  season: string;
  team: string;
  visible: number;
  onSearch: (field: 'query' | 'season' | 'team', value: string) => void;
  onClear: () => void;
  onLoadMore: () => void;
  onRetry: () => void;
}

export function TeamBadge({ team }: { team: Team }) {
  return <span className="team-badge" style={{ '--team-color': team.color, '--team-background': team.background } as CSSProperties}>{team.code}</span>
}

export function MatchesPage({ matches, status, query, season, team, visible, onSearch, onClear, onLoadMore, onRetry }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const seasons = useMemo(() => [...new Set(matches.map(({ match }) => String(match.season)))].sort((a, b) => b.localeCompare(a, undefined, { numeric: true })), [matches])
  const teams = useMemo(() => [...new Map(matches.flatMap(({ team1, team2 }) => [[team1.code, team1], [team2.code, team2]] as const)).values()].sort((a, b) => a.name.localeCompare(b.name)), [matches])
  const results = useMemo(() => filterMatches(matches, query, season, team), [matches, query, season, team])
  const filtered = Boolean(query || season || team)
  const ready = status === 'ready'

  return <>
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-copy">
        <span className="eyebrow"><span className="tiny-ball" /> THE CRICKET WHAT-IF LAB</span>
        <h1 id="hero-title">Same match.<br /><em>A different ending.</em></h1>
        <p>A dot ball becomes a six. A different bowler takes the over.<br className="desktop-break" /> Pick an IPL match. Explore what could have been.</p>
      </div>
      <div className="pitch-art" aria-hidden="true">
        <span className="pitch-art-label">A GAME OF POSSIBILITIES</span>
        <svg viewBox="0 0 240 185" fill="none">
          <ellipse cx="120" cy="93" rx="88" ry="72" stroke="currentColor" strokeWidth="1" />
          <ellipse cx="120" cy="93" rx="65" ry="51" stroke="currentColor" strokeDasharray="3 5" />
          <rect x="103" y="52" width="34" height="82" rx="1" fill="currentColor" fillOpacity=".07" stroke="currentColor" />
          <path d="M98 63h44M98 123h44M115 52v7m5-7v7m5-7v7M115 127v7m5-7v7m5-7v7" stroke="currentColor" />
          <path d="M120 115C103 88 139 94 144 73S176 45 204 27" stroke="#ad5746" strokeWidth="1.5" strokeDasharray="3 5" />
          <circle cx="144" cy="73" r="4" fill="#ad5746" />
          <circle cx="204" cy="27" r="7" fill="#ad5746" /><path d="m202 22 3 10" stroke="#fffaf1" />
          <circle cx="120" cy="115" r="3" fill="currentColor" />
        </svg>
        <span className="pitch-art-caption">One moment. Countless possibilities.</span>
      </div>
    </section>

    <div className="journey" aria-label="How Jaffa works">
      <span><b>01</b> Find a match</span><span className="journey-line" aria-hidden="true" />
      <span><b>02</b> Change a moment</span><span className="journey-line" aria-hidden="true" />
      <span><b>03</b> Explore the outcome</span>
    </div>

    <section className="browser" aria-labelledby="browser-title">
      <div className="section-heading"><div><span className="eyebrow">THE MATCH ARCHIVE</span><h2 id="browser-title">Find your starting point.</h2></div>
        <span className="archive-note">IPL <span aria-hidden="true">/</span> {seasons.length ? `${seasons.at(-1)}—${seasons[0]}` : 'Historical matches'}</span>
      </div>
      <div className="search-box">
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="1.5" /><path d="m16 16 4.5 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
        <label className="sr-only" htmlFor="match-search">Search matches by teams, venue, date, or season</label>
        <input ref={input} id="match-search" type="search" placeholder="Search teams, venues, or a season…" value={query}
          onChange={(event) => onSearch('query', event.target.value)} autoComplete="off" spellCheck={false} />
        {query && <button className="icon-button" onClick={() => { onSearch('query', ''); input.current?.focus() }} aria-label="Clear search">×</button>}
        <span className="search-hint">Try “CSK MI 2023”</span>
      </div>
      <div className="filter-bar">
        <div className="filters">
          <label className="select-wrap"><span className="sr-only">Season</span><select value={season} onChange={(event) => onSearch('season', event.target.value)} disabled={!ready}><option value="">All seasons</option>{seasons.map((value) => <option key={value} value={value}>{value}</option>)}</select></label>
          <label className="select-wrap"><span className="sr-only">Team</span><select value={team} onChange={(event) => onSearch('team', event.target.value)} disabled={!ready}><option value="">All teams</option>{teams.map((entry) => <option key={entry.code} value={entry.code}>{entry.name}</option>)}</select></label>
          {filtered && <button className="text-button clear-filters" onClick={onClear}>Reset filters</button>}
        </div>
        <span className="sort-label">Newest first <span aria-hidden="true">↓</span></span>
      </div>

      <div className="results-summary" role="status" aria-live="polite" aria-atomic="true">
        {ready ? <span><strong>{results.length.toLocaleString()}</strong> {filtered ? 'matching' : 'available'} {results.length === 1 ? 'match' : 'matches'}</span> : <span>{status === 'error' ? 'Archive unavailable' : 'Opening the archive…'}</span>}
        {ready && <span className="results-hint">Choose a match to explore <span aria-hidden="true">↘</span></span>}
      </div>

      {status === 'error' ? <div className="empty-state" role="alert"><span className="state-symbol" aria-hidden="true">!</span><h3>The archive is taking a break.</h3><p>We couldn’t load the matches. Check that the Jaffa backend is running, then try again.</p><button className="button" onClick={onRetry}>Try again <span aria-hidden="true">↻</span></button></div>
        : !ready ? <div aria-label="Loading matches" aria-busy="true">{Array.from({ length: 5 }, (_, i) => <div className="skeleton-row" key={i}><span /><div><span /><span /></div><span /></div>)}</div>
        : results.length === 0 ? <div className="empty-state"><span className="state-symbol" aria-hidden="true">⌕</span><h3>No matches this time.</h3><p>Try a different team, venue, or season. Team abbreviations work too.</p><button className="button" onClick={onClear}>Clear search <span aria-hidden="true">↗</span></button></div>
        : <>
          <ul className="match-list" aria-label="Matches">{results.slice(0, visible).map(({ match, team1, team2, dateLabel }) => <li key={match.match_id}>
            <a className="match-row" href={`/matches/${encodeURIComponent(match.match_id)}`} aria-label={`Explore ${match.team1} versus ${match.team2}, ${dateLabel}`}>
              <div className="match-teams"><span><TeamBadge team={team1} /><span>{match.team1}</span></span><span><TeamBadge team={team2} /><span>{match.team2}</span></span></div>
              <div className="match-meta"><span className="match-date">{dateLabel} <span className="season-tag">IPL {match.season}</span></span><span className="match-venue">{match.venue}</span></div>
              <span className="match-arrow" aria-hidden="true">↗</span>
            </a>
          </li>)}</ul>
          <div className="list-bottom"><span>Showing {Math.min(visible, results.length)} of {results.length.toLocaleString()} matches</span>{visible < results.length && <button className="button button-outline" onClick={onLoadMore}>Load more matches <span aria-hidden="true">↓</span></button>}<span className="list-bottom-note">Every match, a new possibility.</span></div>
        </>}
    </section>
    <aside className="about-strip"><span className="tiny-ball" aria-hidden="true" /><p>Cricket is a game of fine margins. <em>Let’s explore them.</em></p><a href="/about">Meet Jaffa <span aria-hidden="true">↗</span></a></aside>
  </>
}
