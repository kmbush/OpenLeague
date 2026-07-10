interface TrophyProps {
  /** Pixel size of the square icon. */
  size?: number
  className?: string
  title?: string
}

/** Inline trophy glyph. Uses currentColor (gold by default via .trophy). */
export default function Trophy({ size = 16, className, title }: TrophyProps) {
  return (
    <svg
      className={`trophy${className ? ` ${className}` : ''}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      role={title ? 'img' : 'presentation'}
      aria-hidden={title ? undefined : true}
    >
      {title && <title>{title}</title>}
      <path d="M6 3h12v2h3v3a4 4 0 0 1-4 4h-.5a6 6 0 0 1-3.5 3.3V19h3.5v2H7.5v-2H11v-3.7A6 6 0 0 1 7.5 12H7a4 4 0 0 1-4-4V5h3V3zm0 4H5v1a2 2 0 0 0 1 1.72V7zm12 0v2.72A2 2 0 0 0 19 8V7h-1z" />
    </svg>
  )
}

interface TrophyRowProps {
  count: number
  /** Above this count, collapse to a single icon with a "×N" label. */
  max?: number
  size?: number
}

/**
 * A run of trophies for a championship count. Small counts render one icon
 * each; large counts collapse to `🏆 ×N` to stay compact and legible.
 */
export function TrophyRow({ count, max = 5, size = 15 }: TrophyRowProps) {
  if (count <= 0) return <span className="dim">—</span>

  const label = `${count} championship${count === 1 ? '' : 's'}`

  if (count > max) {
    return (
      <span className="trophy-row" aria-label={label}>
        <Trophy size={size} />
        <span className="trophy-row__count">×{count}</span>
      </span>
    )
  }

  return (
    <span className="trophy-row" aria-label={label}>
      {Array.from({ length: count }, (_, i) => (
        <Trophy key={i} size={size} />
      ))}
    </span>
  )
}

/** Flame glyph for a season-long high-scorer title. Warm gold via .hs-flame. */
export function HighScorerIcon({ size = 15, className }: { size?: number; className?: string }) {
  return (
    <svg
      className={`hs-flame${className ? ` ${className}` : ''}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 2C9 6 7 8.2 7 12a5 5 0 0 0 10 0c0-2-1-3.7-2-5 0 1.6-1 2.6-1 2.6C14.6 8 13.6 4.6 12 2z" />
    </svg>
  )
}

/** A run of flames — one per season high-scorer title. */
export function HighScorerRow({ count, size = 14 }: { count: number; size?: number }) {
  if (count <= 0) return null
  return (
    <span
      className="hs-row"
      aria-label={`${count} season high-scorer title${count === 1 ? '' : 's'}`}
    >
      {Array.from({ length: count }, (_, i) => (
        <HighScorerIcon key={i} size={size} />
      ))}
    </span>
  )
}
