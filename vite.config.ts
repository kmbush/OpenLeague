import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'
import { adminApiPlugin } from './vite-plugins/admin-api'
import { publicDataPlugin } from './vite-plugins/public-data'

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
