import { Outlet, Link } from 'react-router-dom'
import Nav from './Nav'
import { data } from '@/lib/data'

/** App shell: sticky nav, routed page content, and the record-book footer. */
export default function Layout() {
  const { league } = data
  const logo = league.logo_url

  return (
    <div className="app-shell">
      <Nav league={league} />
      <main className="app-main">
        <div className="container">
          <Outlet />
        </div>
      </main>
      <footer className="app-footer">
        <div className="container app-footer__inner">
          <div className="app-footer__brand">
            {logo && (
              <img
                className="brand__logo"
                style={{ height: 30 }}
                src={logo}
                alt=""
                aria-hidden="true"
              />
            )}
            <div>
              <div className="app-footer__name">{league.name}</div>
              <div className="app-footer__tagline">
                Est. {league.founded_year} · {league.city}, {league.state} ·
                Platform-agnostic since day one
              </div>
            </div>
          </div>
          <nav className="app-footer__links" aria-label="Footer">
            <Link to="/history">History</Link>
            <Link to="/roster">Roster</Link>
            <Link to="/finances">Finances</Link>
          </nav>
        </div>
      </footer>
    </div>
  )
}
