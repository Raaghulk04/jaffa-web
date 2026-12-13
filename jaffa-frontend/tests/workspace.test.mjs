import assert from 'node:assert/strict'
import { test } from 'node:test'
import { resolve, join } from 'node:path'
import { createRequire } from 'node:module'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

const build = resolve('node_modules/.tmp/workspace-tests')
const require = createRequire(import.meta.url)
const { buildInnings, playerOptions, makeRequest, regularInnings, scoreSummary, deliverySymbol } = require(join(build, 'src/lib/cricket.js'))
const { getMatchDetails } = require(join(build, 'api/matches.js'))
const { runSimulation } = require(join(build, 'api/simulations.js'))
const { OverGrid } = require(join(build, 'src/components/match/OverGrid.js'))
const { ScenarioEditor } = require(join(build, 'src/components/match/ScenarioEditor.js'))
const { Scorecard } = require(join(build, 'src/components/match/Scorecard.js'))
const { SimulationResults } = require(join(build, 'src/components/match/SimulationResults.js'))

const ball = (changes = {}) => ({ batter: 'A1', non_striker: 'A2', bowler: 'B1', runs: { batter: 0, extras: 0, total: 0 }, ...changes })
const over = (index, bowler = 'B1') => ({ over: index, deliveries: Array.from({ length: 6 }, () => ball({ bowler })) })
const fixture = () => ({ match_id: 'fixture', info: { date: '2025-05-01', season: '2025', teams: ['A', 'B'], players: {
  A: Array.from({ length: 11 }, (_, i) => `A${i + 1}`), B: Array.from({ length: 11 }, (_, i) => `B${i + 1}`),
} }, innings: [{ team: 'A', overs: [over(0), over(1, 'B2')] }, { team: 'B', target: { runs: 101, overs: 20 }, overs: [] }] })
const render = (Component, props) => renderToStaticMarkup(React.createElement(Component, props))
const noop = () => {}

test('delivery IDs count illegal balls, while over labels and legal-ball totals do not', () => {
  const view = buildInnings({ team: 'A', overs: [{ over: 0, deliveries: [
    ball({ extras: { wides: 1 }, runs: { batter: 0, total: 1 } }),
    ball({ extras: { noballs: 1 }, runs: { batter: 0, total: 1 } }), ball(), ball(),
  ] }] })
  assert.deepEqual(view.deliveries.map(d => d.index), [1, 2, 3, 4])
  assert.deepEqual(view.deliveries.map(d => d.label), ['0.1wd', '0.1nb', '0.1', '0.2'])
  assert.equal(view.legalBalls, 2)
  assert.deepEqual(view.deliveries[2].before, { score: 2, wickets: 0, legalBalls: 0 })
})

test('scorecard distinguishes batter balls, legal balls, extras and run-outs', () => {
  const view = buildInnings({ team: 'A', overs: [{ over: 0, deliveries: [
    ball({ extras: { wides: 1 }, runs: { batter: 0, total: 1 } }),
    ball({ extras: { noballs: 1 }, runs: { batter: 6, total: 7 } }),
    ball({ runs: { batter: 4, total: 4 } }),
    ball({ extras: { legbyes: 2 }, runs: { batter: 0, total: 2 } }),
    ball({ runs: { batter: 1, total: 1 } }),
    ball({ wickets: [{ kind: 'run out', player_out: 'A2', fielders: [{ name: 'B3' }] }] }), ball(), ball(),
  ] }] })
  assert.equal(view.score, 15); assert.equal(view.legalBalls, 6); assert.equal(view.wickets, 1)
  assert.equal(view.batters[0].runs, 11); assert.equal(view.batters[0].balls, 7)
  assert.equal(view.batters[0].fours, 1); assert.equal(view.batters[0].sixes, 1)
  assert.equal(view.totalExtras, 4); assert.equal(view.bowlers[0].runs, 13); assert.equal(view.bowlers[0].wickets, 0)
  assert.equal(view.batters[1].dismissal, 'run out (B3)')
})

test('byes can occur in a maiden; retired hurt is not a lost wicket', () => {
  const maiden = over(0)
  maiden.deliveries[0] = ball({ extras: { byes: 2 }, runs: { batter: 0, total: 2 } })
  const view = buildInnings({ team: 'A', overs: [maiden] })
  assert.equal(view.bowlers[0].maidens, 1); assert.equal(view.bowlers[0].runs, 0)
  const retired = ball({ wickets: [{ kind: 'retired hurt', player_out: 'A1' }] })
  assert.equal(buildInnings({ team: 'A', overs: [{ over: 0, deliveries: [retired] }] }).wickets, 0)
  assert.equal(deliverySymbol(retired), 'RH')
})

