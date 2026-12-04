import { Fragment } from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { SiteHeader } from '@/components/SiteHeader'
import { SiteFooter } from '@/components/SiteFooter'
import { Hero } from '@/components/Hero'
import { OptionSurfacePanel } from '@/components/OptionSurfacePanel'
import { VolSmilePanel } from '@/components/VolSmilePanel'
import { Disclosure } from '@/components/Disclosure'
import { SectionHeader } from '@/components/SectionHeader'
import { ProjectLinks } from '@/components/ProjectLinks'
import { AgentBuiltBlock } from '@/components/AgentBuiltBlock'
import { MAIN_ID } from '@/components/SkipLink'
import {
  site,
  contactParagraph,
  verdicts,
  verdictsTitle,
  ossIntro,
  ossContributions,
  experience,
  education,
  skillGroups,
  STRONGEST_LANGUAGE,
  character,
} from '@/lib/data'
import { getCaseStudy } from '@/lib/case-studies'
import { homeMetadata, jsonLdScript, profilePageJsonLd } from '@/lib/metadata'
import { shortStatus } from '@/lib/statuses'
import {
  archiveList,
  archiveTitle,
  HOW_THESE_WERE_BUILT,
  selectedWork,
  selectedWorkNote,
  selectedWorkTitle,
} from '@/lib/exhibit-order'

const CONTAINER = 'mx-auto w-full max-w-[1180px] px-6 sm:px-8'

// Every section below the first screen has the same rhythm: 80 px above and
// below at every width (M-09 asks for a shorter page than at c2d2176).
const SECTION = `${CONTAINER} py-20`

// Blocks below the first screen rise 8 px as they scroll into view. CSS only
// (globals.css): without the feature, or with reduced motion, they simply
// sit in place. Opacity is never touched. The hero, the Selected work header,
// the first exhibit row, Contact and the footer never carry it (plan WP-09).
const FADE = 'scroll-fade'

const [emailUser, emailDomain] = site.email.split('@')

// Selected work and the archive follow the exhibit order (src/lib/exhibit-order.ts).
const work = selectedWork()
const archive = archiveList()

// Title, description, canonical and link preview fields (WP-13).
export const metadata: Metadata = homeMetadata()

