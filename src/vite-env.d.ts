/// <reference types="vite/client" />

// Public managers list, provided by the `openleague-public-data` Vite plugin
// with the admin-only `legal_name` field blanked. Shape matches Manager.
declare module 'virtual:openleague/public-managers' {
  import type { Manager } from './lib/types'
  const managers: Manager[]
  export default managers
}

// Public season results, with `team_name` blanked when the league hides teams.
declare module 'virtual:openleague/public-season-results' {
  import type { SeasonResult } from './lib/types'
  const results: SeasonResult[]
  export default results
}
