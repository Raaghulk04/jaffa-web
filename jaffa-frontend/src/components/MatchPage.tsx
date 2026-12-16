import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getMatchDetails } from '../../api/matches'
import { runSimulation } from '../../api/simulations'
import type { MatchDetails, RunOutcome } from '../../api/types'
import { buildInnings, matchResult, oversLabel, regularInnings, scenarioLabel } from '../lib/cricket'
import type { Selection } from '../lib/cricket'
import { makePlanRequest, planProblems, scenarioPlayerOptions, selectionKey, upsertSelection } from '../lib/scenario'
import { formatDate, getTeam, teamStyle } from '../lib/matches'
import { TeamBadge } from './MatchesPage'
import { OverGrid } from './match/OverGrid'
import { PlayerPicker } from './match/PlayerPicker'
import { ScenarioEditor } from './match/ScenarioEditor'
import { Scorecard } from './match/Scorecard'
import { SimulationResults } from './match/SimulationResults'
import type { CompletedRun } from './match/SimulationResults'
import './MatchPage.css'

export default function MatchPage({ matchId }: { matchId: string }) {
  const [match, setMatch] = useState<MatchDetails | null>(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    getMatchDetails(matchId).then((data) => { if (active) setMatch(data) })
      .catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : 'Could not load this match.') })
    return () => { active = false }
  }, [matchId, attempt])
  if (match) return <MatchWorkspace match={match} />
  return <section className="match-page"><a className="back-link" href="/">← Back to matches</a><div className="empty-state" role={error ? 'alert' : 'status'}>
    <span className="eyebrow">THE MATCH WORKSPACE</span><h1>{error ? 'Couldn’t open this match.' : 'Opening the innings…'}</h1>
    <p>{error || 'Loading the historical deliveries and scorecard.'}</p>
    {error && <><p>Check that the backend is running. Some incomplete matches cannot be simulated.</p><button className="button" onClick={() => { setError(''); setAttempt((value) => value + 1) }}>Try again ↻</button></>}
  </div></section>
}

