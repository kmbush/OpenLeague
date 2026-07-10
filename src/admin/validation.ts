// ---------------------------------------------------------------------------
// Admin validation. Pure functions that return structured, field-keyed error
// maps so forms can render messages inline and gate saving. List validators
// return one Errors map per item, aligned by index with the input array.
// ---------------------------------------------------------------------------

import type {
  CommissionerRole,
  League,
  Manager,
  ManagerStatus,
  PayoutStructure,
  Season,
  SeasonResult,
  TimelineCategory,
  TimelineEvent,
} from '@/lib/types'

/** field -> human-readable message. An empty object means "valid". */
export type Errors = Record<string, string>

export const MANAGER_STATUSES: ManagerStatus[] = ['active', 'retired']

export const COMMISSIONER_ROLES: CommissionerRole[] = [
  'commissioner',
  'co-commissioner',
]

export const TIMELINE_CATEGORIES: TimelineCategory[] = [
  'platform',
  'rule',
  'milestone',
  'founding',
  'other',
]

/** Seasons are edited with payouts as ordered rows, then serialized to a map. */
export interface PayoutRow {
  pos: string
  amt: number
}

/** A Season while being edited: payout map flattened into editable rows. */
export interface EditableSeason
  extends Omit<Season, 'payout_structure'> {
  payouts: PayoutRow[]
}

/** Years must fall within this many years after the league's founding. */
const YEAR_SPAN = 100

// --- primitives ------------------------------------------------------------

export function hasErrors(e: Errors): boolean {
  return Object.keys(e).length > 0
}

export function anyErrors(list: Errors[]): boolean {
  return list.some(hasErrors)
}

/** How many item-level maps in a list carry at least one error. */
export function countIssues(list: Errors[]): number {
  return list.reduce((n, e) => n + (hasErrors(e) ? 1 : 0), 0)
}

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i

function isHex(v: string): boolean {
  return typeof v === 'string' && HEX.test(v.trim())
}

function isInt(n: number): boolean {
  return Number.isInteger(n)
}

function nonNeg(n: number): boolean {
  return typeof n === 'number' && Number.isFinite(n) && n >= 0
}

function filled(v: string): boolean {
  return typeof v === 'string' && v.trim().length > 0
}

/** Values that appear more than once in the list. */
function duplicates<T>(values: T[]): Set<T> {
  const seen = new Set<T>()
  const dup = new Set<T>()
  for (const v of values) {
    if (seen.has(v)) dup.add(v)
    else seen.add(v)
  }
  return dup
}

function yearBounds(league: League | null): { min: number; max: number } {
  const founded =
    league && isInt(league.founded_year) ? league.founded_year : 1900
  return { min: founded, max: founded + YEAR_SPAN }
}

// --- payout conversion (shared by editor + validator) ----------------------

export function fromPayoutRecord(record: PayoutStructure): PayoutRow[] {
  return Object.entries(record).map(([pos, amt]) => ({ pos, amt }))
}

export function toPayoutRecord(rows: PayoutRow[]): PayoutStructure {
  const record: PayoutStructure = {}
  for (const { pos, amt } of rows) {
    const key = pos.trim()
    if (key) record[key] = amt
  }
  return record
}

// --- league ----------------------------------------------------------------

export function validateLeague(league: League): Errors {
  const e: Errors = {}
  if (!filled(league.name)) e.name = 'League name is required.'
  if (!isInt(league.founded_year)) e.founded_year = 'Founded year must be a whole number.'
  else if (league.founded_year < 1900 || league.founded_year > 2100)
    e.founded_year = 'Founded year is out of range.'
  if (!filled(league.city)) e.city = 'City is required.'
  if (!filled(league.state)) e.state = 'State is required.'
  if (!filled(league.current_platform)) e.current_platform = 'Current platform is required.'
  if (!filled(league.description)) e.description = 'Description is required.'
  for (const key of ['primary', 'accent', 'secondary'] as const) {
    if (!isHex(league.theme[key]))
      e[`theme.${key}`] = 'Enter a valid hex color (#rgb or #rrggbb).'
  }
  return e
}

// --- managers --------------------------------------------------------------

export function validateManagers(
  managers: Manager[],
  league: League | null,
): Errors[] {
  const { min, max } = yearBounds(league)
  const dupIds = duplicates(managers.map((m) => m.id.trim()))
  const commissionerCount = managers.filter(
    (m) => m.commissioner_role === 'commissioner',
  ).length
  return managers.map((m) => {
    const e: Errors = {}
    if (!filled(m.id)) e.id = 'ID is required.'
    else if (dupIds.has(m.id.trim())) e.id = 'Duplicate manager ID.'
    if (!filled(m.display_name)) e.display_name = 'Display name is required.'
    if (!filled(m.legal_name)) e.legal_name = 'Legal name is required.'

    if (!isInt(m.join_year)) e.join_year = 'Join year must be a whole number.'
    else if (m.join_year < min || m.join_year > max)
      e.join_year = `Join year must be between ${min} and ${max}.`

    if (m.leave_year != null) {
      if (!isInt(m.leave_year)) e.leave_year = 'Leave year must be a whole number.'
      else if (m.leave_year > max) e.leave_year = `Leave year must be ≤ ${max}.`
      else if (isInt(m.join_year) && m.leave_year < m.join_year)
        e.leave_year = 'Leave year cannot precede join year.'
    }

    if (!MANAGER_STATUSES.includes(m.status)) e.status = 'Select a status.'

    if (
      m.commissioner_role != null &&
      !COMMISSIONER_ROLES.includes(m.commissioner_role)
    ) {
      e.commissioner_role = 'Invalid role.'
    } else if (m.commissioner_role === 'commissioner' && commissionerCount > 1) {
      e.commissioner_role = 'Only one manager can be the commissioner.'
    }
    return e
  })
}

