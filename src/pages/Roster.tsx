import { useMemo, useState } from 'react'
import { StatusBadge } from '@/components/Badge'
import Trophy, { TrophyRow, HighScorerRow, HighScorerIcon } from '@/components/Trophy'
import { data } from '@/lib/data'
import { careerStats, type ManagerCareer } from '@/lib/stats'
import type { ManagerStatus } from '@/lib/types'
import './roster.css'

const EN_DASH = '–'

/** 1 -> "1st", 2 -> "2nd", 23 -> "23rd"; null -> em dash. */
function ordinal(n: number | null): string {
  if (n === null) return '—'
  const mod100 = n % 100
  const suffix =
    mod100 >= 11 && mod100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'
  return `${n}${suffix}`
}

/** 0.582 -> ".582"; a clean batting-average style ratio. */
function winPctLabel(pct: number): string {
  return pct.toFixed(3).replace(/^0/, '')
}

/** Win% color band: strong / even / losing. */
function winColor(pct: number): string {
  if (pct >= 0.55) return 'var(--profit)'
  if (pct >= 0.48) return 'var(--text-value)'
  return '#8a7a72'
}

// --- filters ---------------------------------------------------------------

type StatusFilter = 'all' | ManagerStatus

const FILTERS: { key: StatusFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'retired', label: 'Retired' },
]

const COMMISH_LABEL: Record<string, string> = {
  commissioner: 'Commissioner',
  'co-commissioner': 'Co-Commissioner',
}

// --- sortable columns ------------------------------------------------------

type SortDir = 'asc' | 'desc'

interface Col {
  key: string
  header: string
  numeric?: boolean
  sortable?: boolean
  sortValue?: (c: ManagerCareer) => string | number
}

const COLUMNS: Col[] = [
  { key: 'rank', header: '#' },
  { key: 'manager', header: 'Manager', sortable: true, sortValue: (c) => c.manager.display_name },
  { key: 'status', header: 'Status', sortable: true, sortValue: (c) => c.manager.status },
  { key: 'tenure', header: 'Tenure', sortable: true, sortValue: (c) => c.tenureStart },
  { key: 'seasons', header: 'Sea', numeric: true, sortable: true, sortValue: (c) => c.totalSeasons },
  { key: 'record', header: 'Career W–L', numeric: true, sortable: true, sortValue: (c) => c.winPct },
  { key: 'winPct', header: 'Win%', numeric: true, sortable: true, sortValue: (c) => c.winPct },
  { key: 'titles', header: 'Titles', numeric: true, sortable: true, sortValue: (c) => c.championships },
  { key: 'sackos', header: 'Sackos', numeric: true, sortable: true, sortValue: (c) => c.lastPlaces },
  {
    key: 'best',
    header: 'Best',
    numeric: true,
    sortable: true,
    sortValue: (c) => c.bestFinish ?? Number.POSITIVE_INFINITY,
  },
  {
    key: 'worst',
    header: 'Worst',
    numeric: true,
    sortable: true,
    sortValue: (c) => c.worstFinish ?? Number.NEGATIVE_INFINITY,
  },
]

function compare(a: string | number, b: string | number): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b
  return String(a).localeCompare(String(b), undefined, { numeric: true })
}

// --- leader cards ----------------------------------------------------------

interface Leader {
  label: string
  name: string
  detail: string
  big: string
}

