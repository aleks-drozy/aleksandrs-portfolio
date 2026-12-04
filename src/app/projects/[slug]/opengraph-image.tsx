import { caseStudies } from '@/lib/case-studies'
import { CASE_CARD_ALT, caseCard, OG_CONTENT_TYPE, OG_SIZE } from '@/lib/og-copy'
import { renderCaseCard } from '@/lib/og-image'

// The link preview image for each case study (O-01): its title, one figure
// from the claims ledger and his name, drawn at build time from
// src/lib/og-copy.ts, one per case study. Any other slug answers 404.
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
