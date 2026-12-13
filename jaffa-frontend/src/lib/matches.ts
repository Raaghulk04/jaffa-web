import type { Match } from '../../api/matches'

export interface Team {
  code: string;
  name: string;
  color: string;
  background: string;
}

const teams: Record<string, Team> = {
  'Chennai Super Kings': { code: 'CSK', name: 'Chennai Super Kings', color: '#796012', background: '#f7efcc' },
  'Mumbai Indians': { code: 'MI', name: 'Mumbai Indians', color: '#3260a3', background: '#e6edf8' },
  'Royal Challengers Bengaluru': { code: 'RCB', name: 'Royal Challengers Bengaluru', color: '#a34747', background: '#f6e5e3' },
  'Kolkata Knight Riders': { code: 'KKR', name: 'Kolkata Knight Riders', color: '#715184', background: '#eee7f3' },
  'Rajasthan Royals': { code: 'RR', name: 'Rajasthan Royals', color: '#a24a7c', background: '#f5e5ee' },
  'Delhi Capitals': { code: 'DC', name: 'Delhi Capitals', color: '#456ba7', background: '#e7edf8' },
  'Punjab Kings': { code: 'PBKS', name: 'Punjab Kings', color: '#b24d43', background: '#f8e7e1' },
  'Sunrisers Hyderabad': { code: 'SRH', name: 'Sunrisers Hyderabad', color: '#a5642d', background: '#f9ecdf' },
  'Gujarat Titans': { code: 'GT', name: 'Gujarat Titans', color: '#3c6274', background: '#e4edf0' },
  'Lucknow Super Giants': { code: 'LSG', name: 'Lucknow Super Giants', color: '#367c8a', background: '#e1f0f1' },
  'Deccan Chargers': { code: 'DCH', name: 'Deccan Chargers', color: '#72674a', background: '#efeadd' },
  'Pune Warriors': { code: 'PWI', name: 'Pune Warriors', color: '#3f8094', background: '#e2f0f4' },
  'Kochi Tuskers Kerala': { code: 'KTK', name: 'Kochi Tuskers Kerala', color: '#a56539', background: '#f6e9de' },
  'Gujarat Lions': { code: 'GL', name: 'Gujarat Lions', color: '#a5642d', background: '#f9ecdf' },
  'Rising Pune Supergiant': { code: 'RPS', name: 'Rising Pune Supergiant', color: '#715184', background: '#eee7f3' },
}

teams['Royal Challengers Bangalore'] = teams['Royal Challengers Bengaluru']!
teams['Delhi Daredevils'] = teams['Delhi Capitals']!
teams['Kings XI Punjab'] = teams['Punjab Kings']!
teams['Rising Pune Supergiants'] = teams['Rising Pune Supergiant']!

const extraAliases: Record<string, string> = {
  PBKS: 'KXIP', DC: 'DD', RPS: 'RPSG', DCH: 'Deccan',
}

export function getTeam(name: string): Team {
  return teams[name] ?? { code: name.split(' ').map((word) => word[0]).join('').slice(0, 4), name, color: '#52665a', background: '#e9eee7' }
}

export function normalize(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

const dateFormatter = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

export function formatDate(date: string) {
  return dateFormatter.format(new Date(`${date.slice(0, 10)}T00:00:00Z`))
}

export interface SearchableMatch {
  match: Match;
  team1: Team;
  team2: Team;
  searchText: string;
  dateLabel: string;
}

export function filterMatches(matches: SearchableMatch[], query: string, season = '', team = '') {
  const words = normalize(query).split(' ').filter(Boolean)
  return matches.filter((entry) => (!season || String(entry.match.season) === season)
    && (!team || entry.team1.code === team || entry.team2.code === team)
    && words.every((word) => entry.searchText.includes(word)))
}

export function prepareMatches(matches: Match[]): SearchableMatch[] {
  return matches.map((match) => {
    const team1 = getTeam(match.team1)
    const team2 = getTeam(match.team2)
    const dateLabel = formatDate(match.date)
    const aliases = Object.entries(teams).filter(([, team]) => team.code === team1.code || team.code === team2.code).map(([name]) => name)
    return { match, team1, team2, dateLabel, searchText: normalize([
      match.team1, match.team2, match.venue, match.season, match.date, dateLabel,
      team1.code, team2.code, extraAliases[team1.code] ?? '', extraAliases[team2.code] ?? '', ...aliases,
    ].join(' ')) }
  })
}
