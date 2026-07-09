import type { Plugin } from 'vite'
import fs from 'node:fs'
import path from 'node:path'

/**
 * Serves the public-facing managers list as a virtual module with `legal_name`
 * stripped (blanked). `legal_name` is admin-only and must never ship in the
 * deployed bundle — the admin UI reads real legal names straight from disk via
 * the dev-only /__admin API, so blanking them here has no effect on admin.
 *
 * data.ts imports `virtual:openleague/public-managers` instead of the raw
 * managers.json so the values are gone in BOTH dev and production output.
 */

const VIRTUAL_ID = 'virtual:openleague/public-managers'
const RESOLVED_ID = '\0' + VIRTUAL_ID

interface PublicDataOptions {
  dataDir: string
}

export function publicDataPlugin(options: PublicDataOptions): Plugin {
  const managersPath = path.resolve(process.cwd(), options.dataDir, 'managers.json')

  return {
    name: 'openleague-public-data',
    resolveId(id) {
      if (id === VIRTUAL_ID) return RESOLVED_ID
    },
    load(id) {
      if (id !== RESOLVED_ID) return

      let managers: Array<Record<string, unknown>> = []
      try {
        const raw = fs.readFileSync(managersPath, 'utf-8')
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed)) managers = parsed
      } catch {
        // Empty/missing real-data dir on a fresh clone — public list is empty.
        managers = []
      }

      const publicManagers = managers.map((m) => ({ ...m, legal_name: '' }))
      // Register the source file so dev HMR reloads when it changes (admin save).
      this.addWatchFile(managersPath)
      return `export default ${JSON.stringify(publicManagers)}`
    },
  }
}
