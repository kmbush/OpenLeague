import React, { Suspense, useLayoutEffect } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Layout from '@/components/Layout'
import Landing from '@/pages/Landing'
import Roster from '@/pages/Roster'
import History from '@/pages/History'
import Finances from '@/pages/Finances'
import { data } from '@/lib/data'
import { applyTheme } from '@/lib/theme'

// Dev-only admin. `import.meta.env.DEV` is statically false in production, so
// the bundler tree-shakes this import (and the whole admin app) out entirely.
const AdminApp = import.meta.env.DEV
  ? React.lazy(() => import('@/admin/AdminApp'))
  : null

function RouteFallback() {
  return <div className="route-fallback">Loading…</div>
}

export default function App() {
  // useLayoutEffect runs before paint, so brand colors are set on the first
  // frame — no flash of unthemed accents.
  useLayoutEffect(() => {
    applyTheme(data.league.theme)
    document.title = data.league.name
    // Swap the tab icon to the league's own favicon when configured. The
    // committed default (index.html) is a generic placeholder, so a real brand
    // mark never ships in the public repo.
    const favicon = data.league.favicon_url
    if (favicon) {
      const link = document.getElementById('favicon')
      if (link instanceof HTMLLinkElement) link.href = favicon
    }
  }, [])

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Landing />} />
          <Route path="/roster" element={<Roster />} />
          <Route path="/history" element={<History />} />
          <Route path="/finances" element={<Finances />} />
        </Route>
        {import.meta.env.DEV && AdminApp && (
          <Route
            path="/admin/*"
            element={
              <Suspense fallback={<RouteFallback />}>
                <AdminApp />
              </Suspense>
            }
          />
        )}
      </Routes>
    </BrowserRouter>
  )
}
