import { PageHeader } from '@/components/Card'
import type { CommissionerRole, Manager, ManagerStatus } from '@/lib/types'
import { useEntity, useReadEntity } from './useEntity'
import { CellError, LoadGate, SaveBar, numValue, parseNum } from './components'
import {
  COMMISSIONER_ROLES,
  MANAGER_STATUSES,
  anyErrors,
  validateManagers,
} from './validation'

function blankManager(count: number): Manager {
  return {
    id: `mgr_${String(count + 1).padStart(2, '0')}`,
    display_name: '',
    legal_name: '',
    avatar_url: null,
    join_year: NaN,
    leave_year: null,
    status: 'active',
  }
}

export default function ManagersEditor() {
  const editor = useEntity('managers')
  const league = useReadEntity('league')
  const { draft, setDraft } = editor

  const gate = LoadGate(editor)
  if (gate || !draft) return <>{gate}</>

  const errors = validateManagers(draft, league)

  const patch = (i: number, p: Partial<Manager>) =>
    setDraft((list) => list.map((m, idx) => (idx === i ? { ...m, ...p } : m)))
  const remove = (i: number) => setDraft((list) => list.filter((_, idx) => idx !== i))
  const add = () => setDraft((list) => [...list, blankManager(list.length)])

  return (
    <>
      <PageHeader
        eyebrow="Admin"
        title="Managers"
        subtitle="Every past and present manager. Legal names are admin-only and never rendered on the public site."
      />

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Display name</th>
              <th>Legal name</th>
              <th>Avatar URL</th>
              <th>Join</th>
              <th>Leave</th>
              <th>Status</th>
              <th>Role</th>
              <th aria-label="Row actions" />
            </tr>
          </thead>
          <tbody>
            {draft.map((m, i) => {
              const e = errors[i]
              return (
                <tr key={i}>
                  <td>
                    <input
                      className="admin-input admin-input--id"
                      value={m.id}
                      onChange={(ev) => patch(i, { id: ev.target.value })}
                    />
                    <CellError message={e.id} />
                  </td>
                  <td>
                    <input
                      className="admin-input"
                      value={m.display_name}
                      onChange={(ev) => patch(i, { display_name: ev.target.value })}
                    />
                    <CellError message={e.display_name} />
                  </td>
                  <td>
                    <input
                      className="admin-input"
                      value={m.legal_name}
                      onChange={(ev) => patch(i, { legal_name: ev.target.value })}
                    />
                    <CellError message={e.legal_name} />
                  </td>
                  <td>
                    <input
                      className="admin-input"
                      value={m.avatar_url ?? ''}
                      onChange={(ev) =>
                        patch(i, { avatar_url: ev.target.value || null })
                      }
                    />
                  </td>
                  <td>
                    <input
                      className="admin-input admin-input--year"
                      type="number"
                      value={numValue(m.join_year)}
                      onChange={(ev) => patch(i, { join_year: parseNum(ev.target.value) })}
                    />
                    <CellError message={e.join_year} />
                  </td>
                  <td>
                    <input
                      className="admin-input admin-input--year"
                      type="number"
                      placeholder="—"
                      value={m.leave_year == null ? '' : numValue(m.leave_year)}
                      onChange={(ev) =>
                        patch(i, {
                          leave_year:
                            ev.target.value === '' ? null : parseNum(ev.target.value),
                        })
                      }
                    />
                    <CellError message={e.leave_year} />
                  </td>
                  <td>
                    <select
                      className="admin-input"
                      value={m.status}
                      onChange={(ev) =>
                        patch(i, { status: ev.target.value as ManagerStatus })
                      }
                    >
                      {MANAGER_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <select
                      className="admin-input"
                      value={m.commissioner_role ?? ''}
                      onChange={(ev) =>
                        patch(i, {
                          commissioner_role:
                            (ev.target.value || undefined) as
                              | CommissionerRole
                              | undefined,
                        })
                      }
                    >
                      <option value="">—</option>
                      {COMMISSIONER_ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                    <CellError message={e.commissioner_role} />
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
                <td colSpan={9} className="admin-muted admin-empty">
                  No managers yet — add the first one.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <button type="button" className="admin-btn admin-btn--ghost" onClick={add}>
        + Add manager
      </button>

      <SaveBar editor={editor} canSave={!anyErrors(errors)} />
    </>
  )
}
