import { useMemo, useState } from 'react'
import { PageHeader } from '@/components/Card'
import type { SeasonResult } from '@/lib/types'
import { useEntity, useReadEntity } from './useEntity'
import { CellError, LoadGate, SaveBar, numValue, parseNum } from './components'
import { anyErrors, countIssues, validateSeasonResults } from './validation'

function blankResult(year: number): SeasonResult {
  return {
    season_year: year,
    manager_id: '',
    finish_position: NaN,
    wins: NaN,
    losses: NaN,
    points_for: NaN,
    points_against: NaN,
  }
}

export default function SeasonResultsEditor() {
  const editor = useEntity('season_results')
  const managers = useReadEntity('managers')
  const seasons = useReadEntity('seasons')
  const { draft, setDraft } = editor
  const [year, setYear] = useState<number | null>(null)

  // Prefer explicit season years; fall back to whatever appears in results.
  const years = useMemo(() => {
    const set = new Set<number>()
    ;(seasons ?? []).forEach((s) => set.add(s.year))
    ;(draft ?? []).forEach((r) => set.add(r.season_year))
    return [...set].filter(Number.isFinite).sort((a, b) => a - b)
  }, [seasons, draft])

  const gate = LoadGate(editor)
  if (gate || !draft) return <>{gate}</>

  const activeYear = year ?? years[years.length - 1] ?? NaN
  const errors = validateSeasonResults(draft, managers, seasons)

  // Row indices belonging to the active season, preserving original positions.
  const visible = draft
    .map((r, index) => ({ r, index }))
    .filter((x) => x.r.season_year === activeYear)

  const hiddenIssues = countIssues(
    draft.map((r, i) => (r.season_year === activeYear ? {} : errors[i])),
  )

  const patch = (i: number, p: Partial<SeasonResult>) =>
    setDraft((list) => list.map((r, idx) => (idx === i ? { ...r, ...p } : r)))
  const remove = (i: number) => setDraft((list) => list.filter((_, idx) => idx !== i))
  const add = () =>
    setDraft((list) => [...list, blankResult(Number.isFinite(activeYear) ? activeYear : NaN)])

  return (
    <>
      <PageHeader
        eyebrow="Admin"
        title="Season results"
        subtitle="Standings per manager per season. Edit one season at a time."
      />

      <div className="admin-toolbar">
        <label className="admin-label" htmlFor="sr-year">
          Season
        </label>
        <select
          id="sr-year"
          className="admin-input admin-input--year"
          value={Number.isFinite(activeYear) ? activeYear : ''}
          onChange={(e) => setYear(Number(e.target.value))}
        >
          {years.length === 0 && <option value="">—</option>}
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
        <span className="admin-muted">{visible.length} result(s)</span>
      </div>

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Manager</th>
              <th>Finish</th>
              <th>Wins</th>
              <th>Losses</th>
              <th>Ties</th>
              <th>Points for</th>
              <th>Points against</th>
              <th>High wks</th>
              <th>Weekly $</th>
              <th>Team name</th>
              <th aria-label="Row actions" />
            </tr>
          </thead>
          <tbody>
            {visible.map(({ r, index }) => {
              const e = errors[index]
              return (
                <tr key={index}>
                  <td>
                    <select
                      className="admin-input"
                      value={r.manager_id}
                      onChange={(ev) => patch(index, { manager_id: ev.target.value })}
                    >
                      <option value="">— select —</option>
                      {(managers ?? []).map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.display_name || m.id}
                        </option>
                      ))}
                    </select>
                    <CellError message={e.manager_id} />
                  </td>
                  <td>
                    <input
                      className="admin-input admin-input--year"
                      type="number"
                      value={numValue(r.finish_position)}
                      onChange={(ev) =>
                        patch(index, { finish_position: parseNum(ev.target.value) })
                      }
                    />
                    <CellError message={e.finish_position} />
                  </td>
                  <td>
                    <input
                      className="admin-input admin-input--year"
                      type="number"
                      value={numValue(r.wins)}
                      onChange={(ev) => patch(index, { wins: parseNum(ev.target.value) })}
                    />
                    <CellError message={e.wins} />
                  </td>
                  <td>
                    <input
                      className="admin-input admin-input--year"
                      type="number"
                      value={numValue(r.losses)}
                      onChange={(ev) => patch(index, { losses: parseNum(ev.target.value) })}
                    />
                    <CellError message={e.losses} />
                  </td>
                  <td>
                    <input
                      className="admin-input admin-input--year"
                      type="number"
                      placeholder="0"
                      value={r.ties == null ? '' : numValue(r.ties)}
                      onChange={(ev) =>
                        patch(index, {
                          ties: ev.target.value === '' ? undefined : parseNum(ev.target.value),
                        })
                      }
                    />
                    <CellError message={e.ties} />
                  </td>
                  <td>
                    <input
                      className="admin-input admin-input--year"
                      type="number"
                      step="0.1"
                      value={numValue(r.points_for)}
                      onChange={(ev) => patch(index, { points_for: parseNum(ev.target.value) })}
                    />
                    <CellError message={e.points_for} />
                  </td>
                  <td>
                    <input
                      className="admin-input admin-input--year"
                      type="number"
                      step="0.1"
                      value={numValue(r.points_against)}
                      onChange={(ev) =>
                        patch(index, { points_against: parseNum(ev.target.value) })
                      }
                    />
                    <CellError message={e.points_against} />
                  </td>
                  <td>
                    <input
                      className="admin-input admin-input--year"
                      type="number"
                      placeholder="0"
                      value={r.high_weeks == null ? '' : numValue(r.high_weeks)}
                      onChange={(ev) =>
                        patch(index, {
                          high_weeks: ev.target.value === '' ? undefined : parseNum(ev.target.value),
                        })
                      }
                    />
                    <CellError message={e.high_weeks} />
                  </td>
                  <td>
                    <input
                      className="admin-input admin-input--year"
                      type="number"
                      step="0.01"
                      placeholder="0"
                      value={r.weekly_bonus == null ? '' : numValue(r.weekly_bonus)}
                      onChange={(ev) =>
                        patch(index, {
                          weekly_bonus:
                            ev.target.value === '' ? undefined : parseNum(ev.target.value),
                        })
                      }
                    />
                    <CellError message={e.weekly_bonus} />
                  </td>
                  <td>
                    <input
                      className="admin-input"
                      placeholder="—"
                      value={r.team_name ?? ''}
                      onChange={(ev) =>
                        patch(index, { team_name: ev.target.value || undefined })
                      }
                    />
                  </td>
                  <td>
                    <button
                      type="button"
                      className="admin-btn admin-btn--danger admin-btn--sm"
                      onClick={() => remove(index)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              )
            })}
            {visible.length === 0 && (
              <tr>
                <td colSpan={11} className="admin-muted admin-empty">
                  No results for this season yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <button type="button" className="admin-btn admin-btn--ghost" onClick={add}>
        + Add result
      </button>

      <SaveBar
        editor={editor}
        canSave={!anyErrors(errors)}
        notice={
          hiddenIssues > 0
            ? `${hiddenIssues} issue(s) in other seasons`
            : undefined
        }
      />
    </>
  )
}
