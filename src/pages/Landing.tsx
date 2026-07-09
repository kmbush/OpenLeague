import { Link } from 'react-router-dom'
import { data } from '@/lib/data'
import { leagueSummary } from '@/lib/stats'
import './home.css'

// Standalone logo for the hero (never in a box). When the league sets no
// logo_url, the hero renders a styled wordmark instead — never a forced or
// broken image.
const HERO_LOGO = data.league.logo_url

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export default function Landing() {
  const { league, timeline_events } = data
  const summary = leagueSummary(data)

  const foundedYear = league.founded_year
  const latestYear = summary.latestSeasonYear ?? foundedYear

  // Timeline heading range spans the recorded events (falls back to season span).
  const tlFirst = timeline_events[0]?.year ?? foundedYear
  const tlLast = timeline_events[timeline_events.length - 1]?.year ?? latestYear

  const stats = [
    { k: 'Seasons', v: `${summary.currentSeasonNumber}`, sub: `${foundedYear}–${latestYear}` },
    { k: 'Active', v: `${summary.activeMemberCount}`, sub: 'managers' },
    { k: 'All-Time', v: `${summary.allTimeMemberCount}`, sub: 'all-time managers' },
    { k: 'Buy-In', v: `$${summary.currentBuyIn}`, sub: 'current season' },
    {
      k: 'Distributed',
      v: `$${summary.totalPrizeDistributed.toLocaleString()}`,
      sub: 'all-time payouts',
    },
  ]

  return (
    <div className="home">
      {/* ---------- Hero ---------- */}
      <section className="home-hero home-bleed">
        <div className="home-hero__glow" aria-hidden="true" />
        <div className="home-hero__grid" aria-hidden="true" />
        <div className="container home-hero__inner">
          <div className="home-hero__copy rise">
            <div className="home-hero__eyebrow">
              <span className="home-hero__dot" aria-hidden="true" />
              Est. {foundedYear} · {league.city}, {league.state}
            </div>
            <h1 className="home-hero__title">
              {league.name}
              <br />
              <span className="home-hero__title-accent">Record Book.</span>
            </h1>
            <p className="home-hero__desc">{league.description}</p>
            <div className="home-hero__actions">
              <Link className="btn btn--primary" to="/history">
                Explore the history →
              </Link>
              <Link className="btn btn--ghost" to="/roster">
                View the roster
              </Link>
            </div>
          </div>
          <div className="home-hero__logo-wrap">
            <div className="home-hero__logo-glow" aria-hidden="true" />
            {HERO_LOGO ? (
              <img
                className="home-hero__logo"
                src={HERO_LOGO}
                alt={`${league.name} logo`}
              />
            ) : (
              <div className="home-hero__wordmark" aria-hidden="true">
                {league.name}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ---------- Scoreboard ticker ---------- */}
      <section className="ticker home-bleed" aria-label="League at a glance">
        <div className="container ticker__grid">
          {stats.map((s) => (
            <div className="ticker__cell" key={s.k}>
              <div className="ticker__label">{s.k}</div>
              <div className="ticker__value">{s.v}</div>
              <div className="ticker__sub">{s.sub}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- Timeline ---------- */}
      <section className="tl">
        <div className="tl__head">
          <div>
            <div className="kicker tl__kicker">// League timeline</div>
            <h2 className="tl__title">Milestones &amp; rule changes</h2>
          </div>
          <span className="tl__range">
            {tlFirst} — {tlLast}
          </span>
        </div>

        {timeline_events.length === 0 ? (
          <p className="tl__empty">No milestones have been recorded yet.</p>
        ) : (
          <div className="tl__track">
            <div className="tl__spine" aria-hidden="true" />
            <ol className="tl__list">
              {timeline_events.map((event) => (
                <li className="tl__row" key={event.id}>
                  <div className="tl__year">{event.year}</div>
                  <div className="tl__card">
                    <span className="tl__node" aria-hidden="true" />
                    <div className="tl__card-title">{event.title}</div>
                    <p className="tl__card-desc">{event.description}</p>
                  </div>
                  <div className="tl__tag">{capitalize(event.category)}</div>
                </li>
              ))}
            </ol>
          </div>
        )}
      </section>
    </div>
  )
}
