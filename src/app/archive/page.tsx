import type { Metadata } from 'next'
import Link from 'next/link'
import { IdentityLine } from '@/components/IdentityLine'
import { ProjectLinks } from '@/components/ProjectLinks'
import { SiteFooter } from '@/components/SiteFooter'
import { SiteHeader } from '@/components/SiteHeader'
import { MAIN_ID } from '@/components/SkipLink'
import { archiveIntro, archiveList } from '@/lib/exhibit-order'
import { archiveMetadata } from '@/lib/metadata'

// /archive (plan sections 3 and 4.5): every project outside Selected work as a
// ledger row: its name, its status in words, one line, and the Case study,
// Source and Live links where they exist. An exhibit keyed to the archive
// joins the end of the list (src/lib/exhibit-order.ts).

const CONTAINER = 'mx-auto w-full max-w-[1180px] px-6 sm:px-8'

// Title, description, canonical and link preview fields (WP-13).
export const metadata: Metadata = archiveMetadata()

export default function ArchivePage() {
  const archive = archiveList()
  return (
    <>
      <SiteHeader />

      <main id={MAIN_ID} tabIndex={-1}>
        <div className={`${CONTAINER} py-16 md:py-20`}>
          <span className="eyebrow">Archive</span>
          <h1 className="mt-4 text-balance font-serif text-[clamp(2rem,5vw,3.25rem)] font-medium leading-[1.05] tracking-[-0.02em]">
            The rest of the ledger
          </h1>
          <IdentityLine />
          <p className="mt-5 max-w-[60ch] leading-relaxed text-ink-2">{archiveIntro()}</p>

          <ul className="mt-12 border-b border-hair">
            {archive.map((p) => (
              <li
                key={p.slug}
                className="grid grid-cols-1 gap-x-10 gap-y-2 border-t border-hair py-6 md:grid-cols-[minmax(0,17rem)_minmax(0,1fr)]"
              >
                <div>
                  <h2 className="font-serif text-[1.25rem] font-medium leading-snug tracking-[-0.01em]">
                    <Link href={`/projects/${p.slug}`} className="transition-colors hover:text-cobalt">
                      {p.title}
                    </Link>
                  </h2>
                  <p className="mt-1 text-sm text-ink-3">{p.status}</p>
                </div>
                <div>
                  <p className="max-w-[64ch] text-[0.95rem] leading-relaxed text-ink-2">{p.line}</p>
                  <ProjectLinks slug={p.slug} title={p.title} className="mt-2" />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </main>

      <SiteFooter />
    </>
  )
}