/** Pick at most three all-time leaders from the tracked career set. */
function deriveLeaders(careers: ManagerCareer[]): Leader[] {
  if (careers.length === 0) return []
  const leaders: Leader[] = []

  const mostTitles = careers.reduce((a, b) => (b.championships > a.championships ? b : a))
  if (mostTitles.championships > 0) {
    leaders.push({
      label: 'Most Titles',
      name: mostTitles.manager.display_name,
      detail: `${mostTitles.championships} championships · ${mostTitles.wins}${EN_DASH}${mostTitles.losses} all-time`,
      big: String(mostTitles.championships),
    })
  }

  // Winningest needs a meaningful sample; fall back to the full set if needed.
  const eligible = careers.filter((c) => c.totalSeasons >= 3)
  const pool = eligible.length > 0 ? eligible : careers
  const winningest = pool.reduce((a, b) => (b.winPct > a.winPct ? b : a))
  leaders.push({
    label: 'Winningest',
    name: winningest.manager.display_name,
    detail: `${winningest.wins}${EN_DASH}${winningest.losses} all-time · ${winPctLabel(winningest.winPct)} win rate`,
    big: '%',
  })

  const mostSackos = careers.reduce((a, b) => (b.lastPlaces > a.lastPlaces ? b : a))
  if (mostSackos.lastPlaces > 0) {
    leaders.push({
      label: 'The Sacko King',
      name: mostSackos.manager.display_name,
      detail: `${mostSackos.lastPlaces} last-place finishes · still shows up`,
      big: String(mostSackos.lastPlaces),
    })
  }

  return leaders
}

// --- page ------------------------------------------------------------------

