import type { Match } from '../../api/matches'
import type { CSSProperties } from 'react'

export interface Team {
  code: string;
  name: string;
  color: string;
  background: string;
  accent: string;
  secondary: string;
}

const teams: Record<string, Team> = {
  'Chennai Super Kings': { code: 'CSK', name: 'Chennai Super Kings', color: '#493900', background: '#fcf7df', accent: '#f5ca32', secondary: '#dfa916' },
  'Mumbai Indians': { code: 'MI', name: 'Mumbai Indians', color: '#ffffff', background: '#edf3fb', accent: '#1259ac', secondary: '#c7a24a' },
  'Royal Challengers Bengaluru': { code: 'RCB', name: 'Royal Challengers Bengaluru', color: '#ffffff', background: '#fbefef', accent: '#bd2839', secondary: '#242429' },
  'Kolkata Knight Riders': { code: 'KKR', name: 'Kolkata Knight Riders', color: '#ffffff', background: '#f3eef8', accent: '#56347c', secondary: '#c7a24a' },
  'Rajasthan Royals': { code: 'RR', name: 'Rajasthan Royals', color: '#ffffff', background: '#fceff5', accent: '#bd246d', secondary: '#1654a0' },
  'Delhi Capitals': { code: 'DC', name: 'Delhi Capitals', color: '#ffffff', background: '#eef3fb', accent: '#2255a5', secondary: '#c42b3a' },
  'Punjab Kings': { code: 'PBKS', name: 'Punjab Kings', color: '#ffffff', background: '#fceff0', accent: '#bf2b3b', secondary: '#2455a4' },
  'Sunrisers Hyderabad': { code: 'SRH', name: 'Sunrisers Hyderabad', color: '#ffffff', background: '#fcf1e9', accent: '#c84710', secondary: '#29292c' },
  'Gujarat Titans': { code: 'GT', name: 'Gujarat Titans', color: '#ffffff', background: '#edf2f5', accent: '#213a55', secondary: '#c1a56b' },
  'Lucknow Super Giants': { code: 'LSG', name: 'Lucknow Super Giants', color: '#ffffff', background: '#edf4fc', accent: '#185db3', secondary: '#ed873c' },
  'Deccan Chargers': { code: 'DCH', name: 'Deccan Chargers', color: '#ffffff', background: '#edf1f6', accent: '#294969', secondary: '#b5beca' },
  'Pune Warriors': { code: 'PWI', name: 'Pune Warriors', color: '#ffffff', background: '#eaf5f5', accent: '#216c78', secondary: '#243b50' },
  'Kochi Tuskers Kerala': { code: 'KTK', name: 'Kochi Tuskers Kerala', color: '#ffffff', background: '#f5eef8', accent: '#733b85', secondary: '#df7c33' },
  'Gujarat Lions': { code: 'GL', name: 'Gujarat Lions', color: '#ffffff', background: '#fcf1e9', accent: '#bf4a0c', secondary: '#2475a5' },
  'Rising Pune Supergiant': { code: 'RPS', name: 'Rising Pune Supergiant', color: '#ffffff', background: '#f4eef8', accent: '#693c87', secondary: '#cf4d91' },
}

teams['Royal Challengers Bangalore'] = teams['Royal Challengers Bengaluru']!
teams['Delhi Daredevils'] = teams['Delhi Capitals']!
teams['Kings XI Punjab'] = teams['Punjab Kings']!
teams['Rising Pune Supergiants'] = teams['Rising Pune Supergiant']!

const extraAliases: Record<string, string> = {
  PBKS: 'KXIP', DC: 'DD', RPS: 'RPSG', DCH: 'Deccan',
}

export function getTeam(name: string): Team {
  return teams[name] ?? { code: name.split(' ').map((word) => word[0]).join('').slice(0, 4), name, color: '#ffffff', background: '#eef1ec', accent: '#52665a', secondary: '#aab7a2' }
}

export function teamStyle(team: Team): CSSProperties {
  return { '--team-color': team.color, '--team-background': team.background,
    '--team-accent': team.accent, '--team-secondary': team.secondary } as CSSProperties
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
