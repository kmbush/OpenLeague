// ---------------------------------------------------------------------------
// useEntity — the editing engine shared by every admin editor.
// Loads an entity on mount, keeps an editable draft in local state, tracks
// dirtiness against the last-persisted value, and saves/discards. An optional
// adapter lets an editor work in a friendlier shape than the on-disk one
// (e.g. seasons edit payouts as rows, not a map).
// ---------------------------------------------------------------------------

import { useCallback, useEffect, useMemo, useState } from 'react'
import { getEntity, putEntity, type EntityMap, type EntityName } from './api'

type Status = 'loading' | 'ready' | 'error'

/** Bridges the on-disk wire shape (W) and the editor's working shape (T). */
export interface Adapter<W, T> {
  fromWire: (wire: W) => T
  toWire: (draft: T) => W
}

export interface EntityEditor<W, T> {
  status: Status
  loadError?: string
  /** Last persisted wire value, or null before load. */
  saved: W | null
  /** Editable working copy in the friendly shape, or null before load. */
  draft: T | null
  setDraft: (updater: (draft: T) => T) => void
  /** The wire value that a save would write — also the JSON preview. */
  preview: W | null
  dirty: boolean
  saving: boolean
  saveError?: string
  /** Increments on each successful save; drives the "saved" flash. */
  savedTick: number
  save: () => Promise<void>
  discard: () => void
}

function identityAdapter<W>(): Adapter<W, W> {
  return { fromWire: (w) => w, toWire: (v) => v }
}

export function useEntity<K extends EntityName, T = EntityMap[K]>(
  name: K,
  adapter?: Adapter<EntityMap[K], T>,
): EntityEditor<EntityMap[K], T> {
  const bridge = (adapter ?? identityAdapter<EntityMap[K]>()) as Adapter<
    EntityMap[K],
    T
  >

  const [status, setStatus] = useState<Status>('loading')
  const [loadError, setLoadError] = useState<string>()
  const [saved, setSaved] = useState<EntityMap[K] | null>(null)
  const [draft, setDraftState] = useState<T | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string>()
  const [savedTick, setSavedTick] = useState(0)

  useEffect(() => {
    let alive = true
    setStatus('loading')
    getEntity(name)
      .then((wire) => {
        if (!alive) return
        setSaved(wire)
        setDraftState(bridge.fromWire(wire))
        setStatus('ready')
      })
      .catch((err: unknown) => {
        if (!alive) return
        setLoadError(err instanceof Error ? err.message : String(err))
        setStatus('error')
      })
    return () => {
      alive = false
    }
    // `name` fully identifies the resource; adapters are module-level constants.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name])

  const preview = useMemo(
    () => (draft === null ? null : bridge.toWire(draft)),
    [draft, bridge],
  )

  const dirty = useMemo(
    () =>
      saved !== null &&
      preview !== null &&
      JSON.stringify(preview) !== JSON.stringify(saved),
    [preview, saved],
  )

  const setDraft = useCallback((updater: (draft: T) => T) => {
    setDraftState((prev) => (prev === null ? prev : updater(prev)))
  }, [])

  const save = useCallback(async () => {
    if (preview === null) return
    setSaving(true)
    setSaveError(undefined)
    try {
      await putEntity(name, preview)
      setSaved(preview)
      setDraftState(bridge.fromWire(preview))
      setSavedTick((t) => t + 1)
    } catch (err: unknown) {
      setSaveError(err instanceof Error ? err.message : String(err))
    } finally {
      setSaving(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, preview])

  const discard = useCallback(() => {
    if (saved !== null) setDraftState(bridge.fromWire(saved))
    setSaveError(undefined)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved])

  return {
    status,
    loadError,
    saved,
    draft,
    setDraft,
    preview,
    dirty,
    saving,
    saveError,
    savedTick,
    save,
    discard,
  }
}

/** Read-only companion loader for cross-referenced data (managers in a select). */
export function useReadEntity<K extends EntityName>(
  name: K,
): EntityMap[K] | null {
  const [value, setValue] = useState<EntityMap[K] | null>(null)
  useEffect(() => {
    let alive = true
    getEntity(name)
      .then((v) => alive && setValue(v))
      .catch(() => alive && setValue(null))
    return () => {
      alive = false
    }
  }, [name])
  return value
}