function MatchWorkspace({ match }: { match: MatchDetails }) {
  const innings = useMemo(() => regularInnings(match).map(buildInnings), [match])
  const [inningsIndex, setInningsIndex] = useState(0)
  const [selection, setSelection] = useState<Selection | null>(null)
  const [plans, setPlans] = useState<Record<number, Selection[]>>({})
  const [compare, setCompare] = useState(false)
  const [picker, setPicker] = useState<'bowler' | 'batter' | null>(null)
  const [count, setCount] = useState('20')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [completed, setCompleted] = useState<CompletedRun | null>(null)
  const resultsRef = useRef<HTMLElement>(null)
  const mounted = useRef(true)
  const inFlight = useRef(false)
  const view = innings[inningsIndex]!
  const plan = useMemo(() => plans[inningsIndex] ?? [], [plans, inningsIndex])
  const delivery = selection?.kind === 'delivery' ? view.deliveries[selection.index - 1] : undefined
  const over = selection?.kind === 'bowler' ? view.overs.find((entry) => entry.index === selection.overIndex) : undefined
  const options = useMemo(() => selection ? scenarioPlayerOptions(match, inningsIndex, selection, plan, view) : [], [match, inningsIndex, selection, plan, view])
  const combinedPlan = useMemo(() => selection && (selection.kind === 'bowler' || view.deliveries[selection.index - 1]?.legal) ? upsertSelection(plan, selection, view) : plan, [plan, selection, view])
  const problems = planProblems(combinedPlan, view)
  const draft = makePlanRequest(String(match.match_id), inningsIndex, combinedPlan, Number(count), compare)
  const playerValid = !selection || (selection.kind === 'delivery' && selection.outcome !== 'W') || options.some((option) => option.name === selection.player && !option.reason)
  const request = playerValid && !problems.length ? draft : null
  const canSave = Boolean(selection && playerValid && (selection.kind === 'bowler' ? selection.player : delivery?.legal && selection.outcome !== null && (selection.outcome !== 'W' || selection.player)))
  const plannedDeliveries = useMemo(() => plan.filter((entry) => entry.kind === 'delivery').map((entry) => entry.index), [plan])
  const plannedOvers = useMemo(() => plan.filter((entry) => entry.kind === 'bowler').map((entry) => entry.overIndex), [plan])
  const stale = Boolean(completed && JSON.stringify(completed.request) !== JSON.stringify(request))

  useEffect(() => {
    mounted.current = true
    document.title = `${innings[0]?.team} vs ${innings[1]?.team} · Jaffa`
    return () => { mounted.current = false }
  }, [innings])

  const focusEditor = useCallback(() => {
    if (window.matchMedia('(max-width: 850px)').matches) {
      requestAnimationFrame(() => document.getElementById('scenario-editor')?.scrollIntoView({ block: 'start' }))
    }
  }, [])
  const chooseDelivery = useCallback((index: number) => {
    setSelection(plan.find((entry) => entry.kind === 'delivery' && entry.index === index) ?? { kind: 'delivery', index, outcome: null, player: '' }); setError(''); setPicker(null); focusEditor()
  }, [focusEditor, plan])
  const chooseOver = useCallback((overIndex: number) => {
    setSelection(plan.find((entry) => entry.kind === 'bowler' && entry.overIndex === overIndex) ?? { kind: 'bowler', overIndex, player: '' }); setError(''); setPicker('bowler')
  }, [plan])

  function showResults() {
    requestAnimationFrame(() => {
      resultsRef.current?.focus({ preventScroll: true })
      resultsRef.current?.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
    })
  }

  function chooseOutcome(outcome: RunOutcome | 'W') {
    if (selection?.kind !== 'delivery') return
    setSelection({ ...selection, outcome }); setError('')
    if (outcome === 'W') setPicker('batter')
  }

  async function submit() {
    if (!request || inFlight.current) return
    const submittedRequest = request
    const label = combinedPlan.map((entry) => scenarioLabel(entry, view)).join(' · ')
    const battingTeam = view.team
    const historicalTotal = view.score
    setPlans((previous) => ({ ...previous, [inningsIndex]: combinedPlan }))
    inFlight.current = true; setBusy(true); setError('')
    try {
      const result = await runSimulation(submittedRequest)
      if (mounted.current) {
        setCompleted({ result, request: submittedRequest, label, battingTeam, historicalTotal })
        setSelection(null)
        showResults()
      }
    } catch (reason) {
      if (mounted.current) setError(reason instanceof Error ? reason.message : 'Could not complete this simulation. Please try again.')
    } finally {
      inFlight.current = false
      if (mounted.current) setBusy(false)
    }
  }

  return <section className="match-page match-workspace-page">
    <div className="workspace-topline"><a className="back-link" href="/">← Back to matches</a><a className="back-link" href="#scorecard">Full scorecard ↓</a></div>
    <header className="workspace-header"><span className="eyebrow">IPL {match.info.season ?? match.info.date.slice(0, 4)} <span aria-hidden="true">/</span> {formatDate(match.info.date)}</span>
      <h1>{innings[0]!.team} <em>vs</em> {innings[1]!.team}</h1><p>{match.info.venue}</p>
      <div className="historical-scores">{innings.map((entry) => <div key={entry.team}><TeamBadge team={getTeam(entry.team)} /><span>{entry.team}</span><strong>{entry.score}/{entry.wickets}</strong><small>({oversLabel(entry.legalBalls)})</small></div>)}</div>
      <p className="historical-result"><span className="tiny-ball" aria-hidden="true" />{matchResult(match)}<span className="historical-label">HISTORICAL RESULT</span></p>
    </header>
    <div className="innings-toolbar"><div className="innings-tabs" role="group" aria-label="Select innings">{innings.map((entry, index) => <button key={entry.team} style={teamStyle(getTeam(entry.team))} aria-pressed={inningsIndex === index} disabled={busy} onClick={() => { setInningsIndex(index); setSelection(null); setPicker(null); setError('') }}><span>{index + 1}{index === 0 ? 'st' : 'nd'} innings</span>{getTeam(entry.team).code}</button>)}</div><p>Pick a delivery. Rewrite a moment.</p></div>
    <div className="match-workspace">
      <section className="historical-grid-section" aria-labelledby="overs-title"><div className="grid-section-heading"><h2 id="overs-title">Historical innings</h2><span>{view.score}/{view.wickets} · {oversLabel(view.legalBalls)} overs</span></div>
        <p className="grid-instructions">Circles show outcomes; initials show the facing batter. Click a bowler to change the over.</p>
        <OverGrid innings={view} selectedDelivery={selection?.kind === 'delivery' ? selection.index : undefined} selectedOver={selection?.kind === 'bowler' ? selection.overIndex : undefined} plannedDeliveries={plannedDeliveries} plannedOvers={plannedOvers} busy={busy} onDelivery={chooseDelivery} onOver={chooseOver} />
        <div className="delivery-legend"><span><i className="legend-dot boundary-ball" />Boundary</span><span><i className="legend-dot wicket-ball" />Wicket</span><span>Wd · Wide</span><span>Nb · No-ball</span><span>b / lb · Byes</span><span>RH · Retired hurt</span></div>
      </section>
      <ScenarioEditor selection={selection} delivery={delivery} over={over} count={count} busy={busy} canRun={Boolean(request)} hasResults={Boolean(completed)} error={error}
        planItems={plan.map((entry) => ({ key: selectionKey(entry), label: scenarioLabel(entry, view) }))} canSave={canSave} compare={compare} onCompare={setCompare} planError={problems.join(' ')}
        onSave={() => { if (selection && canSave) { setPlans((previous) => ({ ...previous, [inningsIndex]: upsertSelection(plan, selection, view) })); setSelection(null); setError('') } }}
        onEditChange={(key) => { setSelection(plan.find((entry) => selectionKey(entry) === key) ?? null); setError(''); focusEditor() }}
        onRemoveChange={(key) => { setPlans((previous) => ({ ...previous, [inningsIndex]: plan.filter((entry) => selectionKey(entry) !== key) })); if (selection && selectionKey(selection) === key) setSelection(null) }}
        wicketAvailable={options.some((option) => !option.reason)} onCount={setCount} onOutcome={chooseOutcome} onPicker={() => setPicker(selection?.kind === 'bowler' ? 'bowler' : 'batter')}
        onClear={() => { setSelection(null); setPicker(null); setError('') }} onRun={submit} onResults={showResults} />
    </div>
    {completed && <SimulationResults run={completed} stale={stale} sectionRef={resultsRef} />}
    <Scorecard match={match} innings={innings} />
    {picker && selection && <PlayerPicker kind={picker} options={options} onClose={() => { setPicker(null); focusEditor() }} onPick={(player) => {
      setSelection({ ...selection, player }); setPicker(null); setError(''); focusEditor()
    }} />}
  </section>
}
