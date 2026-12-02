import { homeCard, OG_CONTENT_TYPE, OG_SIZE } from '@/lib/og-copy'
import { renderHomeCard } from '@/lib/og-image'

// The link preview image for the homepage (O-01), drawn at build time from
// src/lib/og-copy.ts. The not-found page, which sets no Open Graph fields of
// its own, shows it too; /archive has its own copy.
export const alt = homeCard().alt
export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE

export default function Image() {
  return renderHomeCard(homeCard())
}
