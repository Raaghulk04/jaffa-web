import type { Delivery, Innings, MatchDetails, RunOutcome, SimulationRequest, Wicket } from '../../api/types'

const nonDismissals = new Set(['retired hurt', 'retired not out'])
const bowlerDismissals = new Set(['bowled', 'caught', 'caught and bowled', 'lbw', 'stumped', 'hit wicket'])

export const isLegal = (delivery: Delivery) => !('wides' in (delivery.extras ?? {}) || 'noballs' in (delivery.extras ?? {}))
export const oversLabel = (balls: number) => `${Math.floor(balls / 6)}.${balls % 6}`
export const initials = (name: string) => name.split(/\s+/).map((part) => part[0]).join('').slice(0, 3).toUpperCase()
export const regularInnings = (match: MatchDetails) => match.innings.filter((innings) => !innings.super_over).slice(0, 2)
const wicketCount = (delivery: Delivery) => delivery.wickets?.filter((wicket) => !nonDismissals.has(wicket.kind)).length ?? 0

export function deliverySymbol(delivery: Delivery): string {
  if (delivery.wickets?.some((wicket) => !nonDismissals.has(wicket.kind))) return delivery.runs.total ? `W+${delivery.runs.total}` : 'W'
  if (delivery.wickets?.length) return 'RH'
  const extras = delivery.extras ?? {}
  if ('wides' in extras) return delivery.runs.total === 1 ? 'Wd' : `${delivery.runs.total}Wd`
  if ('noballs' in extras) return delivery.runs.total === 1 ? 'Nb' : `${delivery.runs.total}Nb`
  if ('byes' in extras) return `${delivery.runs.total}b`
  if ('legbyes' in extras) return `${delivery.runs.total}lb`
  return delivery.runs.total === 0 ? '•' : String(delivery.runs.total)
}

export function deliveryDescription(delivery: Delivery): string {
  const outcome = delivery.wickets?.map((wicket) => `${wicket.player_out} ${wicket.kind}`).join(', ')
  const extras = Object.entries(delivery.extras ?? {}).map(([kind, runs]) => `${runs} ${kind === 'noballs' ? 'no-ball' : kind}`).join(', ')
  return [outcome, `${delivery.runs.total} ${delivery.runs.total === 1 ? 'run' : 'runs'}`, extras].filter(Boolean).join(' · ')
}

function dismissalLabel(wicket: Wicket, bowler: string) {
  const fielders = wicket.fielders?.map((fielder) => fielder.name).join(', ') || 'fielder unrecorded'
  switch (wicket.kind) {
    case 'bowled': return `b ${bowler}`
    case 'caught': return `c ${fielders} b ${bowler}`
    case 'caught and bowled': return `c & b ${bowler}`
    case 'lbw': return `lbw b ${bowler}`
    case 'stumped': return `st ${fielders} b ${bowler}`
    case 'run out': return `run out (${fielders})`
    case 'hit wicket': return `hit wicket b ${bowler}`
    default: return wicket.kind
  }
}

export interface DeliveryView {
  raw: Delivery;
  index: number;
  overIndex: number;
  label: string;
  legal: boolean;
  before: { score: number; wickets: number; legalBalls: number };
}

export interface OverView {
  index: number;
  deliveries: DeliveryView[];
  runs: number;
  wickets: number;
  score: number;
  totalWickets: number;
  before: { score: number; wickets: number; legalBalls: number };
}

export interface BatterLine { name: string; runs: number; balls: number; fours: number; sixes: number; dismissal: string }
export interface BowlerLine { name: string; balls: number; runs: number; wickets: number; maidens: number; wides: number; noBalls: number }

