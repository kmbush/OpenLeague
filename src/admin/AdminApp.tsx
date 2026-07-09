// ---------------------------------------------------------------------------
// Admin root. Mounted by App.tsx at /admin/* behind an `import.meta.env.DEV`
// guard, so this whole subtree is tree-shaken out of production builds. Owns
// its nested routes and the surrounding shell (sidebar nav + local-only banner).
// ---------------------------------------------------------------------------

import { useEffect, useState } from 'react'
import { NavLink, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { getMeta } from './api'
import LeagueEditor from './LeagueEditor'
import ManagersEditor from './ManagersEditor'
import SeasonsEditor from './SeasonsEditor'
import SeasonResultsEditor from './SeasonResultsEditor'
import TimelineEditor from './TimelineEditor'
import './admin.css'

const NAV = [
  { to: '/admin', label: 'League', end: true },
  { to: '/admin/managers', label: 'Managers', end: false },
  { to: '/admin/seasons', label: 'Seasons', end: false },
  { to: '/admin/results', label: 'Season Results', end: false },
  { to: '/admin/timeline', label: 'Timeline', end: false },
]

function AdminShell() {
  const [dataDir, setDataDir] = useState<string | null>(null)
  useEffect(() => {
    getMeta()
      .then((m) => setDataDir(m.dataDir))
      .catch(() => setDataDir(null))
  }, [])

  return (
    <div className="admin">
      <div className="admin-banner">
        <strong>Admin — local only.</strong> Changes write directly to{' '}
        <code>{dataDir ?? 'the data directory'}</code> on disk. This interface is
        never included in production builds.
      </div>

      <div className="admin-layout">
        <aside className="admin-sidebar">
          <div className="admin-sidebar__brand">OpenLeague</div>
          <nav className="admin-sidebar__nav">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `admin-navlink${isActive ? ' is-active' : ''}`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <a className="admin-sidebar__exit" href="/">
            ← Back to site
          </a>
        </aside>

        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default function AdminApp() {
  return (
    <Routes>
      <Route element={<AdminShell />}>
        <Route index element={<LeagueEditor />} />
        <Route path="managers" element={<ManagersEditor />} />
        <Route path="seasons" element={<SeasonsEditor />} />
        <Route path="results" element={<SeasonResultsEditor />} />
        <Route path="timeline" element={<TimelineEditor />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Route>
    </Routes>
  )
}
