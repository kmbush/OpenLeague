import { PageHeader } from '@/components/Card'
import type { TimelineCategory, TimelineEvent } from '@/lib/types'
import { useEntity, useReadEntity } from './useEntity'
import { CellError, LoadGate, SaveBar, numValue, parseNum } from './components'
import { TIMELINE_CATEGORIES, anyErrors, validateTimeline } from './validation'

function blankEvent(count: number): TimelineEvent {
  return {
    id: `evt_${String(count + 1).padStart(2, '0')}`,
    year: NaN,
    title: '',
    description: '',
    category: 'milestone',
  }
}

export default function TimelineEditor() {
  const editor = useEntity('timeline_events')
  const league = useReadEntity('league')
  const { draft, setDraft } = editor

  const gate = LoadGate(editor)
  if (gate || !draft) return <>{gate}</>

  const errors = validateTimeline(draft, league)
  const patch = (i: number, p: Partial<TimelineEvent>) =>
    setDraft((list) => list.map((ev, idx) => (idx === i ? { ...ev, ...p } : ev)))
  const remove = (i: number) => setDraft((list) => list.filter((_, idx) => idx !== i))
  const add = () => setDraft((list) => [...list, blankEvent(list.length)])

  return (
    <>
      <PageHeader
        eyebrow="Admin"
        title="Timeline events"
        subtitle="Milestones, rule changes, and platform moves that make up the league's history."
      />

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Year</th>
              <th>Title</th>
              <th>Description</th>
              <th>Category</th>
              <th aria-label="Row actions" />
            </tr>
          </thead>
          <tbody>
            {draft.map((ev, i) => {
              const e = errors[i]
              return (
                <tr key={i}>
                  <td>
                    <input
                      className="admin-input admin-input--id"
                      value={ev.id}
                      onChange={(x) => patch(i, { id: x.target.value })}
                    />
                    <CellError message={e.id} />
                  </td>
                  <td>
                    <input
                      className="admin-input admin-input--year"
                      type="number"
                      value={numValue(ev.year)}
                      onChange={(x) => patch(i, { year: parseNum(x.target.value) })}
                    />
                    <CellError message={e.year} />
                  </td>
                  <td>
                    <input
                      className="admin-input"
                      value={ev.title}
                      onChange={(x) => patch(i, { title: x.target.value })}
                    />
                    <CellError message={e.title} />
                  </td>
                  <td>
                    <textarea
                      className="admin-input admin-input--area"
                      rows={2}
                      value={ev.description}
                      onChange={(x) => patch(i, { description: x.target.value })}
                    />
                    <CellError message={e.description} />
                  </td>
                  <td>
                    <select
                      className="admin-input"
                      value={ev.category}
                      onChange={(x) =>
                        patch(i, { category: x.target.value as TimelineCategory })
                      }
                    >
                      {TIMELINE_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="admin-btn admin-btn--danger admin-btn--sm"
                      onClick={() => remove(i)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              )
            })}
            {draft.length === 0 && (
              <tr>
                <td colSpan={6} className="admin-muted admin-empty">
                  No events yet — add the first one.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <button type="button" className="admin-btn admin-btn--ghost" onClick={add}>
        + Add event
      </button>

      <SaveBar editor={editor} canSave={!anyErrors(errors)} />
    </>
  )
}