export function buildInnings(innings: Innings) {
  let score = innings.penalty_runs?.pre ?? 0
  let wickets = 0
  let legalBalls = 0
  let deliveryIndex = 0
  const batters = new Map<string, BatterLine>()
  const bowlers = new Map<string, BowlerLine>()
  const extras: Record<string, number> = {}
  const ensureBatter = (name: string) => {
    if (!batters.has(name)) batters.set(name, { name, runs: 0, balls: 0, fours: 0, sixes: 0, dismissal: 'not out' })
    return batters.get(name)!
  }
  const overs: OverView[] = innings.overs.map((over) => {
    const before = { score, wickets, legalBalls }
    let inOver = 0
    const figures = new Map<string, { balls: number; runs: number }>()
    const deliveries = over.deliveries.map((raw) => {
      const legal = isLegal(raw)
      const view: DeliveryView = { raw, index: ++deliveryIndex, overIndex: over.over,
        label: `${over.over}.${inOver + 1}${legal ? '' : ('wides' in (raw.extras ?? {}) ? 'wd' : 'nb')}`,
        legal, before: { score, wickets, legalBalls } }
      const batter = ensureBatter(raw.batter)
      ensureBatter(raw.non_striker)
      batter.runs += raw.runs.batter
      // No-balls count as faced by a batter; wides do not.
      if (!('wides' in (raw.extras ?? {}))) batter.balls++
      if (!raw.runs.non_boundary && raw.runs.batter === 4) batter.fours++
      if (!raw.runs.non_boundary && raw.runs.batter === 6) batter.sixes++
      for (const wicket of raw.wickets ?? []) ensureBatter(wicket.player_out).dismissal = dismissalLabel(wicket, raw.bowler)
      for (const [kind, runs] of Object.entries(raw.extras ?? {})) extras[kind] = (extras[kind] ?? 0) + runs
      if (!bowlers.has(raw.bowler)) bowlers.set(raw.bowler, { name: raw.bowler, balls: 0, runs: 0, wickets: 0, maidens: 0, wides: 0, noBalls: 0 })
      const bowler = bowlers.get(raw.bowler)!
      const conceded = raw.runs.total - (raw.extras?.byes ?? 0) - (raw.extras?.legbyes ?? 0) - (raw.extras?.penalty ?? 0)
      bowler.runs += conceded
      bowler.balls += Number(legal)
      bowler.wickets += raw.wickets?.filter((wicket) => bowlerDismissals.has(wicket.kind)).length ?? 0
      bowler.wides += raw.extras?.wides ?? 0
      bowler.noBalls += raw.extras?.noballs ?? 0
      const figure = figures.get(raw.bowler) ?? { balls: 0, runs: 0 }
      figure.balls += Number(legal); figure.runs += conceded; figures.set(raw.bowler, figure)
      score += raw.runs.total; wickets += wicketCount(raw)
      if (legal) { legalBalls++; inOver++ }
      return view
    })
    for (const [name, figure] of figures) if (figure.balls === 6 && figure.runs === 0) bowlers.get(name)!.maidens++
    return { index: over.over, deliveries, before, runs: score - before.score, wickets: wickets - before.wickets, score, totalWickets: wickets }
  })
  const penalty = (innings.penalty_runs?.pre ?? 0) + (innings.penalty_runs?.post ?? 0)
  if (penalty) extras.penalty = (extras.penalty ?? 0) + penalty
  score += innings.penalty_runs?.post ?? 0
  return { team: innings.team, overs, deliveries: overs.flatMap((over) => over.deliveries), score, wickets, legalBalls,
    batters: [...batters.values()], bowlers: [...bowlers.values()], extras,
    totalExtras: Object.values(extras).reduce((total, runs) => total + runs, 0) }
}

export type InningsView = ReturnType<typeof buildInnings>
export type Selection =
  | { kind: 'delivery'; index: number; outcome: RunOutcome | 'W' | null; player: string }
  | { kind: 'bowler'; overIndex: number; player: string }

export interface PlayerOption { name: string; reason: string; detail: string }

