import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'
import { adminApiPlugin } from './vite-plugins/admin-api'
import { publicDataPlugin } from './vite-plugins/public-data'

// Toggle between real and sample data at build time.
//   VITE_USE_REAL_DATA=true  -> /data           (gitignored, your real league)
//   (default)                -> /data/sample     (committed fake data)
const useRealData = process.env.VITE_USE_REAL_DATA === 'true'
const dataDir = useRealData ? 'data' : 'data/sample'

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
      '@data': path.resolve(__dirname, dataDir),
      '@': path.resolve(__dirname, 'src'),
    },
  },
  define: {
    // Surfaced in the UI so it's obvious which dataset is live.
    __USE_REAL_DATA__: JSON.stringify(useRealData),
  },
})
