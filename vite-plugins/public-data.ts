import type { Plugin } from 'vite'
import fs from 'node:fs'
import path from 'node:path'

/**
 * Serves public-facing data as virtual modules with private fields stripped, so
 * they never reach the deployed bundle in dev or prod. The admin UI reads the
 * raw files from disk via the dev-only /__admin API, so this stripping has no
 * effect on editing.
 *
 *   virtual:openleague/public-managers        -> managers.json, `legal_name` blanked
 *   virtual:openleague/public-season-results  -> season_results.json, `team_name`
 *                                                blanked when league.show_team_names
 *                                                is false
 *
 * NOTE: only these two entities pass through stripping. league.json, seasons.json,
 * and timeline_events.json are imported verbatim in src/lib/data.ts because they
 * hold only public fields today — if you ever add a private field to one of those,
 * route it through a virtual module here too.
 */

const MANAGERS_ID = 'virtual:openleague/public-managers'
const RESULTS_ID = 'virtual:openleague/public-season-results'
const resolved = (id: string) => '\0' + id

interface PublicDataOptions {
  dataDir: string
}

function readJson(filePath: string): unknown {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf-8'))
  } catch {
    return null
  }
}

function asArray(value: unknown): Array<Record<string, unknown>> {
  return Array.isArray(value) ? (value as Array<Record<string, unknown>>) : []
}

export function publicDataPlugin(options: PublicDataOptions): Plugin {
  const dir = path.resolve(process.cwd(), options.dataDir)
  const managersPath = path.join(dir, 'managers.json')
  const resultsPath = path.join(dir, 'season_results.json')
  const leaguePath = path.join(dir, 'league.json')

  return {
    name: 'openleague-public-data',
    resolveId(id) {
      if (id === MANAGERS_ID) return resolved(MANAGERS_ID)
      if (id === RESULTS_ID) return resolved(RESULTS_ID)
    },
    load(id) {
      if (id === resolved(MANAGERS_ID)) {
        const managers = asArray(readJson(managersPath))
        this.addWatchFile(managersPath)
        const publicManagers = managers.map((m) => ({ ...m, legal_name: '' }))
        return `export default ${JSON.stringify(publicManagers)}`
      }

      if (id === resolved(RESULTS_ID)) {
        const results = asArray(readJson(resultsPath))
        const league = readJson(leaguePath)
        const hideTeams =
          league != null &&
          typeof league === 'object' &&
          (league as Record<string, unknown>).show_team_names === false
        this.addWatchFile(resultsPath)
        this.addWatchFile(leaguePath)
        const publicResults = hideTeams
          ? results.map((r) => ({ ...r, team_name: '' }))
          : results
        return `export default ${JSON.stringify(publicResults)}`
      }
    },
  }
}
