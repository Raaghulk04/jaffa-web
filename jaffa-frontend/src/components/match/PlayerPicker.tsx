import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { PlayerOption } from '../../lib/cricket'

export function PlayerPicker({ kind, options, onPick, onClose }: {
  kind: 'bowler' | 'batter'; options: PlayerOption[]; onPick: (name: string) => void; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [query, setQuery] = useState('')
  useEffect(() => {
    const element = dialog.current!
    const opener = document.activeElement as HTMLElement | null
    element.showModal()
    return () => { element.close(); opener?.focus({ preventScroll: true }) }
  }, [])
  const available = options.filter((option) => !option.reason)
  const shown = options.filter((option) => option.name.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => Number(Boolean(a.reason)) - Number(Boolean(b.reason)))
  return createPortal(<dialog ref={dialog} className="player-picker" aria-labelledby="picker-title" onCancel={onClose}
    onClick={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <div className="picker-content">
      <div className="picker-heading"><div><span className="eyebrow">AVAILABLE AT THIS MOMENT</span><h2 id="picker-title">{kind === 'bowler' ? 'Choose a bowler.' : 'Who comes in next?'}</h2></div><button className="icon-button" onClick={onClose} aria-label="Close player picker">×</button></div>
      <p className="picker-subtitle">{available.length} eligible {kind === 'bowler' ? 'bowlers' : 'batters'} · Unavailable players are listed with a reason.</p>
      <label className="sr-only" htmlFor="player-search">Search players</label>
      <input id="player-search" className="player-search" type="search" placeholder="Find a player…" value={query} onChange={(event) => setQuery(event.target.value)} autoComplete="off" />
      <ul className="player-options">{shown.map((option) => <li key={option.name}><button disabled={Boolean(option.reason)} onClick={() => onPick(option.name)}>
        <span><strong>{option.name}</strong><small>{option.reason || option.detail}</small></span><span aria-hidden="true">{option.reason ? '—' : '↗'}</span>
      </button></li>)}</ul>
      {shown.length === 0 && <p className="picker-subtitle">No players match that name.</p>}
    </div>
  </dialog>, document.body)
}
