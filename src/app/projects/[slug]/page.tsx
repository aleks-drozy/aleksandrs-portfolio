import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { caseStudies, getCaseStudy } from '@/lib/case-studies'
import { howBuiltLine } from '@/lib/how-built'
import { howBuiltFor } from '@/lib/exhibit-order'
import { EquityCurve } from '@/components/EquityCurve'
import { IdentityLine } from '@/components/IdentityLine'
import { ReadingRule } from '@/components/ReadingRule'
import { SiteFooter } from '@/components/SiteFooter'
import { SiteHeader } from '@/components/SiteHeader'
import { MAIN_ID } from '@/components/SkipLink'
import { site } from '@/lib/data'
import { caseStudyMetadata } from '@/lib/metadata'

const CONTAINER = 'mx-auto w-full max-w-[820px] px-6 sm:px-8'

const HAS_NUMBER = /\d/

// The stat grid takes as many columns as it has stats, so a row is always
// full and no empty cell shows the hairline background (2 and 4 stats go two
// across first; 4 go four across from 1024).
const STAT_COLUMNS: Record<number, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 sm:grid-cols-2',
  3: 'grid-cols-1 sm:grid-cols-3',
  4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
}

export function generateStaticParams() {
  return caseStudies.map((c) => ({ slug: c.slug }))
}

// Its own canonical address, title, description and link preview fields;
// noindex for Speed-to-Lead (WP-13, src/lib/metadata.ts).
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  return caseStudyMetadata(slug)
}

export default async function CaseStudyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const cs = getCaseStudy(slug)
  if (!cs) notFound()
  // Lead A only for an exhibit keyed lead-a (src/lib/exhibit-order.ts).
  const howBuilt = howBuiltLine(howBuiltFor(cs.slug, cs.howBuilt))

  return (
    <>
      {/* The shared header, outside main so the skip link passes it (A-02),
          with the reading position under it. */}
      <SiteHeader>
        <ReadingRule />
      </SiteHeader>

      <main id={MAIN_ID} tabIndex={-1}>
        <article className={`${CONTAINER} py-16 md:py-20`}>
          <span className="eyebrow">{cs.kicker}</span>
          <h1 className="mt-4 text-balance font-serif text-[clamp(2rem,5vw,3.25rem)] font-medium leading-[1.05] tracking-[-0.02em]">
            {cs.title}
          </h1>
          {/* A reader who lands here from a shared link sees whose page it is (plan section 3). */}
          <IdentityLine />

          {/* meta strip */}
          <dl className="mt-7 flex flex-wrap gap-x-10 gap-y-4 border-y border-hair py-5 font-mono text-xs uppercase tracking-[0.08em]">
            <div>
              <dt className="text-ink-3">Year</dt>
              <dd className="mt-1 text-ink">{cs.year}</dd>
            </div>
            {cs.timeline && (
              <div>
                <dt className="text-ink-3">Status</dt>
                <dd className="mt-1 text-ink">{cs.timeline}</dd>
              </div>
            )}
          </dl>

          {/* how it was built: approved constants only, in sentence-case body type */}
          {howBuilt && (
            <p className="mt-5 max-w-[64ch] leading-relaxed text-ink-2">
              <span className="font-medium text-ink">How it was built:</span> {howBuilt}
            </p>
          )}

          {/* stack + links */}
          <div className="mt-6 flex flex-wrap gap-2">
            {cs.stack.map((s) => (
              <span key={s} className="rounded-sm border border-hair px-2.5 py-1 font-mono text-xs text-ink-3">
                {s}
              </span>
            ))}
          </div>
          {cs.links.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-3.5">
              {cs.links.map((l) => (
                <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
                  {l.label}
                  <span aria-hidden="true">↗</span>
                </a>
              ))}
            </div>
          )}

          {/* metrics: one column on a phone, so no value or label is squeezed.
              A value with a number in it never breaks across lines; a value in
              words, such as a verdict, may wrap between them in a narrow cell. */}
          {cs.metrics && (
            <div className={`mt-10 grid gap-px overflow-hidden rounded-sm border border-hair bg-hair ${STAT_COLUMNS[cs.metrics.length] ?? STAT_COLUMNS[4]}`}>
              {cs.metrics.map((m) => (
                <div key={m.label} className="bg-surface px-4 py-5">
                  <div
                    data-stat-value
                    className={`${HAS_NUMBER.test(m.value) ? 'whitespace-nowrap ' : ''}font-serif text-[1.6rem] leading-none tracking-[-0.01em] text-cobalt`}
                  >
                    {m.value}
                  </div>
                  <div className="mt-2 font-mono text-xs uppercase tracking-[0.08em] text-ink-3">{m.label}</div>
                </div>
              ))}
            </div>
          )}

          {/* equity curve */}
          {cs.hasEquityCurve && (
            <div className="mt-10">
              <EquityCurve />
            </div>
          )}

          {/* sections */}
          <div className="mt-14 flex flex-col gap-12">
            {cs.sections.map((s) => (
              <section key={s.heading}>
                <h2 className="font-serif text-[1.5rem] font-medium tracking-[-0.01em]">{s.heading}</h2>
                {s.paragraphs?.map((p, i) => (
                  <p key={i} className="mt-3 leading-relaxed text-ink-2">
                    {p}
                  </p>
                ))}
                {s.bullets && (
                  <ul className="marker-list mt-3 flex flex-col gap-2.5">
                    {s.bullets.map((b, i) => (
                      <li key={i} className="pl-5 leading-relaxed text-ink-2">
                        {b}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>

          {/* footer nav */}
          <div className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-hair pt-8">
            <Link href="/#work" className="inline-flex min-h-6 items-center font-mono text-xs uppercase tracking-[0.08em] text-cobalt hover:underline">
              <span aria-hidden="true">←&nbsp;</span>Back to all work
            </Link>
            <a href={`mailto:${site.email}`} className="btn btn-primary">
              Get in touch
              <span aria-hidden="true">→</span>
            </a>
          </div>
        </article>
      </main>

      <SiteFooter />
    </>
  )
}
