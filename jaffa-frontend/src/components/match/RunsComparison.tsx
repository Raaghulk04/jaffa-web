import { useId, useMemo, useState } from 'react'
import type { PointerEvent } from 'react'
import type { ScoreProgression } from '../../../api/types'
import { oversLabel } from '../../lib/cricket'
import { formatRuns, historicalAtBall, nearestRunPoint, runChartGeometry } from '../../lib/run-chart'

export function RunsComparison({ graphs, initialInnings }: { graphs: ScoreProgression[]; initialInnings: number }) {
  const [innings, setInnings] = useState(initialInnings)
  const graph = graphs.find((entry) => entry.innings === innings) ?? graphs[0]
  if (!graph || !graph.simulated.length) return null
  return <div className="runs-comparison">
    <div className="runs-comparison-heading"><div><h3>How the innings unfolds.</h3><p>Historical innings vs simulated outcomes</p></div>
      {graphs.length > 1 && <div className="graph-innings-tabs" role="group" aria-label="Choose graph innings">{graphs.map((entry) => <button key={entry.innings} aria-pressed={graph.innings === entry.innings} onClick={() => setInnings(entry.innings)}>{entry.innings === 1 ? '1st innings' : 'Chase'}</button>)}</div>}
    </div>
    <RunGraph key={graph.innings} graph={graph} />
    {graphs.some((entry) => entry.innings === 1) && graph.innings === 2 && <p className="chart-note">The simulated chase uses a new target from each simulated first innings. The grey line is the historical chase against its original target.</p>}
  </div>
}

function RunGraph({ graph }: { graph: ScoreProgression }) {
  const id = useId()
  const geometry = useMemo(() => runChartGeometry(graph), [graph])
  const [cursor, setCursor] = useState<number | null>(null)
  const index = Math.min(cursor ?? graph.simulated.length - 1, graph.simulated.length - 1)
  const point = graph.simulated[index]!
  const historical = historicalAtBall(graph, point.legal_balls, point.median)
  const marker = graph.change_ball
  const markers = graph.change_points ?? (marker === null ? [] : [marker])
  const pointLabel = `${oversLabel(point.legal_balls)} overs · Simulated median ${formatRuns(point.median)} runs · 10th to 90th percentiles ${formatRuns(point.p10)} to ${formatRuns(point.p90)} runs${historical ? ` · Historical ${historical.score} runs${historical.ended ? ', innings already finished' : ''}` : ''}`
  function inspect(event: PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    const svgX = (event.clientX - rect.left) / rect.width * geometry.width
    const ball = (svgX - geometry.left) / (geometry.right - geometry.left) * geometry.maxBall
    setCursor(nearestRunPoint(graph, ball))
  }
  return <>
    <div className="run-chart-subtitle"><strong>{graph.team}</strong><span>Runs by legal balls · sampled each over</span></div>
    <div className="run-chart-legend"><span><i className="historical-line-swatch" />Historical</span><span><i className="median-line-swatch" />Simulated median</span><span><i className="band-swatch" />Middle 80%</span>{marker !== null && <span><i className="change-line-swatch" />Your change</span>}</div>
    <svg className="run-chart" viewBox={`0 0 ${geometry.width} ${geometry.height}`} role="img" aria-labelledby={`${id}-title ${id}-description`} onPointerMove={inspect} onPointerDown={inspect}>
      <title id={`${id}-title`}>{`${graph.team}: historical and simulated runs by over`}</title>
      <desc id={`${id}-description`}>Grey is the historical score, green is the simulated median, and the shaded band is the 10th to 90th percentile range. Use the checkpoint slider below to inspect exact values.</desc>
      {geometry.yTicks.map((runs) => <g key={runs}><line className="chart-gridline" x1={geometry.left} x2={geometry.right} y1={geometry.y(runs)} y2={geometry.y(runs)} /><text className="chart-tick" x={geometry.left - 10} y={geometry.y(runs) + 4} textAnchor="end">{runs}</text></g>)}
      {geometry.xTicks.map((balls) => <text className="chart-tick" key={balls} x={geometry.x(balls)} y={geometry.bottom + 22} textAnchor="middle">{oversLabel(balls)}</text>)}
      <text className="chart-axis-label" x={geometry.left} y={15}>RUNS</text><text className="chart-axis-label" x={geometry.right} y={geometry.bottom + 34} textAnchor="end">OVERS</text>
      <path className="chart-band" d={geometry.band} />
      <path className="chart-historical" d={geometry.historical} />
      <path className="chart-median" d={geometry.median} />
      {markers.map((ball) => <line key={ball} className="chart-change-marker" x1={geometry.x(ball)} x2={geometry.x(ball)} y1={geometry.top} y2={geometry.bottom}><title>{`Planned change at ${oversLabel(ball)}`}</title></line>)}
      {marker !== null && <text className="chart-change-label" x={geometry.x(marker) + (marker > geometry.maxBall * .75 ? -6 : 6)} y={geometry.top - 10} textAnchor={marker > geometry.maxBall * .75 ? 'end' : 'start'}>{markers.length > 1 ? 'First change' : 'Your change'} · {oversLabel(marker)}</text>}
      <line className="chart-cursor" x1={geometry.x(point.legal_balls)} x2={geometry.x(point.legal_balls)} y1={geometry.top} y2={geometry.bottom} />
      <circle className="chart-selected-point" cx={geometry.x(point.legal_balls)} cy={geometry.y(point.median)} r="4" />
    </svg>
    <div className="run-chart-control"><label htmlFor={`${id}-checkpoint`}>Inspect checkpoint <strong>{oversLabel(point.legal_balls)} overs</strong></label><input id={`${id}-checkpoint`} type="range" min="0" max={graph.simulated.length - 1} step="1" value={index} onChange={(event) => setCursor(Number(event.target.value))} aria-valuetext={pointLabel} /></div>
    <div className="run-chart-readout" aria-live="polite" aria-atomic="true"><div><span>Historical{historical?.ended ? ' final' : ''}</span><strong>{historical ? historical.score : '—'}</strong>{historical?.ended && <small>Finished at {oversLabel(historical.legal_balls)}</small>}</div><div><span>Simulated median</span><strong>{formatRuns(point.median)}</strong></div><div><span>Middle 80% range</span><strong>{formatRuns(point.p10)}–{formatRuns(point.p90)}</strong></div></div>
    <p className="chart-note">{point.finished}/{point.samples} simulations have finished by this checkpoint. Finished innings retain their final total in later checkpoints. The band shows the 10th–90th percentiles across runs.</p>
    {graph.incomplete_runs > 0 && <p className="chart-note">{graph.incomplete_runs} simulations reached the model’s sequence limit; their scores are excluded beyond the last recorded ball.</p>}
  </>
}
