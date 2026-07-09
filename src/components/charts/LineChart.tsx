import { useId, useState } from 'react'

// ===========================================================================
// LineChart — hand-rolled, responsive SVG line/area chart (no dependencies).
// ---------------------------------------------------------------------------
// Faithful to the Lodi "Follow the Money" prototype: viewBox 720×300 with
// fixed plot geometry (padL 52, padR 18, padT 18, plot height 246), soft
// vertical area gradient, hollow dots, and an interactive crosshair tooltip
// that snaps to the nearest x-band. Series color is driven by `color` so both
// the cyan buy-in chart and the pine prize-pool chart share one implementation.
// Robust to empty / single-point data.
// ===========================================================================

export interface ChartPoint {
  x: number
  y: number
}

export interface LineChartProps {
  data: ChartPoint[]
  /** viewBox height. Width is always 720 and scales fluidly. Default 300. */
  height?: number
  /** Absolute y-values for the gridlines. Defaults to ~4 nice ticks from 0. */
  yTicks?: number[]
  /** Series color: cyan (`primary`) or pine (`accent`). */
  color: 'primary' | 'accent'
  /** Format x-axis tick labels (e.g. a year → "’15"). */
  formatX?: (x: number) => string
  /** Format y-axis ticks & the tooltip value (e.g. currency). */
  formatY?: (y: number) => string
  /** Draw the line as discrete steps instead of straight segments. */
  stepped?: boolean
  ariaLabel?: string
}

// Fixed plot geometry — lifted verbatim from the prototype.
const VW = 720
const PAD_L = 52
const PAD_R = 18
const PAD_T = 18
const PLOT_H = 246
const PLOT_W = VW - PAD_L - PAD_R // 650

/** `count` round ticks from 0 to a nice ceiling ≥ max (1-2-5 progression). */
export function niceTicks(max: number, count: number): number[] {
  if (!Number.isFinite(max) || max <= 0 || count < 2) {
    return [0, Math.max(1, Math.ceil(max) || 1)]
  }
  const rawStep = max / (count - 1)
  const mag = Math.pow(10, Math.floor(Math.log10(rawStep)))
  const norm = rawStep / mag
  const step = (norm > 5 ? 10 : norm > 2 ? 5 : norm > 1 ? 2 : 1) * mag
  return Array.from({ length: count }, (_, i) => step * i)
}

export default function LineChart({
  data,
  height = 300,
  yTicks,
  color,
  formatX = (x) => `’${String(x).slice(-2)}`,
  formatY = (y) => String(Math.round(y)),
  stepped = false,
  ariaLabel = 'Line chart',
}: LineChartProps) {
  const gradId = useId()
  const [hover, setHover] = useState<number | null>(null)

  if (data.length === 0) {
    return <div className="chart__empty">No data to chart yet.</div>
  }

  const stroke = `var(--color-${color})`
  const tint = (pct: number) =>
    `color-mix(in srgb, ${stroke} ${pct}%, transparent)`

  const ys = data.map((d) => d.y)
  const ticks = yTicks ?? niceTicks(Math.max(...ys), 4)
  const max = Math.max(...ticks, ...ys, 1)

  const n = data.length
  const baseY = PAD_T + PLOT_H
  const cx = (i: number) => (n === 1 ? PAD_L + PLOT_W / 2 : PAD_L + i * (PLOT_W / (n - 1)))
  const cy = (v: number) => PAD_T + (1 - v / max) * PLOT_H

  const pts = data.map((d, i) => ({
    i,
    cx: +cx(i).toFixed(1),
    cy: +cy(d.y).toFixed(1),
    x: d.x,
    y: d.y,
  }))

  const linePath = stepped
    ? pts.reduce(
        (d, p, i) =>
          i === 0
            ? `M${p.cx} ${p.cy}`
            : `${d} L${p.cx} ${pts[i - 1].cy} L${p.cx} ${p.cy}`,
        '',
      )
    : pts.map((p, i) => `${i ? 'L' : 'M'}${p.cx} ${p.cy}`).join(' ')
  const areaPath = `${linePath} L${pts[n - 1].cx} ${baseY} L${pts[0].cx} ${baseY} Z`

  const step = n === 1 ? PLOT_W : PLOT_W / (n - 1)
  const active = hover !== null ? pts[hover] : null

  // Tooltip geometry — clamp inside the plot, flip below the point near the top.
  let tip: { box: string; year: string; val: string; w: number } | null = null
  if (active) {
    const val = formatY(active.y)
    const w = Math.max(112, val.length * 9 + 24)
    const bx = Math.max(PAD_L, Math.min(active.cx - w / 2, VW - PAD_R - w))
    const by = active.cy - 62 < PAD_T ? active.cy + 14 : active.cy - 62
    tip = { box: `translate(${bx.toFixed(1)} ${by.toFixed(1)})`, year: String(active.x), val, w }
  }

  return (
    <div className="chart">
      <svg
        viewBox={`0 0 ${VW} ${height}`}
        role="img"
        aria-label={ariaLabel}
        onMouseLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: tint(color === 'accent' ? 32 : 28) }} />
            <stop offset="1" style={{ stopColor: 'transparent' }} />
          </linearGradient>
        </defs>

        {/* gridlines + y labels */}
        {ticks.map((t) => (
          <g key={t}>
            <line className="chart__grid" x1={PAD_L} x2={VW - PAD_R} y1={cy(t)} y2={cy(t)} />
            <text className="chart__axis-label" x={PAD_L - 8} y={cy(t) + 4} textAnchor="end">
              {formatY(t)}
            </text>
          </g>
        ))}

        {/* area fill + line */}
        <path d={areaPath} fill={`url(#${gradId})`} />
        <path className="chart__line" style={{ stroke }} d={linePath} />

        {/* hollow dots + x labels */}
        {pts.map((p) => (
          <g key={p.i}>
            <circle className="chart__dot" style={{ stroke }} cx={p.cx} cy={p.cy} r={3.4} />
            <text className="chart__axis-label" x={p.cx} y={288} textAnchor="middle">
              {formatX(p.x)}
            </text>
          </g>
        ))}

        {/* crosshair + tooltip */}
        {active && tip && (
          <>
            <line
              className="chart__crosshair"
              style={{ stroke: tint(40), strokeDasharray: '4 4' }}
              x1={active.cx}
              y1={PAD_T}
              x2={active.cx}
              y2={baseY}
            />
            <circle style={{ fill: stroke }} cx={active.cx} cy={active.cy} r={5.5} />
            <g className="chart__tooltip" transform={tip.box}>
              <rect className="chart__tooltip-box" style={{ stroke: tint(45) }} width={tip.w} height={50} rx={8} />
              <text className="chart__tooltip-year" x={12} y={21}>
                {tip.year}
              </text>
              <text className="chart__tooltip-value" x={12} y={39}>
                {tip.val}
              </text>
            </g>
          </>
        )}

        {/* invisible hit bands — snap the tooltip to the nearest x */}
        {pts.map((p) => (
          <rect
            key={p.i}
            className="chart__hit"
            x={+(p.cx - step / 2).toFixed(1)}
            y={PAD_T}
            width={+step.toFixed(1)}
            height={PLOT_H}
            onMouseMove={() => setHover(p.i)}
            onMouseEnter={() => setHover(p.i)}
          />
        ))}
      </svg>
    </div>
  )
}
