import type { MatchDetails } from './types'
import { apiUrl } from './config'

export interface Match {
  match_id: string;
  date: string;
  season: string;
  venue: string;
  team1: string;
  team2: string;
  post_impact_rule: number;
  winner: string | null;
}

interface MatchesResponse {
  total: number;
  matches: Match[];
}

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(apiUrl(path));
  if (!response.ok) throw new Error(`Could not load matches (${response.status}).`);
  return response.json();
}

export function getMatches(limit = 100, offset = 0): Promise<MatchesResponse> {
  const params = new URLSearchParams({ limit: String(limit), offset: String(offset) });
  return getJson(`/v1/matches?${params}`);
}

// Share requests and results across navigation and React StrictMode.
// Failed requests are evicted so Retry can make a fresh attempt.
let indexRequest: Promise<Match[]> | undefined;

export function getMatchIndex(): Promise<Match[]> {
  indexRequest ??= getJson<{ matches: Match[] }>('/v1/match-index')
    .then(({ matches }) => matches)
    .catch((error: unknown) => {
      indexRequest = undefined;
      throw error;
    });
  return indexRequest;
}

export const getMatch = getMatches;

// Bound delivery-data memory while sharing requests during navigation/StrictMode.
const detailRequests = new Map<string, Promise<MatchDetails>>();

export function getMatchDetails(matchId: string): Promise<MatchDetails> {
  const cached = detailRequests.get(matchId);
  if (cached) return cached;
  const request = getJson<MatchDetails>(`/v1/matches/${encodeURIComponent(matchId)}`)
    .catch((error: unknown) => {
      if (detailRequests.get(matchId) === request) detailRequests.delete(matchId);
      throw error;
    });
  detailRequests.set(matchId, request);
  if (detailRequests.size > 3) detailRequests.delete(detailRequests.keys().next().value!);
  return request;
}
