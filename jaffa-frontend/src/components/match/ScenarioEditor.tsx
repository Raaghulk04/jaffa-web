import type { RunOutcome } from '../../../api/types'
import { deliveryDescription, oversLabel } from '../../lib/cricket'
import type { DeliveryView, OverView, Selection } from '../../lib/cricket'
import { selectionKey } from '../../lib/scenario'

interface Props {
  selection: Selection | null;
  delivery?: DeliveryView;
  over?: OverView;
  count: string;
  busy: boolean;
  canRun: boolean;
  hasResults: boolean;
  error: string;
  wicketAvailable: boolean;
  onCount: (value: string) => void;
  onOutcome: (value: RunOutcome | 'W') => void;
  onPicker: () => void;
  onClear: () => void;
  onRun: () => void;
  onResults: () => void;
  planItems?: { key: string; label: string }[];
  canSave?: boolean;
  compare?: boolean;
  planError?: string;
  onCompare?: (value: boolean) => void;
  onSave?: () => void;
  onEditChange?: (key: string) => void;
  onRemoveChange?: (key: string) => void;
}

export function ScenarioEditor(props: Props) {
  const { selection, delivery, over, count, busy, canRun, hasResults, error, wicketAvailable,
    onCount, onOutcome, onPicker, onClear, onRun, onResults,
    planItems = [], canSave = false, compare = false, planError = '', onCompare, onSave, onEditChange, onRemoveChange } = props
  const before = delivery?.before ?? over?.before
  const illegal = delivery && !delivery.legal
  return <aside className="scenario-editor" id="scenario-editor" aria-labelledby="editor-title" aria-busy={busy}>
    <div className="editor-topline"><span className="eyebrow">YOUR PLAN. YOUR CALL.</span>{selection && <button className="text-button" disabled={busy} onClick={onClear}>Cancel edit</button>}</div>
    <h2 id="editor-title">Your what-if.</h2>
    {planItems.length > 0 && <ol className="scenario-change-list" aria-label="Planned changes">{planItems.map((item) => <li key={item.key}><span>{item.label}</span><div><button disabled={busy} onClick={() => onEditChange?.(item.key)} aria-label={`Edit ${item.label}`}>Edit</button><button disabled={busy} onClick={() => onRemoveChange?.(item.key)} aria-label={`Remove ${item.label}`}>Remove</button></div></li>)}</ol>}
    {!selection ? <div className="editor-placeholder"><span className="editor-placeholder-icon" aria-hidden="true">↖</span><h3>{planItems.length ? 'Add another turning point.' : 'Pick a turning point.'}</h3><p>Select a delivery circle to change its outcome, or click a bowler’s name to change who bowls that over.</p><span className="editor-small-note">Combine delivery edits and bowling decisions in one scenario.</span></div> : <>
      <div className="selected-moment"><span className="eyebrow">{delivery ? `DELIVERY ${delivery.label}` : `START OF OVER ${(over?.index ?? 0) + 1}`}</span>
        {delivery ? <><strong>{delivery.raw.bowler} <span>to</span> {delivery.raw.batter}</strong><p>Non-striker: {delivery.raw.non_striker}</p></> : <strong>Change the bowler</strong>}
        {before && <div className="checkpoint-line">Historical score <strong>{before.score}/{before.wickets}</strong><span>({oversLabel(before.legalBalls)} overs)</span></div>}
      </div>
      <div className="original-outcome"><span className="field-label">Historical outcome</span><p>{delivery ? deliveryDescription(delivery.raw) : `${over?.deliveries[0]?.raw.bowler ?? 'Unknown'} bowls over ${(over?.index ?? 0) + 1}`}</p></div>
      {illegal ? <p className="editor-notice">This is a wide or no-ball. You can inspect it here; the current simulator edits legal deliveries only.</p> : selection.kind === 'delivery' ? <fieldset className="outcome-fieldset" disabled={busy}>
        <legend className="field-label">Change the outcome to</legend>
        <div className="outcome-options">{([0, 1, 2, 3, 4, 6, 'W'] as const).map((value) => <button key={value} type="button" disabled={value === 'W' && !wicketAvailable}
          title={value === 'W' && !wicketAvailable ? 'No eligible incoming batter is available at this point' : undefined}
          className={selection.outcome === value ? 'active-outcome' : ''} aria-pressed={selection.outcome === value}
          aria-label={value === 'W' ? 'Wicket' : value === 0 ? 'Dot ball' : `${value} runs`} onClick={() => onOutcome(value)}>{value === 0 ? '•' : value}</button>)}</div>
        {selection.outcome === 'W' ? <><button type="button" className="player-select-button" onClick={onPicker}><span><small>Incoming batter</small><strong>{selection.player || 'Choose a batter'}</strong></span><span aria-hidden="true">⌄</span></button><p className="editor-help">Dismiss the facing batter as bowled for zero runs. If the chosen incoming batter is unavailable in a simulated path, the edit is skipped and reported.</p></>
          : selection.outcome !== null && <p className="editor-help">Set this legal delivery to {selection.outcome} runs. Earlier changes can alter who faces it and the score at this point.</p>}
      </fieldset> : <div className="bowler-control"><span className="field-label">Bowl this over with</span><button className="player-select-button" disabled={busy} onClick={onPicker}><span><small>Replacement bowler</small><strong>{selection.player || 'Choose a bowler'}</strong></span><span aria-hidden="true">⌄</span></button><p className="editor-help">This bowler is used for the selected over. Later bowling decisions are simulated.</p></div>}
      <button className="button button-outline save-scenario-change" disabled={busy || !canSave} onClick={onSave}>{planItems.some((item) => item.key === selectionKey(selection)) ? 'Update change' : 'Add change to scenario'} <span aria-hidden="true">+</span></button>
    </>}
      <div className="simulation-count"><label htmlFor="simulation-count" className="field-label">Number of simulations</label><input id="simulation-count" type="number" min="1" max="100" step="1" inputMode="numeric" value={count} disabled={busy} onChange={(event) => onCount(event.target.value)} aria-describedby="simulation-count-hint" /><small id="simulation-count-hint">1–100 runs of this scenario. More runs take longer.</small></div>
      <label className="baseline-option"><input type="checkbox" checked={compare} disabled={busy} onChange={(event) => onCompare?.(event.target.checked)} /><span>Compare with unchanged scenario<small>Runs a second batch of simulations, so it takes longer.</small></span></label>
      <button className="button run-simulation" disabled={busy || !canRun} onClick={onRun}>{busy ? 'Running simulations…' : 'Run simulation'}<span aria-hidden="true">{busy ? '◌' : '↗'}</span></button>
      {busy && <p className="editor-help" role="status">Simulating the remaining play. Results will appear below.</p>}
      {error && <p className="simulation-error" role="alert">{error}</p>}
      {planError && <p className="simulation-error" role="alert">{planError}</p>}
    {hasResults && <button className="view-results" onClick={onResults}>View submitted results <span aria-hidden="true">↓</span></button>}
    <a className="return-to-overs" href="#overs-title">Choose another moment <span aria-hidden="true">↑</span></a>
    <p className="historical-reminder">The grid is the historical match. Changes run in time order in the simulated innings. Later edits affect whoever is facing, and apply only if that moment is reached. Each innings keeps its own draft.</p>
  </aside>
}
