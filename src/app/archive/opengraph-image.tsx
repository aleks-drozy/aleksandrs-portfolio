import { homeCard, OG_CONTENT_TYPE, OG_SIZE } from '@/lib/og-copy'
import { renderHomeCard } from '@/lib/og-image'

// /archive shows the homepage card (O-01): a route that sets its own Open
// Graph fields does not inherit the image of the route above it.
export const alt = homeCard().alt
export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE

export default function Image() {
  return renderHomeCard(homeCard())
}
