// ---------------------------------------------------------------------------
// Typed fetch helpers for the dev-only admin REST API (see
// vite-plugins/admin-api.ts). All calls hit relative /__admin/* paths served
// by the Vite dev middleware; none of this ships to production.
// ---------------------------------------------------------------------------

import type {
  League,
  Manager,
  Season,
  SeasonResult,
  TimelineEvent,
} from '@/lib/types'

/** Maps each entity name to the shape its file holds on disk. */
export interface EntityMap {
  league: League
  managers: Manager[]
  seasons: Season[]
  season_results: SeasonResult[]
  timeline_events: TimelineEvent[]
}

export type EntityName = keyof EntityMap

export interface AdminMeta {
  dataDir: string
  entities: string[]
}

const BASE = '/__admin'

/** Server-reported metadata: which data dir writes land in. */
export async function getMeta(): Promise<AdminMeta> {
  const res = await fetch(`${BASE}/meta`, { headers: { Accept: 'application/json' } })
  if (!res.ok) throw new Error(`Admin API unavailable (${res.status})`)
  return res.json() as Promise<AdminMeta>
}

/** Read the current on-disk JSON for an entity. */
export async function getEntity<K extends EntityName>(
  name: K,
): Promise<EntityMap[K]> {
  const res = await fetch(`${BASE}/data/${name}`, {
    headers: { Accept: 'application/json' },
  })
  if (!res.ok) throw new Error(`Failed to load "${name}" (${res.status})`)
  return res.json() as Promise<EntityMap[K]>
}

/** Overwrite an entity's file. Throws with the server message on failure. */
export async function putEntity<K extends EntityName>(
  name: K,
  body: EntityMap[K],
): Promise<void> {
  const res = await fetch(`${BASE}/data/${name}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    let message = `Save failed (${res.status})`
    try {
      const parsed = (await res.json()) as { error?: string }
      if (parsed?.error) message = parsed.error
    } catch {
      /* non-JSON error body — keep the status-based message */
    }
    throw new Error(message)
  }
}