export default function Home() {
  return (
    <>
      {/* A ProfilePage about a Person: city only, no phone (S-05). */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(profilePageJsonLd()) }} />
      <SiteHeader home />

      {/* The skip link's target (A-02). The header stays outside main. */}
      <main id={MAIN_ID} tabIndex={-1}>
        {/* ---------- HERO: the first screen (plan section 3) ---------- */}
        <Hero container={CONTAINER} />

        {/* ---------- SELECTED WORK ---------- */}
        <section id="work">
          <div className={SECTION}>
            <SectionHeader eyebrow="Selected work" title={selectedWorkTitle()} index="EVIDENCE" />

            {/* One note for every exhibit: lead B until every listed exhibit is lead A. */}
            <p className="-mt-4 mb-10 max-w-[64ch] text-[0.95rem] leading-relaxed text-ink-2">
              <span className="font-medium text-ink">{HOW_THESE_WERE_BUILT}</span> {selectedWorkNote()}
            </p>

            <div>
              {work.map((ex, i) => {
                return (
                <Fragment key={ex.slug}>
                <article
                  className={`grid grid-cols-1 items-start gap-7 py-7 md:grid-cols-[100px_1fr_auto] ${
                    i === 0 ? 'border-t border-ink' : `border-t border-hair ${FADE}`
                  }`}
                >
                  <div className="pt-1 font-mono text-xs tracking-[0.06em] text-cobalt">
                    {ex.label}
                    <span className="mt-1.5 block text-xs uppercase tracking-[0.08em] text-ink-3">{ex.kicker}</span>
                  </div>

                  <div>
                    <h3 className="font-serif text-[1.45rem] font-medium leading-tight tracking-[-0.01em]">
                      <Link href={`/projects/${ex.slug}`} className="transition-colors hover:text-cobalt">
                        {ex.title}
                      </Link>
                    </h3>
                    <p className="mt-2 max-w-[64ch] text-[0.95rem] leading-relaxed text-ink-2">{ex.line}</p>
                    <div className="mt-3.5 flex flex-wrap gap-2">
                      {ex.tags.map((t) => (
                        <span key={t} className="rounded-sm border border-hair px-2.5 py-1 font-mono text-xs text-ink-3">
                          {t}
                        </span>
                      ))}
                    </div>
                    <ProjectLinks slug={ex.slug} title={ex.title} className="mt-3" />
                  </div>

                  {ex.stats && (
                    <div className="flex flex-wrap gap-x-6 gap-y-4 md:flex-col md:flex-nowrap md:gap-4 md:pt-1 md:text-right">
                      {ex.stats.map((s) => (
                        <div key={s.label}>
                          <div data-stat-value className="whitespace-nowrap font-serif text-[1.35rem] leading-none tracking-[-0.01em] text-ink">
                            {s.value}
                          </div>
                          <div className="mt-1 font-mono text-xs uppercase tracking-[0.08em] text-ink-3">{s.label}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </article>
                {ex.slug === 'options-pricing-engine' && (
                  <div className="mb-2 md:ml-[128px]">
                    <Disclosure label="Fig. 02a · Live Black-Scholes price surface" hint="Interactive · WebGL">
                      <OptionSurfacePanel />
                    </Disclosure>
                    <Disclosure label="Fig. 02b · SPY implied-volatility smile" hint="Real chain snapshot · WebGL">
                      <VolSmilePanel />
                    </Disclosure>
                  </div>
                )}
                </Fragment>
                )
              })}
            </div>

            {/* The studies behind the hero number (plan section 4.2): a plain list, not more exhibits. */}
            <div id="verdicts" className="mt-14 border-t border-ink pt-7">
              <h3 className="max-w-[40ch] text-balance font-serif text-[1.3rem] font-medium leading-snug tracking-[-0.01em]">
                {verdictsTitle}
              </h3>
              <ul className="mt-5">
                {verdicts.map((v) => (
                  <li
                    key={v.slug}
                    className="grid grid-cols-1 gap-x-8 gap-y-1 border-t border-hair py-3 md:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] md:items-baseline"
                  >
                    <Link
                      href={`/projects/${v.slug}`}
                      className="inline-flex min-h-6 items-center self-start font-medium text-ink transition-colors hover:text-cobalt md:self-baseline"
                    >
                      {v.study}
                    </Link>
                    <span className="text-[0.95rem] leading-relaxed text-ink-2">{v.verdict}</span>
                  </li>
                ))}
              </ul>
            </div>

          </div>
        </section>

        {/* ---------- OPEN SOURCE ---------- */}
        <section id="open-source" className="border-t border-hair">
          <div className={SECTION}>
            <SectionHeader eyebrow="Open source" title="Merged upstream by other teams’ maintainers." index="UPSTREAM" />

            <p className={`-mt-4 mb-10 max-w-[64ch] text-[0.95rem] leading-relaxed text-ink-2 ${FADE}`}>{ossIntro}</p>

            <div>
              {ossContributions.map((c, i) => (
                <article
                  key={c.prUrl}
                  className={`grid grid-cols-1 items-start gap-4 py-6 md:grid-cols-[180px_1fr_auto] md:gap-7 ${FADE} ${
                    i === 0 ? 'border-t border-ink' : 'border-t border-hair'
                  }`}
                >
                  <div className="pt-0.5 font-mono text-xs tracking-[0.06em] text-cobalt">
                    {c.repo}
                    <span className="mt-1.5 block text-xs uppercase tracking-[0.08em] text-ink-3">{c.org}</span>
                    <span className="mt-1 block text-xs uppercase tracking-[0.08em] text-ink-3">
                      Merged {c.merged}
                    </span>
                  </div>
                  <p className="max-w-[64ch] text-[0.95rem] leading-relaxed text-ink-2">{c.summary}</p>
                  <a
                    href={c.prUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-6 items-center font-mono text-xs text-cobalt hover:underline md:min-h-0 md:pt-0.5"
                  >
                    PR {c.prNumber}
                    <span aria-hidden="true">&nbsp;↗</span>
                  </a>
                </article>
              ))}
            </div>

          </div>
        </section>

        {/* ---------- EXPERIENCE & EDUCATION ---------- */}
        <section id="experience" className="border-t border-hair">
          <div className={SECTION}>
            <SectionHeader eyebrow="Track record" title="Real work, research, and pressure." index="RECORD" />

            <div className="grid grid-cols-1 gap-14 md:grid-cols-2">
              <div>
                {experience.map((e, i) => (
                  <div key={e.org} className={`py-5 ${FADE} ${i === 0 ? '' : 'border-t border-hair'}`}>
                    <div className="font-mono text-xs tracking-[0.06em] text-ink-3">
                      {e.when} · {e.location}
                    </div>
                    <h3 className="mt-1.5 font-semibold">{e.role}</h3>
                    <div className="text-sm text-cobalt">{e.org}</div>
                    <ul className="marker-list mt-3 flex flex-col gap-2">
                      {e.bullets.map((b, bi) => (
                        <li key={bi} className="pl-4 text-sm leading-relaxed text-ink-2">
                          {b.text}
                          {b.note && <span className="mt-1 block text-[13px] text-ink-3">{b.note}</span>}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              <div>
                <div className={`py-5 ${FADE}`}>
                  <div className="font-mono text-xs tracking-[0.06em] text-ink-3">
                    {education.when} · {education.location}
                  </div>
                  <h3 className="mt-1.5 font-semibold">
                    {education.degree}, {education.honours}
                  </h3>
                  <div className="text-sm text-cobalt">{education.org}</div>
                  <p className="mt-3 text-sm leading-relaxed text-ink-2">{education.summary}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {education.coursework.map((c) => (
                      <span key={c} className="rounded-sm border border-hair px-2.5 py-1 font-mono text-xs text-ink-3">
                        {c}
                      </span>
                    ))}
                  </div>
                </div>

                <div className={`border-t border-hair py-5 ${FADE}`}>
                  <div className="font-mono text-xs uppercase tracking-[0.08em] text-ink-3">Certifications</div>
                  <ul className="mt-2.5 flex flex-col gap-1.5">
                    {education.certifications.map((c) => (
                      <li key={c} className="text-sm text-ink-2">
                        {c}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ---------- AI-AGENT-BUILT ---------- */}
        {/* After his own record and before the archive; no nav item (plan section 4.4). */}
        <section id="ai-built" className="border-t border-hair">
          <div className={SECTION}>
            <AgentBuiltBlock />
          </div>
        </section>

        {/* ---------- ARCHIVE ---------- */}
        {/* One line per project: its name, and its short status in words under it (plan section 4.5). */}
        <section id="archive" className="border-t border-hair">
          <div className={SECTION}>
            <SectionHeader eyebrow="Archive" title={archiveTitle()} index="ARCHIVE" />
            <ul className="grid grid-cols-1 gap-x-10 lg:grid-cols-2">
              {archive.map((p) => (
                <li key={p.slug} className="flex flex-col items-start border-t border-hair py-2.5">
                  <Link
                    href={`/projects/${p.slug}`}
                    className="inline-flex min-h-6 items-center font-medium text-ink transition-colors hover:text-cobalt"
                  >
                    {p.title}
                  </Link>
                  <span className="text-sm text-ink-3">{shortStatus(p.status)}</span>
                </li>
              ))}
            </ul>
            <Link
              href="/archive"
              className="mt-8 inline-flex min-h-6 items-center font-mono text-xs uppercase tracking-[0.08em] text-cobalt hover:underline"
            >
              Full archive<span aria-hidden="true">&nbsp;→</span>
            </Link>
          </div>
        </section>

        {/* ---------- SKILLS ---------- */}
        <section id="skills" className="border-t border-hair">
          <div className={SECTION}>
            <SectionHeader eyebrow="Stack" title="What I build with" index="STACK" />

            <div className="grid grid-cols-2 gap-x-8 gap-y-10 md:grid-cols-4">
              {skillGroups.map((g) => (
                <div key={g.name} className={FADE}>
                  <h3 className="mb-3.5 border-b border-hair pb-2.5 font-mono text-xs uppercase tracking-[0.08em] text-ink-3">
                    {g.name}
                  </h3>
                  {g.note && <p className="mb-3.5 text-[13px] leading-snug text-ink-2">{g.note}</p>}
                  <ul className="flex flex-col gap-2">
                    {g.items.map((s) => {
                      // Each working-knowledge language links a project on this site that uses it.
                      const project = g.linkProjects && s.project ? getCaseStudy(s.project) : undefined
                      return (
                        <li
                          key={s.name}
                          className={
                            g.name === STRONGEST_LANGUAGE
                              ? 'font-serif text-[1.35rem] leading-tight text-ink'
                              : 'text-sm text-ink'
                          }
                        >
                          {s.name}
                          {s.detail && <span className="mt-2 block font-sans text-[13px] leading-snug text-ink-2">{s.detail}</span>}
                          {project && (
                            <Link
                              href={`/projects/${project.slug}`}
                              className="block text-[13px] leading-snug text-ink-3 transition-colors hover:text-cobalt"
                            >
                              {project.title}
                            </Link>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- CHARACTER ---------- */}
        <section id="character" className="border-t border-hair">
          <div className={SECTION}>
            <SectionHeader
              eyebrow="The stuff that changes how I work"
              title="Composure, tested three ways."
              index="CHARACTER"
            />
            <div className="grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-8">
              {character.map((c) => (
                <div key={c.title} className={`border-t border-ink pt-5 ${FADE}`}>
                  <h3 className="mb-2.5 font-mono text-xs uppercase tracking-[0.08em] text-ink">{c.title}</h3>
                  <p className="text-[0.95rem] leading-relaxed text-ink-2">{c.copy}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- CONTACT ---------- */}
        <section id="contact" className="border-t border-hair">
          <div className={SECTION}>
            <span className="eyebrow">Get in touch</span>
            {/* Below the h1 at every width (40 px from 1024, 48 px from 1280). */}
            <h2 className="mt-3.5 max-w-[16ch] text-balance font-serif text-[30px] font-medium leading-[1.05] tracking-[-0.02em] sm:text-[36px] xl:text-[42px]">
              Hiring a graduate engineer? <em className="italic text-cobalt">Let&rsquo;s talk.</em>
            </h2>
            <p className="mt-5 max-w-[52ch] text-ink-2">{contactParagraph}</p>
            {/* On a narrow phone the address breaks after the @ and stays inside the viewport. */}
            <a
              href={`mailto:${site.email}`}
              className="mt-8 inline-block max-w-full border-b border-cobalt/25 font-serif text-[clamp(1.25rem,3vw,1.9rem)] text-cobalt transition-colors [overflow-wrap:anywhere] hover:border-cobalt"
            >
              {emailUser}@<wbr />
              {emailDomain}
            </a>
            <div className="mt-8 flex flex-wrap gap-6 font-mono text-[13px] text-ink-2">
              <a href={site.linkedin} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-6 items-center hover:text-cobalt">
                LinkedIn<span aria-hidden="true">&nbsp;↗</span>
              </a>
              <a href={site.github} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-6 items-center hover:text-cobalt">
                GitHub<span aria-hidden="true">&nbsp;↗</span>
              </a>
              <a href={site.cvUrl} download={site.cvFileName} className="inline-flex min-h-6 items-center hover:text-cobalt">
                Download CV
              </a>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  )
}