test('incoming batter eligibility uses only history through the selected delivery', () => {
  const match = fixture()
  match.innings[0].overs[1].deliveries[0] = ball({ batter: 'A3', bowler: 'B2', wickets: [{ kind: 'bowled', player_out: 'A3' }] })
  const options = playerOptions(match, 0, { kind: 'delivery', index: 1, outcome: 'W', player: '' })
  assert(options.find(p => p.name === 'A1').reason)
  assert(options.find(p => p.name === 'A2').reason)
  assert.equal(options.find(p => p.name === 'A3').reason, '')
})

test('replacement eligibility does not leak future replacements', () => {
  const match = fixture()
  match.innings[0].overs[0].deliveries[2].replacements = { match: [{ in: 'A12', out: 'A3', team: 'A' }] }
  const selection = { kind: 'delivery', index: 1, outcome: 'W', player: '' }
  assert.equal(playerOptions(match, 0, selection).find(p => p.name === 'A3').reason, '')
  assert.match(playerOptions(match, 0, { ...selection, index: 3 }).find(p => p.name === 'A3').reason, /Replaced out/)
})

test('a ninth wicket already down prevents choosing an incoming batter', () => {
  const match = fixture()
  match.innings[0].overs = [{ over: 0, deliveries: Array.from({ length: 10 }, (_, i) => ball(i < 9 ? { wickets: [{ kind: 'bowled', player_out: `A${i + 1}` }] } : {})) }]
  assert(playerOptions(match, 0, { kind: 'delivery', index: 10, outcome: 'W', player: '' }).every(p => p.reason))
})

test('bowler picker enforces previous over, quota, original bowler, and active squad', () => {
  const match = fixture()
  match.innings[0].overs = [over(0), over(1, 'B2'), over(2), over(3, 'B2'), over(4), over(5, 'B2'), over(6), over(7, 'B2'), over(8, 'B3')]
  match.innings[0].overs[0].deliveries[0].replacements = { match: [{ in: 'B12', out: 'B4', team: 'B' }] }
  const options = playerOptions(match, 0, { kind: 'bowler', overIndex: 8, player: '' })
  assert.match(options.find(p => p.name === 'B1').reason, /allowance/)
  assert.match(options.find(p => p.name === 'B2').reason, /previous over/)
  assert.match(options.find(p => p.name === 'B3').reason, /Original/)
  assert.match(options.find(p => p.name === 'B4').reason, /Replaced/)
  assert.equal(options.find(p => p.name === 'B5').reason, '')
})

test('bowling changes reject incomplete checkpoints and a completed chase', () => {
  const match = fixture()
  match.innings[0].overs[0].deliveries.pop()
  assert(playerOptions(match, 0, { kind: 'bowler', overIndex: 1, player: '' }).every(p => p.reason))
  match.innings[1].overs = [over(0, 'A1')]
  match.innings[1].overs[0].deliveries[0].runs = { batter: 101, total: 101 }
  assert(playerOptions(match, 1, { kind: 'bowler', overIndex: 1, player: '' }).every(p => p.reason))
})

test('request builder sends exactly one edit and uses recorded delivery indices', () => {
  const runs = makeRequest('abc', 1, { kind: 'delivery', index: 9, outcome: 6, player: '' }, 20)
  assert.deepEqual(runs.change, { type: 'delivery_runs', delivery_index: 9, runs: 6 })
  assert.equal(runs.from_innings, 2); assert(!('from_over' in runs))
  const wicket = makeRequest('abc', 0, { kind: 'delivery', index: 9, outcome: 'W', player: 'A3' }, 20)
  assert.deepEqual(wicket.change, { type: 'delivery_wicket', delivery_index: 9, incoming_batter: 'A3' })
  assert.equal(makeRequest('abc', 0, { kind: 'delivery', index: 9, outcome: 'W', player: '' }, 20), null)
  const bowling = makeRequest('abc', 0, { kind: 'bowler', overIndex: 11, player: 'B5' }, 20)
  assert.equal(bowling.from_over, 11); assert.equal(bowling.change.bowler, 'B5')
  for (const count of [0, 101, 1.5, NaN]) assert.equal(makeRequest('abc', 0, { kind: 'bowler', overIndex: 0, player: 'B5' }, count), null)
})

