import type { SimulationResult } from '../../../api/types'
import { scoreSummary } from '../../lib/cricket'
import { formatRuns } from '../../lib/run-chart'

export function BaselineComparison({ result, innings }: { result: SimulationResult; innings: number }) {
  if (!result.baseline) return <p className="chart-note">To measure the scenario’s effect, enable “Compare with unchanged scenario” in the editor and run again. This runs a second set of simulations.</p>
  const baseline = result.baseline
  const original = scoreSummary(innings === 1 ? baseline.inn1_scores : baseline.inn2_scores)
  const edited = scoreSummary(innings === 1 ? result.inn1_scores : result.inn2_scores)
  const delta = Math.round((result.team2_win_prob - baseline.team2_win_prob) * 1000) / 10
  const signed = (value: number) => `${value > 0 ? '+' : ''}${formatRuns(value)}`
  return <div className="baseline-comparison"><h3>What did the changes do?</h3><p className="chart-note">Two simulated continuations from the same branch position, using the same seed and {result.num_sims} runs each. “Unchanged” is a simulated baseline, separate from the historical result.</p>
    <div className="table-scroll result-table" role="region" tabIndex={0} aria-label="Unchanged and edited simulation comparison"><table><thead><tr><th scope="col">Estimate</th><th scope="col">Unchanged</th><th scope="col">Your scenario</th><th scope="col">Difference</th></tr></thead><tbody>
      <tr><th scope="row">Successful chase · {result.team2}</th><td>{(baseline.team2_win_prob * 100).toFixed(0)}%</td><td>{(result.team2_win_prob * 100).toFixed(0)}%</td><td><strong>{signed(delta)} pp</strong></td></tr>
      <tr><th scope="row">Median final total · {innings === 1 ? result.team1 : result.team2}</th><td>{original.median}</td><td>{edited.median}</td><td><strong>{signed(edited.median - original.median)} runs</strong></td></tr>
    </tbody></table></div><p className="chart-note">pp = percentage points. Differences are sampling estimates; they can be noisy with small batches.</p>
  </div>
}
