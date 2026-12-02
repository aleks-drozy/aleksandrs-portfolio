import type { Metadata } from 'next'
import Link from 'next/link'
import { SiteFooter } from '@/components/SiteFooter'
import { SiteHeader } from '@/components/SiteHeader'
import { MAIN_ID } from '@/components/SkipLink'
import { notFoundMetadata } from '@/lib/metadata'

// Any address the site does not have (S-06). It answers 404 and Next.js marks
// it noindex (both set by Next.js for a not-found page). It has the shared
// header and footer like every route (A-04, A-20), and main#main, so the skip
// link from the root layout has a target here too (A-02).
export const metadata: Metadata = notFoundMetadata()

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id={MAIN_ID} tabIndex={-1} className="mx-auto w-full max-w-[820px] px-6 py-24 sm:px-8 md:py-32">
        <span className="eyebrow">Not found</span>
        <h1 className="mt-4 text-balance font-serif text-[clamp(2rem,5vw,3.25rem)] font-medium leading-[1.05] tracking-[-0.02em]">
          There is no page at this address.
        </h1>
        <p className="mt-5 max-w-[60ch] leading-relaxed text-ink-2">
          The link may be old or mistyped. Everything on the site starts from the homepage.
        </p>
        <Link href="/" className="btn btn-primary mt-8">
          Go to the homepage
        </Link>
      </main>
      <SiteFooter />
    </>
  )
}
