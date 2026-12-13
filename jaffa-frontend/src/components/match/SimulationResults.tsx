import { useMemo } from 'react'
import type { RefObject } from 'react'
import type { SimulationRequest, SimulationResult } from '../../../api/types'
import { oversLabel, scoreSummary } from '../../lib/cricket'

export interface CompletedRun {
  result: SimulationResult;
  request: SimulationRequest;
  label: string;
  battingTeam: string;
  historicalTotal: number;
}

export function SimulationResults({ run, stale, sectionRef }: {
  run: CompletedRun; stale: boolean; sectionRef: RefObject<HTMLElement | null>;
}) {
  const { result, request } = run
  const samples = request.from_innings === 1 ? result.inn1_scores : result.inn2_scores
  const scores = useMemo(() => scoreSummary(samples), [samples])
  const bins = useMemo(() => {
    const count = Math.min(10, Math.max(1, scores.max - scores.min + 1))
    const width = Math.max(1, Math.ceil((scores.max - scores.min + 1) / count))
    const values = Array.from({ length: count }, (_, i) => ({ low: scores.min + width * i, high: Math.min(scores.max, scores.min + width * (i + 1) - 1), count: 0 }))
      .filter((bin) => bin.low <= scores.max)
    for (const score of samples) values[Math.min(values.length - 1, Math.floor((score - scores.min) / width))]!.count++
    return values
  }, [samples, scores.min, scores.max])
  const highest = Math.max(1, ...bins.map((bin) => bin.count))
  return <section className="simulation-results" id="simulation-results" ref={sectionRef} tabIndex={-1} aria-labelledby="simulation-results-title">
    <div className="simulation-results-heading"><div><span className="eyebrow">A DIFFERENT ENDING</span><h2 id="simulation-results-title">Your simulation results.</h2></div><span className="run-badge">{result.num_sims} simulations · {result.elapsed_sec.toFixed(1)}s</span></div>
    <p className="submitted-scenario"><strong>{run.battingTeam}</strong> · {run.label}</p>
    {stale && <p className="scenario-notice">Your draft has changed. These results belong to the submitted scenario above. Run the simulation again to update them.</p>}
    <div className="result-metrics">
      <div><span>Historical final total</span><strong>{run.historicalTotal}</strong><small>{run.battingTeam}</small></div>
      <div><span>Simulated median total</span><strong>{scores.median}</strong><small>Observed range {scores.min}–{scores.max} runs</small></div>
      <div><span>Successful chase estimate</span><strong>{(result.team2_win_prob * 100).toFixed(0)}<em>%</em></strong><small>{result.team2} · {Math.round(result.team2_win_prob * result.num_sims)}/{result.num_sims} simulated chases</small></div>
    </div>
    <div className="distribution"><div className="distribution-heading"><h3>Where the totals landed.</h3><span>{run.battingTeam} · Final runs</span></div>
      <div className="distribution-bars" role="img" aria-label={`Distribution of ${samples.length} simulated totals for ${run.battingTeam}: ${bins.map((bin) => `${bin.low} to ${bin.high} runs, ${bin.count} simulations`).join('; ')}`}>
        {bins.map((bin) => <div className="distribution-column" key={bin.low}><span className="bin-count">{bin.count}</span><span className="distribution-bar" style={{ height: `${Math.max(2, bin.count / highest * 100)}px` }} /><span className="bin-label">{bin.low === bin.high ? bin.low : `${bin.low}–${bin.high}`}</span></div>)}
      </div>
    </div>
    <div className="result-footnote"><p>After the change: <strong>{result.checkpoint.score}/{result.checkpoint.wickets}</strong> at {oversLabel(result.checkpoint.legal_balls)} overs. {request.from_innings === 1 ? 'Both innings were simulated from this point.' : 'The historical first-innings target was retained.'}</p><p>The range is the minimum and maximum observed across these simulations. Estimates vary between samples and are not guaranteed outcomes.</p></div>
  </section>
}