// --- seasons ---------------------------------------------------------------

export function validateSeasons(
  seasons: EditableSeason[],
  managers: Manager[] | null,
  league: League | null,
): Errors[] {
  const { min, max } = yearBounds(league)
  const ids = managers ? new Set(managers.map((m) => m.id)) : null
  const dupYears = duplicates(seasons.map((s) => s.year))

  return seasons.map((s) => {
    const e: Errors = {}
    if (!isInt(s.year)) e.year = 'Year must be a whole number.'
    else if (s.year < min || s.year > max)
      e.year = `Year must be between ${min} and ${max}.`
    else if (dupYears.has(s.year)) e.year = 'Duplicate season year.'

    if (!filled(s.platform)) e.platform = 'Platform is required.'
    if (!nonNeg(s.buy_in)) e.buy_in = 'Buy-in must be a non-negative number.'

    const positions = s.payouts.map((p) => p.pos.trim())
    if (s.payouts.some((p) => !p.pos.trim()))
      e.payouts = 'Payout positions cannot be blank.'
    else if (duplicates(positions).size > 0)
      e.payouts = 'Payout positions must be unique.'
    else if (s.payouts.some((p) => !nonNeg(p.amt)))
      e.payouts = 'Payout amounts must be non-negative numbers.'

    const bonuses = s.bonuses ?? []
    if (bonuses.some((b) => !filled(b.label)))
      e.bonuses = 'Bonus labels cannot be blank.'
    else if (ids && bonuses.some((b) => !b.manager_id || !ids.has(b.manager_id)))
      e.bonuses = 'Each bonus needs a valid manager.'
    else if (bonuses.some((b) => !nonNeg(b.amount)))
      e.bonuses = 'Bonus amounts must be non-negative numbers.'

    if (!filled(s.champion_manager_id)) e.champion_manager_id = 'Select a champion.'
    else if (ids && !ids.has(s.champion_manager_id))
      e.champion_manager_id = 'References an unknown manager.'

    if (!filled(s.last_place_manager_id))
      e.last_place_manager_id = 'Select a last-place finisher.'
    else if (ids && !ids.has(s.last_place_manager_id))
      e.last_place_manager_id = 'References an unknown manager.'

    return e
  })
}

// --- season results --------------------------------------------------------

export function validateSeasonResults(
  results: SeasonResult[],
  managers: Manager[] | null,
  seasons: Season[] | null,
): Errors[] {
  const ids = managers ? new Set(managers.map((m) => m.id)) : null
  const years = seasons ? new Set(seasons.map((s) => s.year)) : null

  const countByYear = new Map<number, number>()
  for (const r of results)
    countByYear.set(r.season_year, (countByYear.get(r.season_year) ?? 0) + 1)

  const managerKey = (r: SeasonResult) => `${r.season_year}::${r.manager_id}`
  const finishKey = (r: SeasonResult) => `${r.season_year}::${r.finish_position}`
  const dupManager = duplicates(results.map(managerKey))
  const dupFinish = duplicates(results.map(finishKey))

  return results.map((r) => {
    const e: Errors = {}
    if (!isInt(r.season_year)) e.season_year = 'Select a season.'
    else if (years && !years.has(r.season_year))
      e.season_year = 'References an unknown season.'

    if (!filled(r.manager_id)) e.manager_id = 'Select a manager.'
    else if (ids && !ids.has(r.manager_id)) e.manager_id = 'References an unknown manager.'
    else if (dupManager.has(managerKey(r)))
      e.manager_id = 'Manager already has a result this season.'

    const participants = countByYear.get(r.season_year) ?? 0
    if (!isInt(r.finish_position)) e.finish_position = 'Finish must be a whole number.'
    else if (r.finish_position < 1) e.finish_position = 'Finish must be ≥ 1.'
    else if (participants > 0 && r.finish_position > participants)
      e.finish_position = `Finish must be ≤ ${participants} (season size).`
    else if (dupFinish.has(finishKey(r)))
      e.finish_position = 'Duplicate finish position this season.'

    if (!isInt(r.wins) || r.wins < 0) e.wins = 'Wins must be a whole number ≥ 0.'
    if (!isInt(r.losses) || r.losses < 0) e.losses = 'Losses must be a whole number ≥ 0.'
    if (r.ties != null && (!isInt(r.ties) || r.ties < 0))
      e.ties = 'Ties must be a whole number ≥ 0.'
    if (!nonNeg(r.points_for)) e.points_for = 'Points for must be ≥ 0.'
    if (!nonNeg(r.points_against)) e.points_against = 'Points against must be ≥ 0.'

    return e
  })
}

// --- timeline --------------------------------------------------------------

export function validateTimeline(
  events: TimelineEvent[],
  league: League | null,
): Errors[] {
  const { min, max } = yearBounds(league)
  const dupIds = duplicates(events.map((ev) => ev.id.trim()))
  return events.map((ev) => {
    const e: Errors = {}
    if (!filled(ev.id)) e.id = 'ID is required.'
    else if (dupIds.has(ev.id.trim())) e.id = 'Duplicate event ID.'
    if (!isInt(ev.year)) e.year = 'Year must be a whole number.'
    else if (ev.year < min || ev.year > max)
      e.year = `Year must be between ${min} and ${max}.`
    if (!filled(ev.title)) e.title = 'Title is required.'
    if (!filled(ev.description)) e.description = 'Description is required.'
    if (!TIMELINE_CATEGORIES.includes(ev.category)) e.category = 'Select a category.'
    return e
  })
}
