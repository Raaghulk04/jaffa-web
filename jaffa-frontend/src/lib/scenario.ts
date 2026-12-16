import type { MatchDetails, PlannedChange, SimulationRequest } from '../../api/types'
import { isLegal, oversLabel, regularInnings } from './cricket'
import type { InningsView, PlayerOption, Selection } from './cricket'

export function selectionKey(selection: Selection) {
  return selection.kind === 'bowler' ? `over-${selection.overIndex}` : `ball-${selection.index}`
}

export function selectionPosition(selection: Selection, innings: InningsView) {
  return selection.kind === 'bowler' ? selection.overIndex * 6
    : (innings.deliveries[selection.index - 1]?.before.legalBalls ?? 0) + .5
}

export function upsertSelection(plan: Selection[], selection: Selection, innings: InningsView) {
  return [...plan.filter((item) => selectionKey(item) !== selectionKey(selection)), selection]
    .sort((a, b) => selectionPosition(a, innings) - selectionPosition(b, innings))
}

export function makePlanRequest(matchId: string, inningsIndex: number, plan: Selection[], count: number, compare: boolean): SimulationRequest | null {
  if (!plan.length || !Number.isInteger(count) || count < 1 || count > 100) return null
  const changes: PlannedChange[] = []
  for (const selection of plan) {
    if (selection.kind === 'bowler') {
      if (!selection.player) return null
      changes.push({ type: 'next_over_bowler', from_over: selection.overIndex, bowler: selection.player })
    } else if (selection.outcome === null) return null
    else if (selection.outcome === 'W') {
      if (!selection.player) return null
      changes.push({ type: 'delivery_wicket', delivery_index: selection.index, incoming_batter: selection.player })
    } else changes.push({ type: 'delivery_runs', delivery_index: selection.index, runs: selection.outcome })
  }
  return { match_id: matchId, from_innings: (inningsIndex + 1) as 1 | 2, num_sims: count, seed: 42,
    changes, compare_baseline: compare }
}

export function planProblems(plan: Selection[], innings: InningsView) {
  const errors: string[] = []
  const bowling = plan.filter((item) => item.kind === 'bowler')
  for (const selected of bowling) {
    if (bowling.some((other) => other.player === selected.player && Math.abs(other.overIndex - selected.overIndex) === 1)) {
      errors.push('The same bowler cannot be assigned consecutive overs.'); break
    }
  }
  if (plan.some((item) => item.kind === 'delivery' && !innings.deliveries[item.index - 1]?.legal)) errors.push('Only legal deliveries can be edited.')
  return errors
}

export function scenarioPlayerOptions(match: MatchDetails, inningsIndex: number, selection: Selection, plan: Selection[], view: InningsView): PlayerOption[] {
  const entries = upsertSelection(plan, selection, view)
  const first = entries[0]!
  const count = first.kind === 'delivery' ? first.index - 1 : view.overs.filter((over) => over.index < first.overIndex).reduce((sum, over) => sum + over.deliveries.length, 0)
  const innings = regularInnings(match)
  const current = innings[inningsIndex]!
  const prefix = current.overs.flatMap((over) => over.deliveries).slice(0, count)
  const previousInnings = inningsIndex === 1 ? innings[0]!.overs.flatMap((over) => over.deliveries) : []
  const bowler = selection.kind === 'bowler'
  const targetOver = selection.kind === 'bowler' ? selection.overIndex : -1
  const team = bowler ? innings[1 - inningsIndex]!.team : current.team
  const removed = new Set([...previousInnings, ...prefix].flatMap((delivery) => delivery.replacements?.match?.filter((item) => item.team === team).map((item) => item.out) ?? []))
  const seen = new Set(prefix.flatMap((delivery) => [delivery.batter, delivery.non_striker, ...(delivery.wickets?.map((wicket) => wicket.player_out) ?? [])]))
  if (!bowler && first.kind === 'delivery') {
    const original = view.deliveries[first.index - 1]?.raw
    if (original) { seen.add(original.batter); seen.add(original.non_striker) }
  }
  const scheduled = inningsIndex === 1 ? current.target?.overs ?? match.info.overs ?? 20 : match.info.overs ?? 20
  const quota = Math.max(6, Math.ceil(scheduled / 5) * 6)
  const totalBalls = Math.trunc(scheduled) * 6 + Math.round((scheduled % 1) * 10)
  const baseBalls = prefix.filter(isLegal).length
  const last = prefix.at(-1)
  const unfinished = Boolean(last && (baseBalls % 6 || !isLegal(last)))
  const totalWickets = prefix.filter((delivery) => delivery.wickets?.length).length
  return (match.info.players[team] ?? []).map((name) => {
    const used = prefix.filter((delivery) => delivery.bowler === name && isLegal(delivery)).length
    let reason = removed.has(name) ? 'Replaced out before the branch' : ''
    if (!reason && !bowler) {
      if (totalWickets >= 9) reason = 'No incoming batter after the tenth wicket'
      else if (seen.has(name)) reason = 'Already at the crease or has batted before the branch'
    }
    if (!reason && bowler) {
      const other = entries.filter((entry) => entry.kind === 'bowler').filter((entry) => entry.overIndex !== targetOver)
      const reserved = other.filter((entry) => entry.player === name).reduce((sum, entry) => sum + Math.min(6, totalBalls - entry.overIndex * 6), 0)
      const locked = unfinished && last?.bowler === name ? Math.min(6 - baseBalls % 6, totalBalls - baseBalls) : 0
      const required = Math.min(6, totalBalls - targetOver * 6)
      if (other.some((entry) => entry.player === name && Math.abs(entry.overIndex - targetOver) === 1)) reason = 'Conflicts with a neighbouring planned over'
      else if (unfinished && last?.bowler === name && targetOver === Math.floor(baseBalls / 6) + 1) reason = 'Must complete the current over; cannot bowl the next one'
      else if (targetOver * 6 === baseBalls && prefix.at(-1)?.bowler === name) reason = 'Bowled the previous over'
      else if (used + reserved + locked + required > quota) reason = 'Not enough quota for the complete plan'
    }
    return { name, reason, detail: bowler ? `${oversLabel(used)} overs before branch · ${oversLabel(Math.max(0, quota - used))} allowance left`
      : 'Available at branch; must still be unused when the wicket is reached' }
  })
}
