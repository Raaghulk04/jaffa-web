import type { ExampleInnings } from '../../../api/types'
import { oversLabel } from '../../lib/cricket'

export function ExampleScorecard({ example }: { example?: { run: number; innings: ExampleInnings[] } }) {
  if (!example?.innings.length) return <p className="chart-note">Run a new simulation to record an example scorecard.</p>
  return <div className="example-scorecard"><h3>One possible continuation.</h3><p className="chart-note">Simulation #{example.run} from this batch. This is one sampled outcome, not an average or the most likely result. Dismissal details are shown only as far as the simulator models them.</p>
    {example.innings.map((innings) => <section key={innings.innings}><div className="scorecard-title"><h4>{innings.team}</h4><span><strong>{innings.score}/{innings.wickets}</strong> ({oversLabel(innings.legal_balls)} overs)</span></div>
      <div className="table-scroll result-table" role="region" tabIndex={0} aria-label={`${innings.team} example batting scorecard`}><table><caption className="sr-only">Example simulated batting for {innings.team}</caption><thead><tr><th scope="col">Batting</th><th scope="col">Dismissal</th><th scope="col">R</th><th scope="col">B</th><th scope="col">4s</th><th scope="col">6s</th><th scope="col">SR</th></tr></thead><tbody>{innings.batting.map((player) => <tr key={player.name}><th scope="row">{player.name}</th><td className="dismissal-cell">{player.dismissal}</td><td><strong>{player.runs}</strong></td><td>{player.balls}</td><td>{player.fours}</td><td>{player.sixes}</td><td>{player.balls ? (player.runs * 100 / player.balls).toFixed(1) : '—'}</td></tr>)}</tbody></table></div>
      <p className="example-extras">Extras <strong>{innings.extras}</strong></p>
      <div className="table-scroll result-table" role="region" tabIndex={0} aria-label={`${innings.team} example bowling scorecard`}><table><caption className="sr-only">Example simulated bowling against {innings.team}</caption><thead><tr><th scope="col">Bowling</th><th scope="col">O</th><th scope="col">R</th><th scope="col">W</th><th scope="col">Economy</th></tr></thead><tbody>{innings.bowling.map((player) => <tr key={player.name}><th scope="row">{player.name}</th><td>{oversLabel(player.balls)}</td><td>{player.runs}</td><td><strong>{player.wickets}</strong></td><td>{player.balls ? (player.runs * 6 / player.balls).toFixed(2) : '—'}</td></tr>)}</tbody></table></div>
    </section>)}
  </div>
}
