import { PageHeader } from '@/components/Card'
import type { Manager, Season, SeasonBonus } from '@/lib/types'
import { useEntity, useReadEntity, type Adapter } from './useEntity'
import { Field, LoadGate, SaveBar, numValue, parseNum } from './components'
import {
  anyErrors,
  fromPayoutRecord,
  toPayoutRecord,
  validateSeasons,
  type EditableSeason,
} from './validation'

// Module-level constant: swaps the on-disk payout map for editable rows.
const SEASON_ADAPTER: Adapter<Season[], EditableSeason[]> = {
  fromWire: (seasons) =>
    seasons.map(({ payout_structure, ...rest }) => ({
      ...rest,
      payouts: fromPayoutRecord(payout_structure),
    })),
  toWire: (drafts) =>
    drafts.map(({ payouts, bonuses, ...rest }) => {
      const season: Season = { ...rest, payout_structure: toPayoutRecord(payouts) }
      // Only persist bonuses when there are some — keeps clean seasons clean.
      if (bonuses && bonuses.length > 0) season.bonuses = bonuses
      return season
    }),
}

function newBonusId(): string {
  return `bonus_${Math.random().toString(36).slice(2, 8)}`
}

function blankSeason(): EditableSeason {
  return {
    year: NaN,
    platform: '',
    buy_in: NaN,
    payouts: [{ pos: '1', amt: NaN }],
    bonuses: [],
    champion_manager_id: '',
    last_place_manager_id: '',
  }
}

function ManagerSelect({
  managers,
  value,
  onChange,
}: {
  managers: Manager[] | null
  value: string
  onChange: (id: string) => void
}) {
  return (
    <select
      className="admin-input"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">— select —</option>
      {(managers ?? []).map((m) => (
        <option key={m.id} value={m.id}>
          {m.display_name || m.id}
        </option>
      ))}
    </select>
  )
}

