import { data, getManagerName } from '@/lib/data'
import {
  championLeaderboard,
  sackoLeaderboard,
  type LeaderboardEntry,
} from '@/lib/stats'
import type { Season } from '@/lib/types'
import './history.css'

// --- team names for plaque subtitles (from season_results.team_name) --------
// The league can hide team names entirely via league.show_team_names = false
// (also stripped from the bundle at build time when hidden).
const showTeams = data.league.show_team_names !== false
const teamByKey = new Map<string, string>(
  data.season_results
    .filter((r) => r.team_name)
    .map((r) => [`${r.season_year}::${r.manager_id}`, r.team_name as string]),
)

/** Team name a manager ran in a given season, or "" (or when hidden). */
function teamFor(year: number, managerId: string): string {
  if (!showTeams) return ''
  return teamByKey.get(`${year}::${managerId}`) ?? ''
}

// --- formatting helpers ----------------------------------------------------

/** 1 -> "1st", 2 -> "2nd", 3 -> "3rd". */
function ordinal(n: number): string {
  const mod100 = n % 100
  const suffix =
    mod100 >= 11 && mod100 <= 13
      ? 'th'
      : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')
  return `${n}${suffix}`
}

/** Total dollars distributed for a season: finish payouts + high-scorer bonuses. */
function poolOf(season: Season, weekly: number): number {
  const finishes = Object.values(season.payout_structure).reduce((s, v) => s + v, 0)
  return finishes + (season.high_scorer_bonus ?? 0) + weekly
}

/** "1st $460 · 2nd $240 · Weekly HS $700 · Season HS $140" — finishes, then bonuses. */
function payoutBreakdown(season: Season, weekly: number): string {
  const parts = Object.entries(season.payout_structure)
    .map(([pos, amt]) => ({ pos: Number(pos), amt }))
    .sort((a, b) => a.pos - b.pos)
    .map((e) => `${ordinal(e.pos)} $${e.amt.toLocaleString()}`)
  if (weekly > 0) parts.push(`Weekly HS $${weekly.toLocaleString()}`)
  if (season.high_scorer_bonus) parts.push(`Season HS $${season.high_scorer_bonus.toLocaleString()}`)
  return parts.join(' · ')
}

/** Platform chip tone: Sleeper reads cyan, everything else neutral. */
function platformTone(platform: string): 'cyan' | 'neutral' {
  return platform.toLowerCase() === 'sleeper' ? 'cyan' : 'neutral'
}

// --- icons -----------------------------------------------------------------

function TrophyIcon({ size = 12, className }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" className={className}>
      <path d="M6 3h12v2h3v3a4 4 0 0 1-4 4h-.5a6 6 0 0 1-3.5 3.3V19h3.5v2H7.5v-2H11v-3.7A6 6 0 0 1 7.5 12H7a4 4 0 0 1-4-4V5h3V3zm0 4H5v1a2 2 0 0 0 1 1.72V7zm12 0v2.72A2 2 0 0 0 19 8V7h-1z" />
    </svg>
  )
}

// --- leaderboard chips -----------------------------------------------------

function Leaders({ entries, tone }: { entries: LeaderboardEntry[]; tone: 'champ' | 'sacko' }) {
  return (
    <div className="wall__leaders">
      {entries.map((e) => (
        <span key={e.manager.id} className={`chip chip--${tone}`}>
          <span className="chip__count">{e.count}×</span>
          <span className="chip__name">{e.manager.display_name}</span>
        </span>
      ))}
    </div>
  )
}

// --- year plaques ----------------------------------------------------------

function Plaque({
  year,
  name,
  team,
  tone,
}: {
  year: number
  name: string
  team: string
  tone: 'champ' | 'sacko'
}) {
  return (
    <div className={`plaque plaque--${tone}`}>
      <div className="plaque__top">
        <span className="plaque__year">{year}</span>
        {tone === 'champ' ? (
          <TrophyIcon size={12} className="plaque__mark" />
        ) : (
          <span className="plaque__tag">LAST</span>
        )}
      </div>
      <div className="plaque__name">{name}</div>
      {team && <div className="plaque__team">{team}</div>}
    </div>
  )
}

/** The Sacko's trophy: an oversized porcelain throne, tilted, in sacko red. */
function SackoToilet() {
  return (
    <div className="sacko-toilet" aria-hidden="true">
      <svg viewBox="0 0 120 120" width="120" height="120" fill="currentColor">
        {/* tank */}
        <rect x="30" y="8" width="60" height="8" rx="4" fillOpacity="0.9" />
        <rect x="34" y="14" width="52" height="27" rx="7" fillOpacity="0.9" />
        {/* flush handle */}
        <rect x="29" y="19" width="7" height="4" rx="2" fillOpacity="0.9" />
        {/* bowl body */}
        <path d="M34 62 C34 88 46 106 60 106 C74 106 86 88 86 62 Z" />
        {/* base / foot */}
        <path d="M48 102 H72 L78 118 H42 Z" />
        {/* seat */}
        <ellipse cx="60" cy="60" rx="41" ry="17" />
        {/* seat opening */}
        <ellipse cx="60" cy="60" rx="26" ry="10" fill="rgba(0,0,0,0.34)" />
      </svg>
    </div>
  )
}

