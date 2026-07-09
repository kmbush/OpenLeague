// ---------------------------------------------------------------------------
// Data loading + normalization. Reads the raw JSON for the active data dir
// (via the `@data` alias) and exposes a single typed, sorted `data` object
// plus a couple of manager lookups. Nothing here should throw on empty arrays.
// ---------------------------------------------------------------------------

import league from '@data/league.json'
// Public managers list with admin-only `legal_name` blanked at build time.
// (The admin UI reads real legal names from disk via the dev-only API.)
import managers from 'virtual:openleague/public-managers'
import seasons from '@data/seasons.json'
// Public results with `team_name` blanked at build time when the league hides
// team names. (The admin reads real team names from disk via the dev-only API.)
import seasonResults from 'virtual:openleague/public-season-results'
import timelineEvents from '@data/timeline_events.json'

import type {
  League,
  LeagueData,
  Manager,
  Season,
  SeasonResult,
  TimelineEvent,
} from './types'

// Injected by Vite's `define`. True when building against the real league data.
declare const __USE_REAL_DATA__: boolean
export const usingRealData = __USE_REAL_DATA__

export const data: LeagueData = {
  league: league as League,
  managers: managers as Manager[],
  seasons: [...(seasons as Season[])].sort((a, b) => a.year - b.year),
  season_results: seasonResults as SeasonResult[],
  timeline_events: [...(timelineEvents as TimelineEvent[])].sort(
    (a, b) => a.year - b.year,
  ),
}

/** Manager lookup by id. */
export const managerById: Map<string, Manager> = new Map(
  data.managers.map((m) => [m.id, m]),
)

/** Display name for a manager id, or a safe fallback for unknown ids. */
export function getManagerName(id: string): string {
  return managerById.get(id)?.display_name ?? 'Unknown'
}
