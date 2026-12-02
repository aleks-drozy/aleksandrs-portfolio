import { caseStudies } from '@/lib/case-studies'
import { CASE_CARD_ALT, caseCard, OG_CONTENT_TYPE, OG_SIZE } from '@/lib/og-copy'
import { renderCaseCard } from '@/lib/og-image'

// The same card as opengraph-image.tsx, for twitter:image (O-01).
export const alt = CASE_CARD_ALT
export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE
export const dynamicParams = false

export function generateStaticParams() {
  return caseStudies.map((cs) => ({ slug: cs.slug }))
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  return renderCaseCard(caseCard(slug))
}