test('Super Overs are excluded and summary range is labelled from actual samples', () => {
  const match = fixture(); match.innings.push({ team: 'A', super_over: true, overs: [] })
  assert.equal(regularInnings(match).length, 2)
  assert.deepEqual(scoreSummary([160, 120, 150, 170]), { median: 155, min: 120, max: 170 })
})

test('grid shows 20 overs, real delivery count, batter names and selected ball', () => {
  const match = fixture()
  const view = buildInnings(match.innings[0])
  const html = render(OverGrid, { innings: view, selectedDelivery: 1, busy: false, onDelivery: noop, onOver: noop })
  assert.equal((html.match(/aria-label="Over \d+"/g) || []).length, 2)
  assert.equal((html.match(/Not played/g) || []).length, 18)
  assert.equal((html.match(/class="delivery-button/g) || []).length, 12)
  assert(html.includes('B1 to A1'))
  assert(html.includes('aria-pressed="true"'))
  assert(html.includes('Not played'))
})

test('editor starts with instructions and disables submit for incomplete drafts', () => {
  const props = { selection: null, count: '20', busy: false, canRun: false, hasResults: false, error: '', wicketAvailable: true,
    onCount: noop, onOutcome: noop, onPicker: noop, onClear: noop, onRun: noop, onResults: noop }
  assert(render(ScenarioEditor, props).includes('Pick a turning point.'))
  const view = buildInnings(fixture().innings[0])
  const html = render(ScenarioEditor, { ...props, selection: { kind: 'delivery', index: 1, outcome: 'W', player: '' }, delivery: view.deliveries[0] })
  assert(html.includes('Choose a batter'))
  assert.match(html, /class="button run-simulation" disabled/)
})

test('results retain submitted scenario and explain stale drafts', () => {
  const result = { num_sims: 2, inn1_scores: [100, 120], inn2_scores: [90, 121], team2: 'B', team2_win_prob: .5, elapsed_sec: .2,
    checkpoint: { score: 50, wickets: 2, legal_balls: 36 } }
  const run = { result, request: { from_innings: 1 }, label: '6.4 · Dot → Six', battingTeam: 'A', historicalTotal: 105 }
  const html = render(SimulationResults, { run, stale: true, sectionRef: { current: null } })
  assert(html.includes('6.4 · Dot → Six')); assert(html.includes('Your draft has changed.'))
  assert(html.includes('110')); assert(html.includes('100–120')); assert(html.includes('50'))
  assert(html.includes('Both innings were simulated'))
})

test('scorecard contains batting, bowling and historical context', () => {
  const match = fixture()
  const html = render(Scorecard, { match, innings: regularInnings(match).map(buildInnings) })
  assert(html.startsWith('<details')); assert(html.includes('Full historical scorecard'))
  assert(html.includes('A historical batting')); assert(html.includes('Bowling against A'))
})

test('detail fetch shares in-flight work, encodes IDs and retries failures', async () => {
  const originalFetch = globalThis.fetch
  let calls = 0
  globalThis.fetch = async (path) => { calls++; assert.equal(path, '/v1/matches/a%2Fb'); return calls === 1 ? { ok: false, status: 503 } : { ok: true, json: async () => fixture() } }
  try {
    await assert.rejects(getMatchDetails('a/b'), /503/)
    const first = getMatchDetails('a/b'); assert.equal(getMatchDetails('a/b'), first)
    await first; await getMatchDetails('a/b'); assert.equal(calls, 2)
  } finally { globalThis.fetch = originalFetch }
})

test('simulation client posts the single-change request and surfaces validation errors', async () => {
  const originalFetch = globalThis.fetch
  const request = makeRequest('one', 0, { kind: 'bowler', overIndex: 0, player: 'B5' }, 20)
  globalThis.fetch = async (path, options) => {
    assert.equal(path, '/v1/simulations'); assert.equal(options.method, 'POST')
    assert.deepEqual(JSON.parse(options.body), request)
    return { ok: false, status: 422, json: async () => ({ detail: 'A bowler cannot bowl consecutive overs' }) }
  }
  try { await assert.rejects(runSimulation(request), /consecutive overs/) }
  finally { globalThis.fetch = originalFetch }
})
