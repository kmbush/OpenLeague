// ---------------------------------------------------------------------------
// Derived statistics. Everything the pages display is computed here from the
// raw `LeagueData` — nothing is hardcoded. Aggregations build intermediate
// Maps for O(n) passes, and every division is guarded.
// ---------------------------------------------------------------------------

import type { LeagueData, Manager, Season, SeasonResult } from './types'

// --- shared shapes ---------------------------------------------------------

export interface ManagerCareer {
  manager: Manager
  totalSeasons: number
  wins: number
  losses: number
  ties: number
  winPct: number
  pointsFor: number
  pointsAgainst: number
  championships: number
  lastPlaces: number
  bestFinish: number | null
  worstFinish: number | null
  tenureStart: number
  tenureEnd: number | null
}

export interface ManagerFinance {
  manager: Manager
  totalBuyIns: number
  totalWinnings: number
  net: number
  roi: number
}

export interface LeagueSummary {
  currentSeasonNumber: number
  latestSeasonYear: number | null
  activeMemberCount: number
  allTimeMemberCount: number
  currentBuyIn: number
  totalPrizeDistributed: number
  currentPlatform: string
}

export interface LeaderboardEntry {
  manager: Manager
  count: number
  years: number[]
}

export interface BuyInPoint {
  year: number
  buyIn: number
}

export interface PrizePoolPoint {
  year: number
  seasonTotal: number
  cumulative: number
}

// --- small helpers ---------------------------------------------------------

/** Sum of a season's finish-position payouts. */
function finishPayoutTotal(season: Season): number {
  return Object.values(season.payout_structure).reduce((sum, v) => sum + v, 0)
}

/** Sum of a season's custom bonus payouts (high scorer, etc.). */
export function bonusTotal(season: Season): number {
  return (season.bonuses ?? []).reduce((sum, b) => sum + b.amount, 0)
}

/** Total money paid out in a season: finish payouts + bonuses. */
function payoutTotal(season: Season): number {
  return finishPayoutTotal(season) + bonusTotal(season)
}

/** Latest (highest-year) season, or undefined when there are none. */
function latestSeason(data: LeagueData): Season | undefined {
  return data.seasons.reduce<Season | undefined>(
    (latest, s) => (!latest || s.year > latest.year ? s : latest),
    undefined,
  )
}

// --- 1. season winnings ----------------------------------------------------

/** Dollar payout for a given finish position in a season (0 if unlisted). */
export function seasonWinnings(season: Season, finishPosition: number): number {
  return season.payout_structure[String(finishPosition)] ?? 0
}

// --- 2. career stats -------------------------------------------------------

export function careerStats(data: LeagueData): ManagerCareer[] {
  const resultsByManager = new Map<string, SeasonResult[]>()
  for (const r of data.season_results) {
    if (!resultsByManager.has(r.manager_id)) resultsByManager.set(r.manager_id, [])
    resultsByManager.get(r.manager_id)!.push(r)
  }

  const champsByManager = new Map<string, number>()
  const sackosByManager = new Map<string, number>()
  for (const s of data.seasons) {
    champsByManager.set(
      s.champion_manager_id,
      (champsByManager.get(s.champion_manager_id) ?? 0) + 1,
    )
    sackosByManager.set(
      s.last_place_manager_id,
      (sackosByManager.get(s.last_place_manager_id) ?? 0) + 1,
    )
  }

  const careers = data.managers.map((manager): ManagerCareer => {
    const results = resultsByManager.get(manager.id) ?? []
    let wins = 0
    let losses = 0
    let ties = 0
    let pointsFor = 0
    let pointsAgainst = 0
    let bestFinish: number | null = null
    let worstFinish: number | null = null
    for (const r of results) {
      wins += r.wins
      losses += r.losses
      ties += r.ties ?? 0
      pointsFor += r.points_for
      pointsAgainst += r.points_against
      bestFinish = bestFinish === null ? r.finish_position : Math.min(bestFinish, r.finish_position)
      worstFinish = worstFinish === null ? r.finish_position : Math.max(worstFinish, r.finish_position)
    }
    // Ties count as half a win, standard fantasy convention.
    const games = wins + losses + ties
    return {
      manager,
      totalSeasons: results.length,
      wins,
      losses,
      ties,
      winPct: games > 0 ? (wins + ties * 0.5) / games : 0,
      pointsFor,
      pointsAgainst,
      championships: champsByManager.get(manager.id) ?? 0,
      lastPlaces: sackosByManager.get(manager.id) ?? 0,
      bestFinish,
      worstFinish,
      tenureStart: manager.join_year,
      tenureEnd: manager.leave_year ?? null,
    }
  })

  return careers.sort(
    (a, b) => b.championships - a.championships || b.winPct - a.winPct,
  )
}

// --- 3. finances -----------------------------------------------------------

