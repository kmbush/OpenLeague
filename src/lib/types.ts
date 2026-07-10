// ---------------------------------------------------------------------------
// Data model — mirrors the JSON files in /data (or /data/sample).
// These are the raw, hand-editable shapes. Derived stats live in stats.ts.
// ---------------------------------------------------------------------------

export interface Theme {
  /** Brand color: links, primary buttons, active nav. */
  primary: string
  /** Highlight color: trophies, champions, chart lines. */
  accent: string
  /** Warm secondary: last-place / Sacko, secondary marks. */
  secondary: string
}

export interface League {
  name: string
  founded_year: number
  city: string
  state: string
  /** Optional. When absent, the site renders the league name as styled text. */
  logo_url?: string | null
  /**
   * Whether fantasy team names are shown publicly. Defaults to true. When
   * false, team names are hidden on the site AND stripped from the build (for
   * leagues with team names they'd rather not publish).
   */
  show_team_names?: boolean
  /**
   * Optional browser-tab icon. When absent, the committed generic placeholder
   * (`/favicon.svg`) is used. Point this at your own icon (kept local, not in
   * the public repo) for a branded tab.
   */
  favicon_url?: string | null
  current_platform: string
  description: string
  theme: Theme
}

export type TimelineCategory =
  | 'platform'
  | 'rule'
  | 'milestone'
  | 'founding'
  | 'other'

export interface TimelineEvent {
  id: string
  year: number
  title: string
  description: string
  category: TimelineCategory
}

export type ManagerStatus = 'active' | 'retired'

/** Optional league role shown as a label on the roster. */
export type CommissionerRole = 'commissioner' | 'co-commissioner'

export interface Manager {
  id: string
  /** Public-facing name, e.g. "Dylan R." Rendered everywhere on the site. */
  display_name: string
  /** Admin-only. NEVER rendered in the public UI. */
  legal_name: string
  avatar_url?: string | null
  join_year: number
  /** null / absent means still active ("present"). */
  leave_year?: number | null
  status: ManagerStatus
  /**
   * Optional league role. Rendered as a label on the roster. Leave unset for
   * regular managers. One manager is typically the `commissioner`; any number
   * may be `co-commissioner`.
   */
  commissioner_role?: CommissionerRole
  /**
   * Whether this manager appears in the featured roster / P&L tables.
   * Defaults to true when absent. Set false for early-era "departed" managers
   * you want counted in all-time totals and the prize pool but kept out of the
   * detailed tables (matches the reference's curated-10 / all-time-16 split).
   */
  tracked?: boolean
}

/**
 * Payout structure for a season. Keys are finish positions ("1", "2", ...),
 * values are dollar payouts. A manager's winnings for a season are looked up
 * by their finish_position against this map.
 */
export type PayoutStructure = Record<string, number>

/**
 */
export interface Season {
  year: number
  platform: string
  buy_in: number
  payout_structure: PayoutStructure
  /**
   * Payout ($) to the season-long high scorer (most total points). The winner
   * is derived from the highest `points_for` that season, so only the amount is
   * stored. Omit/0 in years with no season high-scorer payout.
   */
  high_scorer_bonus?: number
  champion_manager_id: string
  last_place_manager_id: string
}

export interface SeasonResult {
  season_year: number
  manager_id: string
  finish_position: number
  wins: number
  losses: number
  /** Tie games (fantasy can tie). Optional; defaults to 0. */
  ties?: number
  points_for: number
  points_against: number
  /** Weeks this manager was (or tied for) the weekly high scorer that season. */
  high_weeks?: number
  /** Dollars won from weekly high-scorer payouts that season (handles ties). */
  weekly_bonus?: number
  /** The manager's fantasy team name that season. Optional; may be hidden. */
  team_name?: string
}

export interface LeagueData {
  league: League
  timeline_events: TimelineEvent[]
  managers: Manager[]
  seasons: Season[]
  season_results: SeasonResult[]
}
