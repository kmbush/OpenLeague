import LineChart, { type LineChartProps } from './LineChart'

// ===========================================================================
// AreaChart — cumulative-series variant of the shared chart.
// ---------------------------------------------------------------------------
// In the prototype both charts are the same primitive (line + soft area
// gradient + crosshair tooltip); the only differences are the series color
// and the data. Rather than duplicate ~150 lines of coordinate math and
// tooltip geometry, AreaChart delegates to LineChart. The distinct name keeps
// call sites self-documenting (e.g. cumulative prize pool = an area chart).
// ===========================================================================

export type { ChartPoint, LineChartProps } from './LineChart'

export type AreaChartProps = Omit<LineChartProps, 'stepped'>

export default function AreaChart(props: AreaChartProps) {
  return <LineChart {...props} stepped={false} />
}
