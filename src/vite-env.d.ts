/// <reference types="vite/client" />

// Public managers list, provided by the `openleague-public-data` Vite plugin
// with the admin-only `legal_name` field blanked. Shape matches Manager.
declare module 'virtual:openleague/public-managers' {
  import type { Manager } from './lib/types'
  const managers: Manager[]
  export default managers
}