export function managerFinances(data: LeagueData): ManagerFinance[] {
  const seasonByYear = new Map<number, Season>(
    data.seasons.map((s) => [s.year, s]),
  )

  const buyInsByManager = new Map<string, number>()
  const winningsByManager = new Map<string, number>()
  for (const r of data.season_results) {
    const season = seasonByYear.get(r.season_year)
    if (!season) continue
    buyInsByManager.set(
      r.manager_id,
      (buyInsByManager.get(r.manager_id) ?? 0) + season.buy_in,
    )
    winningsByManager.set(
      r.manager_id,
      (winningsByManager.get(r.manager_id) ?? 0) +
        seasonWinnings(season, r.finish_position),
    )
  }

  // Custom bonuses (high scorer, etc.) count toward the winner's winnings.
  for (const season of data.seasons) {
    for (const bonus of season.bonuses ?? []) {
      winningsByManager.set(
        bonus.manager_id,
        (winningsByManager.get(bonus.manager_id) ?? 0) + bonus.amount,
      )
    }
  }

  const finances = data.managers.map((manager): ManagerFinance => {
    const totalBuyIns = buyInsByManager.get(manager.id) ?? 0
    const totalWinnings = winningsByManager.get(manager.id) ?? 0
    const net = totalWinnings - totalBuyIns
    return {
      manager,
      totalBuyIns,
      totalWinnings,
      net,
      roi: totalBuyIns > 0 ? net / totalBuyIns : 0,
    }
  })

  return finances.sort((a, b) => b.net - a.net)
}

// --- 4. league summary -----------------------------------------------------

export function leagueSummary(data: LeagueData): LeagueSummary {
  const latest = latestSeason(data)
  const foundedYear = data.league.founded_year
  const currentYear = latest?.year ?? foundedYear

  return {
    currentSeasonNumber: currentYear - foundedYear + 1,
    latestSeasonYear: latest?.year ?? null,
    activeMemberCount: data.managers.filter((m) => m.status === 'active').length,
    allTimeMemberCount: data.managers.length,
    currentBuyIn: latest?.buy_in ?? 0,
    totalPrizeDistributed: data.seasons.reduce((sum, s) => sum + payoutTotal(s), 0),
    currentPlatform: data.league.current_platform,
  }
}

export interface HouseRake {
  /** Total buy-ins collected across all seasons (buy_in × participants). */
  collected: number
  /** Total prize money paid out across all seasons. */
  distributed: number
  /** collected − distributed. 0 means every dollar was paid back out. */
  rake: number
}

/**
 * Money the league kept vs. paid out. Derived from each season's buy-in ×
 * participant count minus its payout structure — so if a payout doesn't sum to
 * the pool collected, the difference shows up here instead of silently vanishing.
 */
export function houseRake(data: LeagueData): HouseRake {
  const sizeByYear = leagueSizeByYear(data)
  let collected = 0
  let distributed = 0
  for (const s of data.seasons) {
    collected += s.buy_in * (sizeByYear.get(s.year) ?? 0)
    distributed += payoutTotal(s)
  }
  return { collected, distributed, rake: collected - distributed }
}

// --- 5. champion / sacko leaderboards --------------------------------------

/** Build a leaderboard from a per-season manager-id selector. */
function buildLeaderboard(
  data: LeagueData,
  selectId: (season: Season) => string,
): LeaderboardEntry[] {
  const counts = new Map<string, number[]>()
  for (const s of data.seasons) {
    const id = selectId(s)
    if (!counts.has(id)) counts.set(id, [])
    counts.get(id)!.push(s.year)
  }

  const entries: LeaderboardEntry[] = []
  for (const [id, years] of counts) {
    const manager = data.managers.find((m) => m.id === id)
    if (!manager) continue
    entries.push({ manager, count: years.length, years: [...years].sort((a, b) => a - b) })
  }
  return entries.sort((a, b) => b.count - a.count)
}

export function championLeaderboard(data: LeagueData): LeaderboardEntry[] {
  return buildLeaderboard(data, (s) => s.champion_manager_id)
}

export function sackoLeaderboard(data: LeagueData): LeaderboardEntry[] {
  return buildLeaderboard(data, (s) => s.last_place_manager_id)
}

// --- 6. buy-in growth ------------------------------------------------------

export function buyInByYear(data: LeagueData): BuyInPoint[] {
  return data.seasons
    .map((s) => ({ year: s.year, buyIn: s.buy_in }))
    .sort((a, b) => a.year - b.year)
}

// --- 7. cumulative prize pool ----------------------------------------------

export function cumulativePrizePool(data: LeagueData): PrizePoolPoint[] {
  const ordered = [...data.seasons].sort((a, b) => a.year - b.year)
  let cumulative = 0
  return ordered.map((s) => {
    const seasonTotal = payoutTotal(s)
    cumulative += seasonTotal
    return { year: s.year, seasonTotal, cumulative }
  })
}

// --- 8. per-season helpers -------------------------------------------------

export function seasonParticipants(data: LeagueData, year: number): SeasonResult[] {
  return data.season_results
    .filter((r) => r.season_year === year)
    .sort((a, b) => a.finish_position - b.finish_position)
}

export function leagueSizeByYear(data: LeagueData): Map<number, number> {
  const sizes = new Map<number, number>()
  for (const r of data.season_results) {
    sizes.set(r.season_year, (sizes.get(r.season_year) ?? 0) + 1)
  }
  return sizes
}
