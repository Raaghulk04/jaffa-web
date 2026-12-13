import type { MatchDetails } from '../../../api/types'
import type { InningsView } from '../../lib/cricket'
import { oversLabel } from '../../lib/cricket'

export function Scorecard({ match, innings }: { match: MatchDetails; innings: InningsView[] }) {
  return <details className="full-scorecard" id="scorecard">
    <summary><span><span className="eyebrow">THE RECORDED GAME</span><span className="scorecard-heading">Full historical scorecard</span></span><span className="scorecard-toggle" aria-hidden="true">+</span></summary>
    <p className="scorecard-explanation">Recorded match figures. Your scenario and simulations are shown separately above.</p>
    {innings.map((view) => {
      const played = new Set(view.batters.map((batter) => batter.name))
      const didNotBat = (match.info.players[view.team] ?? []).filter((name) => !played.has(name))
      return <section className="innings-scorecard" key={view.team}>
        <div className="scorecard-title"><h3>{view.team}</h3><span><strong>{view.score}/{view.wickets}</strong> ({oversLabel(view.legalBalls)} overs)</span></div>
        <div className="table-scroll" role="region" aria-label={`${view.team} batting scorecard`} tabIndex={0}>
          <table><caption className="sr-only">{view.team} historical batting</caption><thead><tr><th scope="col">Batting</th><th scope="col">Dismissal</th><th scope="col">R</th><th scope="col">B</th><th scope="col">4s</th><th scope="col">6s</th><th scope="col">SR</th></tr></thead>
            <tbody>{view.batters.map((batter) => <tr key={batter.name}><th scope="row">{batter.name}</th><td className="dismissal-cell">{batter.dismissal}</td><td><strong>{batter.runs}</strong></td><td>{batter.balls}</td><td>{batter.fours}</td><td>{batter.sixes}</td><td>{batter.balls ? (batter.runs * 100 / batter.balls).toFixed(1) : '—'}</td></tr>)}</tbody>
          </table>
        </div>
        <div className="scorecard-extras"><strong>Extras {view.totalExtras}</strong><span>{Object.entries(view.extras).map(([kind, runs]) => `${kind} ${runs}`).join(' · ') || 'None'}</span></div>
        {didNotBat.length > 0 && <p className="did-not-bat"><strong>Other squad members:</strong> {didNotBat.join(', ')}. Includes unused replacements.</p>}
        <div className="table-scroll" role="region" aria-label={`${view.team} innings bowling scorecard`} tabIndex={0}>
          <table><caption className="sr-only">Bowling against {view.team}</caption><thead><tr><th scope="col">Bowling</th><th scope="col">O</th><th scope="col">M</th><th scope="col">R</th><th scope="col">W</th><th scope="col">Econ</th><th scope="col">Wd</th><th scope="col">Nb</th></tr></thead>
            <tbody>{view.bowlers.map((bowler) => <tr key={bowler.name}><th scope="row">{bowler.name}</th><td>{oversLabel(bowler.balls)}</td><td>{bowler.maidens}</td><td>{bowler.runs}</td><td><strong>{bowler.wickets}</strong></td><td>{bowler.balls ? (bowler.runs * 6 / bowler.balls).toFixed(2) : '—'}</td><td>{bowler.wides}</td><td>{bowler.noBalls}</td></tr>)}</tbody>
          </table>
        </div>
      </section>
    })}
    <p className="scorecard-explanation">Super Over innings, when recorded, are outside this workspace.</p>
  </details>
}