export default function SeasonsEditor() {
  const editor = useEntity('seasons', SEASON_ADAPTER)
  const managers = useReadEntity('managers')
  const league = useReadEntity('league')
  const { draft, setDraft } = editor

  const gate = LoadGate(editor)
  if (gate || !draft) return <>{gate}</>

  const errors = validateSeasons(draft, managers, league)
  const patch = (i: number, p: Partial<EditableSeason>) =>
    setDraft((list) => list.map((s, idx) => (idx === i ? { ...s, ...p } : s)))
  const remove = (i: number) => setDraft((list) => list.filter((_, idx) => idx !== i))
  const add = () => setDraft((list) => [...list, blankSeason()])

  const setPayout = (i: number, j: number, p: Partial<{ pos: string; amt: number }>) =>
    patch(i, {
      payouts: draft[i].payouts.map((row, idx) => (idx === j ? { ...row, ...p } : row)),
    })
  const addPayout = (i: number) =>
    patch(i, { payouts: [...draft[i].payouts, { pos: '', amt: NaN }] })
  const removePayout = (i: number, j: number) =>
    patch(i, { payouts: draft[i].payouts.filter((_, idx) => idx !== j) })

  const bonusesOf = (i: number): SeasonBonus[] => draft[i].bonuses ?? []
  const setBonus = (i: number, j: number, p: Partial<SeasonBonus>) =>
    patch(i, { bonuses: bonusesOf(i).map((b, idx) => (idx === j ? { ...b, ...p } : b)) })
  const addBonus = (i: number) =>
    patch(i, {
      bonuses: [...bonusesOf(i), { id: newBonusId(), label: '', manager_id: '', amount: NaN }],
    })
  const removeBonus = (i: number, j: number) =>
    patch(i, { bonuses: bonusesOf(i).filter((_, idx) => idx !== j) })

  return (
    <>
      <PageHeader
        eyebrow="Admin"
        title="Seasons"
        subtitle="One record per year: platform, buy-in, payout ladder, and the champion / last-place finishers."
      />

      <div className="admin-cards">
        {draft.map((s, i) => {
          const e = errors[i]
          return (
            <div key={i} className="card admin-card">
              <div className="admin-card__head">
                <h3>{Number.isFinite(s.year) ? s.year : 'New season'}</h3>
                <button
                  type="button"
                  className="admin-btn admin-btn--danger admin-btn--sm"
                  onClick={() => remove(i)}
                >
                  Delete
                </button>
              </div>

              <div className="admin-form__row">
                <Field label="Year" error={e.year}>
                  <input
                    className="admin-input admin-input--year"
                    type="number"
                    value={numValue(s.year)}
                    onChange={(ev) => patch(i, { year: parseNum(ev.target.value) })}
                  />
                </Field>
                <Field label="Platform" error={e.platform}>
                  <input
                    className="admin-input"
                    value={s.platform}
                    onChange={(ev) => patch(i, { platform: ev.target.value })}
                  />
                </Field>
                <Field label="Buy-in ($)" error={e.buy_in}>
                  <input
                    className="admin-input admin-input--year"
                    type="number"
                    value={numValue(s.buy_in)}
                    onChange={(ev) => patch(i, { buy_in: parseNum(ev.target.value) })}
                  />
                </Field>
              </div>

              <div className="admin-form__row">
                <Field label="Champion" error={e.champion_manager_id}>
                  <ManagerSelect
                    managers={managers}
                    value={s.champion_manager_id}
                    onChange={(id) => patch(i, { champion_manager_id: id })}
                  />
                </Field>
                <Field label="Last place" error={e.last_place_manager_id}>
                  <ManagerSelect
                    managers={managers}
                    value={s.last_place_manager_id}
                    onChange={(id) => patch(i, { last_place_manager_id: id })}
                  />
                </Field>
              </div>

              <Field label="Payout structure (finish → $)" error={e.payouts}>
                <div className="admin-payouts">
                  {s.payouts.map((row, j) => (
                    <div key={j} className="admin-payout-row">
                      <input
                        className="admin-input admin-input--id"
                        placeholder="pos"
                        value={row.pos}
                        onChange={(ev) => setPayout(i, j, { pos: ev.target.value })}
                      />
                      <input
                        className="admin-input admin-input--year"
                        type="number"
                        placeholder="$"
                        value={numValue(row.amt)}
                        onChange={(ev) => setPayout(i, j, { amt: parseNum(ev.target.value) })}
                      />
                      <button
                        type="button"
                        className="admin-btn admin-btn--danger admin-btn--sm"
                        onClick={() => removePayout(i, j)}
                        aria-label="Remove payout"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    className="admin-btn admin-btn--ghost admin-btn--sm"
                    onClick={() => addPayout(i)}
                  >
                    + Add position
                  </button>
                </div>
              </Field>

              <Field
                label="Bonus payouts (high scorer, etc.)"
                error={e.bonuses}
                hint="Optional — custom prizes not tied to finish position."
              >
                <div className="admin-payouts">
                  {bonusesOf(i).map((b, j) => (
                    <div key={b.id} className="admin-bonus-row">
                      <input
                        className="admin-input"
                        placeholder="Label (e.g. High Scorer)"
                        value={b.label}
                        onChange={(ev) => setBonus(i, j, { label: ev.target.value })}
                      />
                      <ManagerSelect
                        managers={managers}
                        value={b.manager_id}
                        onChange={(id) => setBonus(i, j, { manager_id: id })}
                      />
                      <input
                        className="admin-input admin-input--year"
                        type="number"
                        placeholder="$"
                        value={numValue(b.amount)}
                        onChange={(ev) => setBonus(i, j, { amount: parseNum(ev.target.value) })}
                      />
                      <button
                        type="button"
                        className="admin-btn admin-btn--danger admin-btn--sm"
                        onClick={() => removeBonus(i, j)}
                        aria-label="Remove bonus"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    className="admin-btn admin-btn--ghost admin-btn--sm"
                    onClick={() => addBonus(i)}
                  >
                    + Add bonus
                  </button>
                </div>
              </Field>
            </div>
          )
        })}
        {draft.length === 0 && (
          <p className="admin-muted admin-empty">No seasons yet — add the first one.</p>
        )}
      </div>

      <button type="button" className="admin-btn admin-btn--ghost" onClick={add}>
        + Add season
      </button>

      <SaveBar editor={editor} canSave={!anyErrors(errors)} />
    </>
  )
}
