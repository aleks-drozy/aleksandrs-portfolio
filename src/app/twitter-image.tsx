import { homeCard, OG_CONTENT_TYPE, OG_SIZE } from '@/lib/og-copy'
import { renderHomeCard } from '@/lib/og-image'

// The same card as opengraph-image.tsx, for twitter:image (O-01).
export const alt = homeCard().alt
export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE

export default function Image() {
  return renderHomeCard(homeCard())
}
