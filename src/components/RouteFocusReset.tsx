'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'

// R-03 (plan section 5.6, WP-11a): after a client-side route change the link
// that was followed is gone, and Next.js leaves focus alone, so the browser
// would carry on tabbing from wherever that link used to be. This moves the
// focus start to where a fresh load of the new address would put it:
//   - the element the address's fragment names, when it has one (from a case
//     study, "Back to all work" goes to /#work, and the next Tab goes into
//     #work, not back to the top of the page);
//   - otherwise the top of the document, so the first Tab stop is the skip link.
// Nothing is announced or scrolled here: the route announcer and Next.js do that.
export function RouteFocusReset() {
  const pathname = usePathname()
  const first = useRef(true)

  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    const id = decodeURIComponent(window.location.hash.slice(1))
    const target = id ? document.getElementById(id) : null
    if (target) {
      // A focus start, not a Tab stop: tabindex -1 only while it holds focus.
      const had = target.hasAttribute('tabindex')
      if (!had) {
        target.setAttribute('tabindex', '-1')
        target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true })
      }
      target.focus({ preventScroll: true })
      return
    }
    const body = document.body
    body.setAttribute('tabindex', '-1')
    body.focus({ preventScroll: true })
    body.removeAttribute('tabindex')
  }, [pathname])

  return null
}
