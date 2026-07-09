import type { ReactNode } from 'react'
import type { ManagerStatus } from '@/lib/types'

type BadgeVariant = ManagerStatus | 'neutral' | 'accent'

interface BadgeProps {
  children: ReactNode
  /** Manager status maps to a color; `neutral`/`accent` for generic use. */
  variant?: BadgeVariant
}

/** Small status pill. Manager statuses get their own semantic colors. */
export default function Badge({ children, variant = 'neutral' }: BadgeProps) {
  return <span className={`badge badge--${variant}`}>{children}</span>
}

/** Convenience wrapper that renders a manager status badge from its status. */
export function StatusBadge({ status }: { status: ManagerStatus }) {
  return <Badge variant={status}>{status}</Badge>
}
