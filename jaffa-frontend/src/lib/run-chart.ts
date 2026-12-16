import type { ScoreProgression } from '../../api/types'

function niceStep(value: number) {
  const magnitude = 10 ** Math.floor(Math.log10(Math.max(value, .1)))
  return ([1, 2, 5, 10].find((step) => step * magnitude >= value) ?? 10) * magnitude
}

export function runChartGeometry(graph: ScoreProgression) {
  const width = 760, height = 300
  const left = 48, right = width - 18, top = 30, bottom = height - 36
  const maxBall = Math.max(6, Math.ceil(Math.max(...graph.historical.map((point) => point.legal_balls), ...graph.simulated.map((point) => point.legal_balls), ...(graph.change_points ?? []), 0) / 6) * 6)
  const maxScore = Math.max(10, ...graph.historical.map((point) => point.score), ...graph.simulated.map((point) => point.p90))
  const yStep = niceStep(maxScore / 5)
  const yMax = Math.ceil(maxScore / yStep) * yStep
  const xStep = niceStep(maxBall / 6 / 4) * 6
  const x = (balls: number) => left + balls / maxBall * (right - left)
  const y = (score: number) => bottom - score / yMax * (bottom - top)
  const path = (points: { ball: number; score: number }[]) => points.map((point, index) => `${index ? 'L' : 'M'}${x(point.ball).toFixed(2)},${y(point.score).toFixed(2)}`).join(' ')
  const historical = path(graph.historical.map((point) => ({ ball: point.legal_balls, score: point.score })))
  const median = path(graph.simulated.map((point) => ({ ball: point.legal_balls, score: point.median })))
  const lower = graph.simulated.map((point) => ({ ball: point.legal_balls, score: point.p10 }))
  const upper = [...graph.simulated].reverse().map((point) => ({ ball: point.legal_balls, score: point.p90 }))
  const band = graph.simulated.length ? `${path([...lower, ...upper])} Z` : ''
  return { width, height, left, right, top, bottom, maxBall, x, y, historical, median, band,
    xTicks: Array.from({ length: Math.floor(maxBall / xStep) + 1 }, (_, i) => i * xStep),
    yTicks: Array.from({ length: Math.round(yMax / yStep) + 1 }, (_, i) => i * yStep) }
}

export function historicalAtBall(graph: ScoreProgression, ball: number, sharedScore?: number) {
  // Extras can create two historical scores at the same legal-ball coordinate.
  // Before the branch, compare the same retained event rather than a later extra.
  const shared = ball < graph.start_ball && sharedScore !== undefined
    ? graph.historical.find((entry) => entry.legal_balls === ball && entry.score === sharedScore) : undefined
  const point = shared ?? graph.historical.findLast((entry) => entry.legal_balls === ball)
  if (point) return { ...point, ended: false }
  const last = graph.historical.at(-1)
  return last && ball > last.legal_balls ? { ...last, ended: true } : null
}

export function nearestRunPoint(graph: ScoreProgression, ball: number) {
  let nearest = 0
  graph.simulated.forEach((point, index) => {
    if (Math.abs(point.legal_balls - ball) <= Math.abs(graph.simulated[nearest]!.legal_balls - ball)) nearest = index
  })
  return nearest
}

export const formatRuns = (score: number) => Number.isInteger(score) ? String(score) : score.toFixed(1)
