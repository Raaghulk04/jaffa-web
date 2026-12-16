import { useState } from 'react'
import type { PlayerInningsSummary } from '../../../api/types'
import { formatRuns } from '../../lib/run-chart'

export function PlayerResults({ summaries }: { summaries: PlayerInningsSummary[] }) {
  const [selected, setSelected] = useState(summaries[0]?.innings)
  const innings = summaries.find((item) => item.innings === selected) ?? summaries[0]
  if (!innings) return <p className="chart-note">Run a new simulation to collect player contributions.</p>
  return <div className="player-results">
    <div className="player-results-heading"><h3>Who shapes the innings?</h3><div className="graph-innings-tabs" role="group" aria-label="Player results innings">{summaries.map((item) => <button key={item.innings} aria-pressed={item.innings === innings.innings} onClick={() => setSelected(item.innings)}>{item.innings === 1 ? '1st innings' : 'Chase'}</button>)}</div></div>
    <p className="chart-note">{innings.team} · Final innings contributions include runs already scored. Averages include zero for simulations where a player never bats or bowls.</p>
    {innings.mean_team_score !== undefined && <p className="player-team-mean">Mean team total <strong>{formatRuns(innings.mean_team_score)}</strong> <span>including {formatRuns(innings.mean_extras ?? 0)} extras</span></p>}
    <div className="table-scroll result-table" tabIndex={0} role="region" aria-label="Simulated batting contributions"><table><caption className="sr-only">{innings.team} batting comparison</caption><thead><tr><th scope="col">Batting</th><th scope="col">Historical R</th><th scope="col">Avg R</th><th scope="col">Middle 80%</th><th scope="col">Avg balls</th><th scope="col">Chance of batting</th></tr></thead><tbody>{innings.batting.map((player) => <tr key={player.name}><th scope="row">{player.name}{player.fixed && <small className="fixed-player-label">Dismissed by branch · fixed</small>}</th><td>{player.historical_runs}</td><td><strong>{formatRuns(player.mean_runs)}</strong></td><td>{formatRuns(player.p10)}–{formatRuns(player.p90)}</td><td>{formatRuns(player.mean_balls)}</td><td>{Math.round(player.batting_probability * 100)}%</td></tr>)}</tbody></table></div>
    <h4>Bowling contributions</h4>
    <div className="table-scroll result-table" tabIndex={0} role="region" aria-label="Simulated bowling contributions"><table><caption className="sr-only">Bowling against {innings.team}</caption><thead><tr><th scope="col">Bowling</th><th scope="col">Historical R/W</th><th scope="col">Avg R</th><th scope="col">Avg W</th><th scope="col">Avg balls</th><th scope="col">Economy</th><th scope="col">Chance of bowling</th></tr></thead><tbody>{innings.bowling.map((player) => <tr key={player.name}><th scope="row">{player.name}</th><td>{player.historical_runs}/{player.historical_wickets}</td><td>{formatRuns(player.mean_runs)}</td><td><strong>{formatRuns(player.mean_wickets)}</strong></td><td>{formatRuns(player.mean_balls)}</td><td>{player.economy === null ? '—' : player.economy.toFixed(2)}</td><td>{Math.round(player.bowling_probability * 100)}%</td></tr>)}</tbody></table></div>
    <p className="chart-note">Economy uses total conceded runs divided by total legal balls across simulations. The percentile range describes the spread of player runs, not a single scorecard.</p>
  </div>
}
