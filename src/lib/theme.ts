// ---------------------------------------------------------------------------
// Theme application. Pushes the league's brand colors into CSS custom
// properties on :root, deriving translucent "soft" variants for backgrounds.
// Invalid/missing hex values are left unset rather than throwing.
// ---------------------------------------------------------------------------

import type { Theme } from './types'

/**
 * Convert `#rrggbb` or `#rgb` to an `rgba(...)` string at the given alpha.
 * Returns null for anything that isn't a valid 3- or 6-digit hex color.
 */
export function hexToRgba(hex: string, alpha: number): string | null {
  const match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim())
  if (!match) return null

  let body = match[1]
  if (body.length === 3) {
    body = body[0] + body[0] + body[1] + body[1] + body[2] + body[2]
  }
  const r = parseInt(body.slice(0, 2), 16)
  const g = parseInt(body.slice(2, 4), 16)
  const b = parseInt(body.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

const SOFT_ALPHA = 0.14

/** Apply theme colors (and derived soft variants) to :root. */
export function applyTheme(theme: Theme): void {
  const root = document.documentElement.style
  const channels: Array<[string, string]> = [
    ['primary', theme.primary],
    ['accent', theme.accent],
    ['secondary', theme.secondary],
  ]

  for (const [name, hex] of channels) {
    if (!hex) continue
    root.setProperty(`--color-${name}`, hex)
    const soft = hexToRgba(hex, SOFT_ALPHA)
    if (soft) root.setProperty(`--color-${name}-soft`, soft)
  }
}
