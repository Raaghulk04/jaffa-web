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

export interface SimulationRequest {
  match_id: string;
  from_innings: 1 | 2;
  from_over?: number;
  num_sims: number;
  seed: number;
  change: SimulationChange;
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
  elapsed_sec: number;
  change: SimulationChange;
  checkpoint: {
    innings: number; delivery_index: number; score: number; wickets: number;
    legal_balls: number; striker: string; non_striker: string; next_bowler: string | null;
  };
}
