import type { ReactNode } from 'react'

// ---------------------------------------------------------------------------
// Layout primitives: Card, Section, PageHeader.
// Presentational only — all styling lives in global.css.
// ---------------------------------------------------------------------------

interface CardProps {
  children: ReactNode
  /** `raised` adds elevation; `flush` removes padding (for edge-to-edge tables). */
  variant?: 'default' | 'raised' | 'flush'
  className?: string
}

export function Card({ children, variant = 'default', className }: CardProps) {
  const variantClass =
    variant === 'raised'
      ? ' card--raised'
      : variant === 'flush'
        ? ' card--flush'
        : ''
  return (
    <div className={`card${variantClass}${className ? ` ${className}` : ''}`}>
      {children}
    </div>
  )
}

interface SectionProps {
  children: ReactNode
  /** Optional heading rendered above the section body. */
  title?: ReactNode
  /** Optional element rendered opposite the title (e.g. a link or filter). */
  action?: ReactNode
}

export function Section({ children, title, action }: SectionProps) {
  return (
    <section className="section">
      {(title || action) && (
        <div className="section__head">
          {title && <h2 className="section__title">{title}</h2>}
          {action && <div className="section__action">{action}</div>}
        </div>
      )}
      {children}
    </section>
  )
}

interface PageHeaderProps {
  title: ReactNode
  eyebrow?: ReactNode
  subtitle?: ReactNode
}

export function PageHeader({ title, eyebrow, subtitle }: PageHeaderProps) {
  return (
    <header className="page-header">
      {eyebrow && <div className="eyebrow page-header__eyebrow">{eyebrow}</div>}
      <h1>{title}</h1>
      {subtitle && <p className="page-header__subtitle">{subtitle}</p>}
    </header>
  )
}
