'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'

// R-03 (plan section 5.6, WP-11a): after a client-side route change the link
// that was followed is gone, and Next.js leaves focus alone, so the browser
// would carry on tabbing from wherever that link used to be. This moves the
// focus start to the top of the document instead, so the first Tab stop on the
// new page is its skip link, as on a fresh load. Nothing is announced or
// scrolled here: the route announcer and Next.js do that.
export function RouteFocusReset() {
  const pathname = usePathname()
  const first = useRef(true)

  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    const body = document.body
    body.setAttribute('tabindex', '-1')
    body.focus({ preventScroll: true })
    body.removeAttribute('tabindex')
  }, [pathname])

  return null
}
