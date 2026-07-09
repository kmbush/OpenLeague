import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'
import { adminApiPlugin } from './vite-plugins/admin-api'
import { publicDataPlugin } from './vite-plugins/public-data'

// Toggle between real and sample data at build time.
//   VITE_USE_REAL_DATA=true  -> your real league data (default ./data)
//   (default)                -> ./data/sample (committed fake data)
//
// Real data can live ANYWHERE — including outside the project as its own
// standalone repo — by pointing OPENLEAGUE_DATA_DIR at it (absolute path
// recommended; relative paths resolve from the project root). The sample data
// is always ./data/sample. `dataDir` is resolved to an absolute path so the
// alias and plugins agree regardless of where it lives.
const useRealData = process.env.VITE_USE_REAL_DATA === 'true'
const rawDataDir = useRealData
  ? process.env.OPENLEAGUE_DATA_DIR || 'data'
  : 'data/sample'
const dataDir = path.resolve(__dirname, rawDataDir)

export default defineConfig({
  plugins: [
    react(),
    // Strips admin-only `legal_name` from the public managers bundle.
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
})