export default function History() {
  const champions = championLeaderboard(data)
  const sackos = sackoLeaderboard(data)
  const seasonsAsc = data.seasons // sorted ascending by data.ts
  const seasonsDesc = [...data.seasons].sort((a, b) => b.year - a.year)
  const platformCount = new Set(data.seasons.map((s) => s.platform)).size

  // Weekly high-scorer dollars per season (stored on results).
  const weeklyByYear = new Map<number, number>()
  for (const r of data.season_results) {
    if (r.weekly_bonus) weeklyByYear.set(r.season_year, (weeklyByYear.get(r.season_year) ?? 0) + r.weekly_bonus)
  }
  const hasSeasons = seasonsAsc.length > 0

  return (
    <div className="history rise">
      <header className="history__head">
        <div className="kicker kicker--accent">// League history</div>
        <h1>Glory &amp; Infamy</h1>
        <p className="history__subtitle">
          Every banner raised and every Sacko earned. {seasonsAsc.length} seasons on the wall
          — one you want your name on, one you don&rsquo;t.
        </p>
      </header>

      {!hasSeasons ? (
        <p className="history__empty">
          No seasons on the wall yet. Play a season and someone gets a banner — someone gets the Sacko.
        </p>
      ) : (
        <>
          <section className="walls">
            {/* CHAMPION WALL */}
            <div className="wall wall--champ">
              <div className="wall__texture" aria-hidden="true" />
              <div className="wall__head">
                <div className="wall__title">
                  <TrophyIcon size={22} className="wall__icon" />
                  <h2>Champion Wall</h2>
                  <span className="wall__sub">
                    {champions.length} champions · {seasonsAsc.length} banners
                  </span>
                </div>
                <Leaders entries={champions} tone="champ" />
              </div>
              <div className="wall__grid">
                {seasonsAsc.map((s) => {
                  const name = getManagerName(s.champion_manager_id)
                  return (
                    <Plaque
                      key={s.year}
                      year={s.year}
                      name={name}
                      team={teamFor(s.year, s.champion_manager_id)}
                      tone="champ"
                    />
                  )
                })}
              </div>
            </div>

            {/* SACKO WALL */}
            <div className="wall wall--sacko">
              <div className="wall__texture" aria-hidden="true" />
              <div className="wall__head">
                <div className="wall__title">
                  <span className="wall__badge">L</span>
                  <h2>Sacko Wall</h2>
                  <span className="wall__sub">the wall nobody wants</span>
                </div>
                <Leaders entries={sackos} tone="sacko" />
              </div>
              <div className="wall__grid">
                {seasonsAsc.map((s) => {
                  const name = getManagerName(s.last_place_manager_id)
                  return (
                    <Plaque
                      key={s.year}
                      year={s.year}
                      name={name}
                      team={teamFor(s.year, s.last_place_manager_id)}
                      tone="sacko"
                    />
                  )
                })}
              </div>
              <SackoToilet />
            </div>
          </section>

          <section className="history__table-section">
            <div className="history__section-head">
              <h2>Season by Season</h2>
              <span className="history__section-sub">
                {seasonsAsc.length} seasons · {platformCount}{' '}
                {platformCount === 1 ? 'platform' : 'platforms'}
              </span>
            </div>
            <div className="table-wrap season-wrap">
              <table className="data-table season-table">
                <thead>
                  <tr>
                    <th>Season</th>
                    <th>Champion</th>
                    <th>Sacko</th>
                    <th>Platform</th>
                    <th className="is-numeric">Buy-in</th>
                    <th className="is-numeric">Pool</th>
                    <th>Payout breakdown</th>
                  </tr>
                </thead>
                <tbody>
                  {seasonsDesc.map((s) => {
                    const champ = getManagerName(s.champion_manager_id)
                    const sacko = getManagerName(s.last_place_manager_id)
                    return (
                      <tr key={s.year}>
                        <td className="season-table__year">{s.year}</td>
                        <td>
                          <span className="season-table__champ">
                            <TrophyIcon size={12} className="season-table__trophy" />
                            {champ}
                          </span>
                        </td>
                        <td className="season-table__sacko">{sacko}</td>
                        <td>
                          <span className={`plat-pill plat-pill--${platformTone(s.platform)}`}>
                            {s.platform}
                          </span>
                        </td>
                        <td className="is-numeric">${s.buy_in}</td>
                        <td className="is-numeric season-table__pool">
                          ${poolOf(s, weeklyByYear.get(s.year) ?? 0).toLocaleString()}
                        </td>
                        <td className="season-table__payout">
                          {payoutBreakdown(s, weeklyByYear.get(s.year) ?? 0)}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  )
}
