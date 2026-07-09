import type { ReactNode } from 'react'

interface StatTileProps {
  label: ReactNode
  value: ReactNode
  sublabel?: ReactNode
  tone?: 'default' | 'positive' | 'negative' | 'accent'
}

/** A single headline metric: big tabular number over a small caps label. */
export default function StatTile({
  label,
  value,
  sublabel,
  tone = 'default',
}: StatTileProps) {
  const toneClass = tone === 'default' ? '' : ` stat-tile--${tone}`
  return (
    <div className={`stat-tile${toneClass}`}>
      <span className="stat-tile__label">{label}</span>
      <span className="stat-tile__value">{value}</span>
      {sublabel && <span className="stat-tile__sub">{sublabel}</span>}
    </div>
  )
}
