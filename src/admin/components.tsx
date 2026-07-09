// ---------------------------------------------------------------------------
// Small shared admin UI: labelled Field, the SaveBar (dirty state + JSON
// preview + Save/Discard), and a load-state gate. Styling lives in admin.css.
// ---------------------------------------------------------------------------

import { useEffect, useState, type ReactNode } from 'react'
import type { EntityEditor } from './useEntity'

/** '' -> NaN so empty numeric inputs read as "missing" during validation. */
export function parseNum(v: string): number {
  return v.trim() === '' ? NaN : Number(v)
}

/** Value for a controlled number input; hides NaN as an empty string. */
export function numValue(n: number): number | '' {
  return Number.isFinite(n) ? n : ''
}

interface FieldProps {
  label: ReactNode
  htmlFor?: string
  error?: string
  hint?: ReactNode
  children: ReactNode
}

/** Label + control + inline error/hint. */
export function Field({ label, htmlFor, error, hint, children }: FieldProps) {
  return (
    <div className={`admin-field${error ? ' admin-field--invalid' : ''}`}>
      <label className="admin-label" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {error ? (
        <p className="admin-error">{error}</p>
      ) : (
        hint && <p className="admin-hint">{hint}</p>
      )}
    </div>
  )
}

/** Compact inline error for table-cell fields (no label). */
export function CellError({ message }: { message?: string }) {
  if (!message) return null
  return <span className="admin-cell-error">{message}</span>
}

interface SaveBarProps {
  editor: Pick<
    EntityEditor<unknown, unknown>,
    'dirty' | 'saving' | 'saveError' | 'savedTick' | 'preview' | 'save' | 'discard'
  >
  /** False when validation is blocking a save. */
  canSave: boolean
  /** Optional note, e.g. "2 issues in other seasons". */
  notice?: ReactNode
}

/** Sticky footer: unsaved-state, JSON preview, and Save / Discard. */
export function SaveBar({ editor, canSave, notice }: SaveBarProps) {
  const { dirty, saving, saveError, savedTick, preview, save, discard } = editor
  const [flash, setFlash] = useState(false)

  useEffect(() => {
    if (savedTick === 0) return
    setFlash(true)
    const t = setTimeout(() => setFlash(false), 2500)
    return () => clearTimeout(t)
  }, [savedTick])

  return (
    <div className="admin-savebar">
      <div className="admin-savebar__status">
        {dirty ? (
          <span className="admin-tag admin-tag--dirty">Unsaved changes</span>
        ) : (
          <span className="admin-muted">All changes saved</span>
        )}
        {flash && !dirty && !saveError && (
          <span className="admin-tag admin-tag--ok">Saved ✓</span>
        )}
        {saveError && <span className="admin-tag admin-tag--error">{saveError}</span>}
        {notice && <span className="admin-muted">{notice}</span>}
      </div>

      <div className="admin-savebar__actions">
        <details className="admin-preview">
          <summary>Preview JSON</summary>
          <pre>{JSON.stringify(preview, null, 2)}</pre>
        </details>
        <button
          type="button"
          className="admin-btn admin-btn--ghost"
          disabled={!dirty || saving}
          onClick={discard}
        >
          Discard
        </button>
        <button
          type="button"
          className="admin-btn admin-btn--primary"
          disabled={!dirty || !canSave || saving}
          onClick={() => void save()}
        >
          {saving ? 'Saving…' : 'Save changes'}
        </button>
      </div>

      {dirty && !canSave && (
        <p className="admin-error admin-savebar__foot">
          Resolve the highlighted errors before saving.
        </p>
      )}
      <p className="admin-muted admin-savebar__foot">
        Data is imported at build time — refresh the dev-server page after saving
        to see changes on the public site.
      </p>
    </div>
  )
}

/**
 * Renders loading / error placeholders from an editor's load state; returns
 * null once the entity is ready to edit.
 */
export function LoadGate({
  status,
  loadError,
}: Pick<EntityEditor<unknown, unknown>, 'status' | 'loadError'>): ReactNode {
  if (status === 'loading') return <p className="admin-muted">Loading…</p>
  if (status === 'error')
    return (
      <p className="admin-error">
        Could not reach the admin API{loadError ? `: ${loadError}` : '.'} Is the
        dev server running?
      </p>
    )
  return null
}
