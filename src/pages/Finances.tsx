import LineChart, { niceTicks } from '@/components/charts/LineChart'
import AreaChart from '@/components/charts/AreaChart'
import { data } from '@/lib/data'
import {
  buyInByYear,
  cumulativePrizePool,
  houseRake,
  managerFinances,
} from '@/lib/stats'
import './finances.css'

// "$1,240" — plain integer dollars.
const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`
// "$3k" / "$0.5k" / "$0" — compact thousands for the prize-pool axis.
const usdK = (n: number) => (n === 0 ? '$0' : `$${n / 1000}k`)
// "’15" — two-digit year with a leading curly apostrophe.
const shortYear = (y: number) => `’${String(y).slice(-2)}`

export default function Finances() {
  const finances = managerFinances(data)
  const tracked = finances.filter((f) => f.manager.tracked !== false)
  const departed = finances.length - tracked.length

  const buyIns = buyInByYear(data)
  const pool = cumulativePrizePool(data)

  // --- chart 1: buy-in by season -----------------------------------------
  const buyData = buyIns.map((p) => ({ x: p.year, y: p.buyIn }))
  const firstBuyIn = buyIns[0]?.buyIn ?? 0
  const lastBuyIn = buyIns[buyIns.length - 1]?.buyIn ?? 0
  const buyGrowth = firstBuyIn > 0 ? Math.round(((lastBuyIn - firstBuyIn) / firstBuyIn) * 100) : 0
  const buyTicks = niceTicks(Math.max(...buyIns.map((p) => p.buyIn), 0), 4)

  // --- chart 2: cumulative prize pool ------------------------------------
  const poolData = pool.map((p) => ({ x: p.year, y: p.cumulative }))
  const poolTotal = pool[pool.length - 1]?.cumulative ?? 0
  const poolTicks = niceTicks(poolTotal, 5)

  // --- summary cards (net-based, across all tracked — not the table order) --
  const top = tracked[0]
  const bottom = tracked[tracked.length - 1]
  const signed = (n: number) => (n >= 0 ? `+$${n.toLocaleString('en-US')}` : `−$${Math.abs(n).toLocaleString('en-US')}`)

  // Table order: active managers first, then by net within each group.
  const activeRank = (f: (typeof tracked)[number]) => (f.manager.status === 'active' ? 0 : 1)
  const tableRows = [...tracked].sort((a, b) => activeRank(a) - activeRank(b) || b.net - a.net)

  // House rake is derived: buy-ins collected minus prize money paid out.
  const { rake, collected } = houseRake(data)
  const rakePct = collected > 0 ? Math.round((rake / collected) * 100) : 0
  const rakeDetail =
    rake === 0
      ? '100% of every pool paid back out'
      : rake > 0
        ? `${rakePct}% held back — payouts don't cover the pool`
        : `pays out ${usd(-rake)} more than it collects`

  return (
    <>
      <header className="fin-head">
        <div className="kicker kicker--accent">// The ledger</div>
        <h1>Follow the Money</h1>
        <p className="fin-head__sub">
          {usd(poolTotal)} has cycled through this league since {data.league.founded_year}
          {rake === 0 ? ' — every dollar paid back out' : ''}. Here's who's up, who's down, and
          how the stakes have climbed.
        </p>
      </header>

      <section className="fin-cards">
        {top && (
          <article className="card fin-card">
            <div className="fin-card__label">Most profitable</div>
            <div className={`fin-card__value ${top.net >= 0 ? 'is-profit' : 'is-loss'}`}>
              {signed(top.net)}
            </div>
            <div className="fin-card__detail">{top.manager.display_name}</div>
          </article>
        )}
        {bottom && (
          <article className="card fin-card">
            <div className="fin-card__label">Deepest hole</div>
            <div className={`fin-card__value ${bottom.net >= 0 ? 'is-profit' : 'is-loss'}`}>
              {signed(bottom.net)}
            </div>
            <div className="fin-card__detail">{bottom.manager.display_name}</div>
          </article>
        )}
        <article className="card fin-card">
          <div className="fin-card__label">House rake</div>
          <div className={`fin-card__value ${rake === 0 ? 'is-primary' : 'is-loss'}`}>
            {usd(rake)}
          </div>
          <div className="fin-card__detail">{rakeDetail}</div>
        </article>
      </section>

      <section className="fin-charts">
        <article className="card fin-chart-card">
          <header className="fin-chart-head">
            <div>
              <div className="fin-chart-head__label">Buy-in by season</div>
              <div className="fin-chart-head__title">The stakes climb</div>
            </div>
            <div className="fin-chart-head__figure">
              <div className="fin-chart-head__value is-primary">{usd(lastBuyIn)}</div>
              <div className="fin-chart-head__delta is-accent">
                {buyGrowth >= 0 ? '+' : '−'}
                {Math.abs(buyGrowth)}% since {shortYear(buyIns[0]?.year ?? 0)}
              </div>
            </div>
          </header>
          <LineChart
            data={buyData}
            color="primary"
            yTicks={buyTicks}
            formatX={shortYear}
            formatY={usd}
            ariaLabel="Season buy-in over time"
          />
        </article>

        <article className="card fin-chart-card">
          <header className="fin-chart-head">
            <div>
              <div className="fin-chart-head__label">Cumulative prize pool</div>
              <div className="fin-chart-head__title">Total money moved</div>
            </div>
            <div className="fin-chart-head__figure">
              <div className="fin-chart-head__value is-accent">{usd(poolTotal)}</div>
              <div className="fin-chart-head__delta">{pool.length} seasons</div>
            </div>
          </header>
          <AreaChart
            data={poolData}
            color="accent"
            yTicks={poolTicks}
            formatX={shortYear}
            formatY={usdK}
            ariaLabel="Cumulative prize pool over time"
          />
        </article>
      </section>

      <section className="fin-table">
        <div className="fin-section-head">
          <h2>Career P&amp;L</h2>
          <span className="fin-section-head__meta">active first, then by net · {tracked.length} tracked managers</span>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Manager</th>
                <th className="is-numeric">Buy-ins</th>
                <th className="is-numeric">Winnings</th>
                <th className="is-numeric" title="Weeks won as weekly high scorer">High Wks</th>
                <th className="is-numeric">Net P/L</th>
                <th className="is-numeric">ROI</th>
              </tr>
            </thead>
            <tbody>
              {tableRows.map((f, i) => {
                const up = f.net >= 0
                const roiPct = Math.round(f.roi * 100)
                return (
                  <tr key={f.manager.id}>
                    <td className="fin-rank">{String(i + 1).padStart(2, '0')}</td>
                    <td className="fin-name">{f.manager.display_name}</td>
                    <td className="is-numeric fin-buyins">{usd(f.totalBuyIns)}</td>
                    <td className="is-numeric">{usd(f.totalWinnings)}</td>
                    <td className="is-numeric">{f.highWeeks || '—'}</td>
                    <td className="is-numeric">
                      <span className={`fin-net ${up ? 'is-profit' : 'is-loss'}`}>
                        <span className="fin-net__dot" />
                        {up ? '+$' : '−$'}
                        {Math.abs(f.net).toLocaleString('en-US')}
                      </span>
                    </td>
                    <td className="is-numeric">
                      <span className={`fin-roi ${up ? 'is-profit' : 'is-loss'}`}>
                        {up ? '+' : '−'}
                        {Math.abs(roiPct)}%
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <p className="fin-footnote">
          Winnings = prize payouts received. Departed managers ({departed}) not shown; their buy-ins
          account for the balance of the pool.
        </p>
      </section>
    </>
  )
}
