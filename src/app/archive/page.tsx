import type { Metadata } from 'next'
import Link from 'next/link'
import { ProjectLinks } from '@/components/ProjectLinks'
import { MAIN_ID } from '@/components/SkipLink'
import { site } from '@/lib/data'
import { archiveIntro, archiveList } from '@/lib/exhibit-gate'

// /archive (plan sections 3 and 4.5): every project outside Selected work as a
// ledger row: its name, its status in words, one line, and the Case study,
// Source and Live links where they exist. An exhibit Alex cannot walk through
// yet joins the end of the list (src/lib/exhibit-gate.ts).

const CONTAINER = 'mx-auto w-full max-w-[1180px] px-6 sm:px-8'

export const metadata: Metadata = {
  title: 'Archive | Aleksandrs Drozdovs',
  description:
    'Projects outside Selected work, each with its status in words, one line, and links to its case study, source and live page where they exist.',
  alternates: { canonical: '/archive' },
}

export default function ArchivePage() {
  const archive = archiveList()
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-hair bg-paper">
        <nav aria-label="Primary" className={`${CONTAINER} flex h-16 items-center justify-between gap-4`}>
          <Link href="/" className="font-mono text-[13px] font-semibold tracking-[0.04em] text-ink">
            A<span className="text-cobalt">·</span>DROZDOVS
          </Link>
          <div className="flex items-center gap-5">
            <Link href="/#work" className="inline-flex min-h-6 items-center font-mono text-xs uppercase tracking-[0.08em] text-ink-3 hover:text-cobalt">
              All work
            </Link>
            {/* Below 640 px the row keeps All work and the CV, so it never scrolls sideways at 320. */}
            <Link href="/#contact" className="hidden min-h-6 items-center font-mono text-xs uppercase tracking-[0.08em] text-ink-3 hover:text-cobalt sm:inline-flex">
              Contact
            </Link>
            <a href={site.cvUrl} download={site.cvFileName} className="btn btn-ghost !min-h-9 !px-4 text-xs">
              CV
            </a>
          </div>
        </nav>
      </header>

      <main id={MAIN_ID} tabIndex={-1}>
        <div className={`${CONTAINER} py-16 md:py-20`}>
          <span className="eyebrow">Archive</span>
          <h1 className="mt-4 text-balance font-serif text-[clamp(2rem,5vw,3.25rem)] font-medium leading-[1.05] tracking-[-0.02em]">
            The rest of the ledger
          </h1>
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

      <footer className="border-t border-hair">
        <div className={`${CONTAINER} flex flex-col items-center justify-between gap-3 py-9 font-mono text-[11px] tracking-[0.04em] text-ink-3 sm:flex-row`}>
          <span>© 2026 Aleksandrs Drozdovs</span>
          <Link href="/" className="hover:text-cobalt">
            aleksandrs-portfolio.vercel.app
          </Link>
        </div>
      </footer>
    </>
  )
}