export default function Roster() {
  // Only featured (tracked) managers appear on the roster. Untracked early-era
  // managers still count toward all-time totals elsewhere, not here.
  const careers = useMemo(
    () => careerStats(data).filter((c) => c.manager.tracked !== false),
    [],
  )
  const leaders = useMemo(() => deriveLeaders(careers), [careers])

  // Sacko King(s): the manager(s) with the most last-place finishes.
  const maxSackos = careers.reduce((m, c) => Math.max(m, c.lastPlaces), 0)
  const isSackoKing = (c: ManagerCareer) => maxSackos > 0 && c.lastPlaces === maxSackos

  const [filter, setFilter] = useState<StatusFilter>('all')
  const [sort, setSort] = useState<{ key: string; dir: SortDir } | null>({
    key: 'titles',
    dir: 'desc',
  })

  const countFor = (key: StatusFilter) =>
    key === 'all' ? careers.length : careers.filter((c) => c.manager.status === key).length

  const rows = useMemo(() => {
    const filtered =
      filter === 'all' ? careers : careers.filter((c) => c.manager.status === filter)
    // Active managers always sort above retired; the selected column sorts
    // within each status group.
    const statusRank = (c: ManagerCareer) => (c.manager.status === 'active' ? 0 : 1)
    const col = sort ? COLUMNS.find((c) => c.key === sort.key) : undefined
    const factor = sort?.dir === 'asc' ? 1 : -1
    return filtered
      .map((row, i) => ({ row, i }))
      .sort((x, y) => {
        const s = statusRank(x.row) - statusRank(y.row)
        if (s !== 0) return s
        if (col?.sortValue) {
          const cmp = compare(col.sortValue(x.row), col.sortValue(y.row))
          if (cmp !== 0) return cmp * factor
        }
        return x.i - y.i
      })
      .map((d) => d.row)
  }, [careers, filter, sort])

  function toggleSort(key: string) {
    setSort((prev) => {
      if (!prev || prev.key !== key) return { key, dir: 'asc' }
      if (prev.dir === 'asc') return { key, dir: 'desc' }
      return null
    })
  }

  const foundedYear = data.league.founded_year

  return (
    <div className="roster rise">
      <header className="roster__head">
        <div className="kicker kicker--accent">// All-time roster</div>
        <div className="roster__head-row">
          <div>
            <h1 className="roster__title">The Managers</h1>
            <p className="roster__subtitle">
              {careers.length} managers on the board. Every win, title, and Sacko on
              record since {foundedYear}.
            </p>
          </div>
          <div className="roster__chips" role="group" aria-label="Filter by status">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                className={`chip${filter === f.key ? ' chip--active' : ''}`}
                aria-pressed={filter === f.key}
                onClick={() => setFilter(f.key)}
              >
                {f.label} {countFor(f.key)}
              </button>
            ))}
          </div>
        </div>
      </header>

      {leaders.length > 0 && (
        <section className="roster__leaders" aria-label="All-time leaders">
          {leaders.map((l) => (
            <article className="leader" key={l.label}>
              <div className="leader__ghost" aria-hidden="true">
                {l.big}
              </div>
              <div className="leader__label">{l.label}</div>
              <div className="leader__name">{l.name}</div>
              <div className="leader__detail">{l.detail}</div>
            </article>
          ))}
        </section>
      )}

      <section className="roster__panel-wrap">
        <div className="roster__panel">
          <table className="roster__table">
            <thead>
              <tr>
                {COLUMNS.map((col) => {
                  const active = sort?.key === col.key
                  const ariaSort = !col.sortable
                    ? undefined
                    : active
                      ? sort?.dir === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : 'none'
                  return (
                    <th
                      key={col.key}
                      scope="col"
                      aria-sort={ariaSort}
                      className={`${col.numeric ? 'is-numeric' : ''}${
                        col.sortable ? ' is-sortable' : ''
                      }`}
                      onClick={col.sortable ? () => toggleSort(col.key) : undefined}
                    >
                      {col.header}
                      {col.sortable && (
                        <span
                          className={`roster__caret${active ? ' is-active' : ''}`}
                          aria-hidden="true"
                        >
                          {active && sort?.dir === 'desc' ? '▾' : '▴'}
                        </span>
                      )}
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td className="roster__empty" colSpan={COLUMNS.length}>
                    No {filter === 'all' ? '' : `${filter} `}managers on record.
                  </td>
                </tr>
              ) : (
                rows.map((c, i) => (
                  <tr key={c.manager.id}>
                    <td className="roster__rank">{String(i + 1).padStart(2, '0')}</td>
                    <td>
                      <span className="roster__name">
                        <span className="roster__manager">{c.manager.display_name}</span>
                        {c.championships > 0 && (
                          <TrophyRow count={c.championships} size={13} />
                        )}
                        {c.highScorerTitles > 0 && (
                          <HighScorerRow count={c.highScorerTitles} size={13} />
                        )}
                        {isSackoKing(c) && (
                          <span
                            className="sacko-king"
                            title="Sacko King — most last-place finishes"
                          >
                            💩
                          </span>
                        )}
                        {c.manager.commissioner_role && (
                          <span
                            className={`commish commish--${
                              c.manager.commissioner_role === 'commissioner'
                                ? 'lead'
                                : 'co'
                            }`}
                          >
                            {COMMISH_LABEL[c.manager.commissioner_role]}
                          </span>
                        )}
                      </span>
                    </td>
                    <td>
                      <StatusBadge status={c.manager.status} />
                    </td>
                    <td className="roster__tenure">
                      {c.tenureStart}
                      {EN_DASH}
                      {c.tenureEnd ?? 'now'}
                    </td>
                    <td className="is-numeric roster__num">{c.totalSeasons}</td>
                    <td className="is-numeric roster__num">
                      {c.wins}
                      {EN_DASH}
                      {c.losses}
                      {c.ties > 0 ? `${EN_DASH}${c.ties}` : ''}
                    </td>
                    <td className="is-numeric roster__num" style={{ color: winColor(c.winPct) }}>
                      {winPctLabel(c.winPct)}
                    </td>
                    <td className="is-numeric">
                      <span
                        className="roster__titles"
                        style={{ color: c.championships > 0 ? 'var(--color-primary)' : '#3d4b47' }}
                      >
                        {c.championships}
                      </span>
                    </td>
                    <td className="is-numeric">
                      <span
                        className="roster__sackos"
                        style={{ color: c.lastPlaces > 0 ? 'var(--negative)' : '#3d4b47' }}
                      >
                        {c.lastPlaces}
                      </span>
                    </td>
                    <td className="is-numeric roster__num">{ordinal(c.bestFinish)}</td>
                    <td className="is-numeric roster__worst">{ordinal(c.worstFinish)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="roster__legend">
          <span className="roster__legend-item">
            <Trophy size={12} /> = championship
          </span>
          <span className="roster__legend-item">
            <HighScorerIcon size={12} /> = season high scorer
          </span>
          <span className="roster__legend-item">💩 = Sacko King (most last places)</span>
          <span>Best / Worst = final finish</span>
          <span>Sortable columns</span>
        </div>
      </section>
    </div>
  )
}
