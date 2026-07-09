import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import type { League } from '@/lib/types'
import { usingRealData } from '@/lib/data'
import Brand from './Brand'

interface NavProps {
  league: League
}

const LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/history', label: 'History', end: false },
  { to: '/roster', label: 'Roster', end: false },
  { to: '/finances', label: 'Finances', end: false },
]

/** Sticky, blurred top nav with a working mobile hamburger menu. */
export default function Nav({ league }: NavProps) {
  const [open, setOpen] = useState(false)
  const location = useLocation()

  // Close the mobile menu whenever the route changes.
  useEffect(() => setOpen(false), [location.pathname])

  return (
    <nav className="nav">
      <div className="container nav__inner">
        <Link to="/" aria-label={`${league.name} — home`}>
          <Brand league={league} />
        </Link>

        <ul className={`nav__links${open ? ' is-open' : ''}`}>
          {LINKS.map((link) => (
            <li key={link.to}>
              <NavLink
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  `nav__link${isActive ? ' is-active' : ''}`
                }
              >
                {link.label}
              </NavLink>
            </li>
          ))}
          {import.meta.env.DEV && (
            <li>
              <NavLink
                to="/admin"
                className={({ isActive }) =>
                  `nav__link nav__link--admin${isActive ? ' is-active' : ''}`
                }
              >
                Admin
              </NavLink>
            </li>
          )}
        </ul>

        <div className="nav__right">
          <span
            className={`pill${usingRealData ? '' : ' pill--sample'}`}
            title={
              usingRealData
                ? `Live: ${league.current_platform}`
                : 'Rendering committed sample data'
            }
          >
            {usingRealData ? league.current_platform : 'Sample data'}
          </span>
          <button
            type="button"
            className="nav__toggle"
            aria-label="Toggle menu"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? '✕' : '☰'}
          </button>
        </div>
      </div>
    </nav>
  )
}
