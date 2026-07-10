import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'
import { adminApiPlugin } from './vite-plugins/admin-api'
import { publicDataPlugin } from './vite-plugins/public-data'

/** Inject <title>/description/OG into index.html from the active league.json. */
function htmlMetaPlugin(dataDir: string): Plugin {
  let title = 'OpenLeague — Record Book'
  let desc = 'A platform-agnostic fantasy football league history — champions, Sackos, managers, and money across every season.'
  try {
    const league = JSON.parse(fs.readFileSync(path.join(dataDir, 'league.json'), 'utf-8'))
    if (league?.name) title = `${league.name} — Record Book`
    if (league?.description) desc = league.description
  } catch {
    /* no league.json (e.g. empty real-data dir) — keep the neutral defaults */
  }
  const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
  return {
    name: 'openleague-html-meta',
    transformIndexHtml(html) {
      return html.replaceAll('%APP_TITLE%', escape(title)).replaceAll('%APP_DESC%', escape(desc))
    },
  }
}

// Data source is resolved from the environment — read via loadEnv so values in
// a local `.env` work too (not just inline / cross-env), for both dev and build.
//   VITE_USE_REAL_DATA=true  -> your real league data (default ./data)
//   (default)                -> ./data/sample (committed fake data)
//   OPENLEAGUE_DATA_DIR      -> where real data lives; can be an absolute path
//                               OUTSIDE the project (its own standalone repo).
//                               Only applies when VITE_USE_REAL_DATA=true.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const useRealData = env.VITE_USE_REAL_DATA === 'true'
  const rawDataDir = useRealData ? env.OPENLEAGUE_DATA_DIR || 'data' : 'data/sample'
  // Absolute, so the alias and the plugins agree wherever the data lives.
  const dataDir = path.resolve(__dirname, rawDataDir)

  return {
    plugins: [
      react(),
      // Inject page title/description/OG from the active league.json.
      htmlMetaPlugin(dataDir),
      // Strips admin-only `legal_name` (and hidden team names) from the bundle.
      publicDataPlugin({ dataDir }),
      // Local-only admin REST API. The plugin only wires up middleware during
      // `vite` (dev) — it contributes nothing to the production bundle.
      adminApiPlugin({ dataDir }),
    ],
    resolve: {
      alias: {
        // `@data/*` resolves to whichever data directory is active for this build.
        '@data': dataDir,
        '@': path.resolve(__dirname, 'src'),
      },
    },
    define: {
      // Surfaced in the UI so it's obvious which dataset is live.
      __USE_REAL_DATA__: JSON.stringify(useRealData),
    },
  }
})