/** Mirrors the backend's retained-history eligibility; the API validates again. */
export function playerOptions(match: MatchDetails, inningsIndex: number, selection: Selection): PlayerOption[] {
  const innings = regularInnings(match)
  const current = innings[inningsIndex]!
  const recorded = current.overs.flatMap((over) => over.deliveries)
  const count = selection.kind === 'delivery' ? selection.index
    : current.overs.filter((over) => over.over < selection.overIndex).reduce((sum, over) => sum + over.deliveries.length, 0)
  const prefix = recorded.slice(0, count)
  const isBowler = selection.kind === 'bowler'
  const selectedOver = selection.kind === 'bowler' ? selection.overIndex : 0
  const team = isBowler ? innings[1 - inningsIndex]!.team : current.team
  const removed = new Set<string>()
  // For a chase, completed first-innings replacements are already in the history.
  const history = [...(inningsIndex === 1 ? innings[0]!.overs.flatMap((over) => over.deliveries) : []), ...prefix]
  for (const delivery of history) for (const replacement of delivery.replacements?.match ?? []) {
    if (replacement.team === team) removed.add(replacement.out)
  }
  const previous = isBowler ? prefix : prefix.slice(0, -1)
  const used = new Set(prefix.flatMap((delivery) => [delivery.batter, delivery.non_striker]))
  for (const delivery of previous) for (const wicket of delivery.wickets ?? []) used.add(wicket.player_out)
  const totalWickets = previous.filter((delivery) => delivery.wickets?.length).length
  const legalBalls = prefix.filter(isLegal).length
  const scheduled = inningsIndex === 1 ? current.target?.overs ?? match.info.overs ?? 20 : match.info.overs ?? 20
  const totalBalls = Math.trunc(scheduled) * 6 + Math.round((scheduled % 1) * 10)
  const quota = Math.max(6, Math.ceil(scheduled / 5) * 6)
  const target = inningsIndex === 1 ? current.target?.runs ?? buildInnings(innings[0]!).score + 1 : 0
  const score = prefix.reduce((sum, delivery) => sum + delivery.runs.total, 0)
  return (match.info.players[team] ?? []).map((name) => {
    const balls = prefix.filter((delivery) => delivery.bowler === name && isLegal(delivery)).length
    let reason = ''
    if (removed.has(name)) reason = 'Replaced out before this moment'
    else if (isBowler) {
      if (totalWickets >= 10 || legalBalls >= totalBalls || (target > 0 && score >= target)) reason = 'Innings has ended'
      else if (legalBalls !== selectedOver * 6) reason = 'Previous over is incomplete'
      else if (prefix.at(-1)?.bowler === name) reason = 'Bowled the previous over'
      else if (balls + Math.min(6, totalBalls - legalBalls) > quota) reason = 'Not enough bowling allowance'
      else if (current.overs.find((over) => over.over === selectedOver)?.deliveries[0]?.bowler === name) reason = 'Original bowler for this over'
    } else {
      if (totalWickets >= 9) reason = 'No incoming batter after the tenth wicket'
      else if (name === prefix.at(-1)?.batter || name === prefix.at(-1)?.non_striker) reason = 'Already at the crease'
      else if (used.has(name)) reason = 'Has already batted or been dismissed'
    }
    return { name, reason, detail: isBowler ? `${oversLabel(balls)} overs bowled · ${oversLabel(Math.max(0, quota - balls))} remaining` : 'Yet to bat at this moment' }
  })
}

export function makeRequest(matchId: string, inningsIndex: number, selection: Selection, numSims: number): SimulationRequest | null {
  if (!Number.isInteger(numSims) || numSims < 1 || numSims > 100) return null
  const base = { match_id: matchId, from_innings: (inningsIndex + 1) as 1 | 2, num_sims: numSims, seed: 42 }
  if (selection.kind === 'bowler') return selection.player ? { ...base, from_over: selection.overIndex, change: { type: 'next_over_bowler', bowler: selection.player } } : null
  if (selection.outcome === null) return null
  if (selection.outcome === 'W') return selection.player ? { ...base, change: { type: 'delivery_wicket', delivery_index: selection.index, incoming_batter: selection.player } } : null
  return { ...base, change: { type: 'delivery_runs', delivery_index: selection.index, runs: selection.outcome } }
}

export function scenarioLabel(selection: Selection, innings: InningsView): string {
  if (selection.kind === 'bowler') return `Over ${selection.overIndex + 1} · ${selection.player || 'Choose a bowler'}`
  const delivery = innings.deliveries[selection.index - 1]
  return `${delivery?.label} · ${delivery ? deliverySymbol(delivery.raw) : ''} → ${selection.outcome === null ? 'Choose an outcome' : selection.outcome === 0 ? 'Dot ball' : selection.outcome === 'W' ? `Wicket · ${selection.player || 'Choose incoming batter'}` : `${selection.outcome} runs`}`
}

export function matchResult(match: MatchDetails) {
  const result = match.info.outcome
  if (!result) return 'Historical match'
  if (result.winner) {
    const margin = Object.entries(result.by ?? {}).map(([kind, count]) => `${count} ${count === 1 ? kind.replace(/s$/, '') : kind}`).join(', ')
    return `${result.winner} won${margin ? ` by ${margin}` : ''}${result.method ? ` (${result.method})` : ''}`
  }
  return result.eliminator ? `${result.result ?? 'Tied'} · ${result.eliminator} won the eliminator` : result.result ?? 'Result unavailable'
}

export function scoreSummary(samples: number[]) {
  if (!samples.length) return { median: 0, min: 0, max: 0 }
  const sorted = [...samples].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return { median: sorted.length % 2 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2, min: sorted[0]!, max: sorted.at(-1)! }
}
