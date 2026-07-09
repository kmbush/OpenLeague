import { useState } from 'react'
import type { League } from '@/lib/types'

interface BrandProps {
  league: League
  /** Small subtitle under the wordmark, e.g. "RECORD BOOK". */
  sub?: string
}

/**
 * League brand mark: the standalone Sasquatch logo (never inside a container)
 * followed by a wordmark stack. When `logo_url` is missing or fails to load,
 * the wordmark alone carries the brand — never a broken image.
 */
export default function Brand({ league, sub = 'Record Book' }: BrandProps) {
  const [imgOk, setImgOk] = useState(true)
  const showLogo = Boolean(league.logo_url) && imgOk

  return (
    <span className="brand">
      {showLogo && (
        <img
          className="brand__logo"
          src={league.logo_url as string}
          alt=""
          aria-hidden="true"
          onError={() => setImgOk(false)}
        />
      )}
      <span className="brand__word">
        <span className="brand__name">{league.name}</span>
        {sub && <span className="brand__sub">{sub}</span>}
      </span>
    </span>
  )
}
