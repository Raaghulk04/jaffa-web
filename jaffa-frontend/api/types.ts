export interface Wicket {
  kind: string;
  player_out: string;
  fielders?: { name: string; substitute?: boolean }[];
}

export interface Delivery {
  batter: string;
  non_striker: string;
  bowler: string;
  runs: { batter: number; extras?: number; total: number; non_boundary?: boolean };
  extras?: Record<string, number>;
  wickets?: Wicket[];
  replacements?: { match?: { in: string; out: string; team: string; reason?: string }[] };
}

export interface Innings {
  team: string;
  super_over?: boolean;
  target?: { runs: number; overs?: number };
  penalty_runs?: { pre?: number; post?: number };
  overs: { over: number; deliveries: Delivery[] }[];
}

export interface MatchDetails {
  match_id: string;
  info: {
    date: string;
    season?: string | number;
    venue?: string;
    overs?: number;
    teams: string[];
    players: Record<string, string[]>;
    toss?: { winner: string; decision: string };
    outcome?: { winner?: string; result?: string; method?: string; by?: Record<string, number>; eliminator?: string };
  };
  innings: Innings[];
}

export type RunOutcome = 0 | 1 | 2 | 3 | 4 | 6;
export type SimulationChange =
  | { type: 'delivery_runs'; delivery_index: number; runs: RunOutcome }
  | { type: 'delivery_wicket'; delivery_index: number; incoming_batter: string }
  | { type: 'next_over_bowler'; bowler: string };

export type PlannedChange = Exclude<SimulationChange, { type: 'next_over_bowler' }>
  | { type: 'next_over_bowler'; bowler: string; from_over: number };

export interface SimulationRequest {
  match_id: string;
  from_innings: 1 | 2;
  from_over?: number;
  num_sims: number;
  seed: number;
  change?: SimulationChange;
  changes?: PlannedChange[];
  compare_baseline?: boolean;
}

export interface HistoricalScorePoint {
  legal_balls: number;
  score: number;
}

export interface SimulatedScorePoint {
  legal_balls: number;
  median: number;
  p10: number;
  p90: number;
  samples: number;
  finished: number;
}

export interface ScoreProgression {
  innings: number;
  team: string;
  start_ball: number;
  change_ball: number | null;
  change_points?: number[];
  scheduled_balls: number;
  historical: HistoricalScorePoint[];
  simulated: SimulatedScorePoint[];
  incomplete_runs: number;
}

export interface SimulationResult {
  match_id: string;
  num_sims: number;
  actual_inn1: number;
  actual_winner: string;
  team1: string;
  team2: string;
  team2_win_prob: number;
  inn1_scores: number[];
  inn2_scores: number[];
  score_progression?: ScoreProgression[];
  elapsed_sec: number;
  change: SimulationChange | null;
  changes?: PlannedChange[] | null;
  change_report?: { change: PlannedChange; legal_ball: number; applied: number; unavailable: number; not_reached: number }[];
  player_summaries?: PlayerInningsSummary[];
  example_scorecard?: { run: number; innings: ExampleInnings[] };
  baseline?: { num_sims: number; inn1_scores: number[]; inn2_scores: number[]; team2_win_prob: number; elapsed_sec: number; checkpoint: SimulationResult['checkpoint'] } | null;
  checkpoint: {
    innings: number; delivery_index: number; score: number; wickets: number;
    legal_balls: number; striker: string; non_striker: string; next_bowler: string | null;
  };
}

export interface PlayerInningsSummary {
  innings: number;
  team: string;
  mean_team_score?: number;
  mean_extras?: number;
  batting: { name: string; historical_runs: number; mean_runs: number; p10: number; p90: number; batting_probability: number; mean_balls: number; fixed: boolean }[];
  bowling: { name: string; historical_wickets: number; historical_runs: number; mean_wickets: number; mean_runs: number; mean_balls: number; bowling_probability: number; economy: number | null }[];
}

export interface ExampleInnings {
  innings: number;
  team: string;
  score: number;
  wickets: number;
  legal_balls: number;
  extras: number;
  batting: { name: string; runs: number; balls: number; fours: number; sixes: number; appeared: boolean; dismissal: string }[];
  bowling: { name: string; balls: number; runs: number; wickets: number }[];
}
