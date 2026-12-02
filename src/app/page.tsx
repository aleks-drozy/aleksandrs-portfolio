import { Fragment } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { SiteNav } from '@/components/SiteNav'
import { Reveal } from '@/components/Reveal'
import { EquityCurve } from '@/components/EquityCurve'
import { OptionSurfacePanel } from '@/components/OptionSurfacePanel'
import { VolSmilePanel } from '@/components/VolSmilePanel'
import BlurText from '@/components/BlurText'
import { MetricValue } from '@/components/MetricValue'
import { Disclosure } from '@/components/Disclosure'
import { SectionHeader } from '@/components/SectionHeader'
import { ProjectLinks } from '@/components/ProjectLinks'
import { AgentBuiltBlock } from '@/components/AgentBuiltBlock'
import {
  site,
  heroMetrics,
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
import {
  archiveList,
  archiveTitle,
  HOW_THESE_WERE_BUILT,
  selectedWork,
  selectedWorkNote,
  selectedWorkTitle,
} from '@/lib/exhibit-gate'

const CONTAINER = 'mx-auto w-full max-w-[1180px] px-6 sm:px-8'

const [emailUser, emailDomain] = site.email.split('@')

// Selected work and the archive follow the walk-through gate (question 7).
const work = selectedWork()
const archive = archiveList()

const personLd = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: site.name,
  jobTitle: 'Software Engineer',
  email: `mailto:${site.email}`,
  url: 'https://aleksandrs-portfolio.vercel.app',
  address: { '@type': 'PostalAddress', addressLocality: 'Dublin', addressCountry: 'IE' },
  alumniOf: { '@type': 'CollegeOrUniversity', name: 'Maynooth University' },
  sameAs: [site.github, site.linkedin],
  knowsAbout: ['Software Engineering', 'Full-stack development', 'AI agents', 'Quantitative trading', 'Next.js', 'TypeScript'],
}

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personLd) }} />
      <SiteNav />

      <main id="top">
        {/* ---------- HERO ---------- */}
        <header className="border-b border-hair">
          <div className={`${CONTAINER} grid grid-cols-1 items-center gap-14 pb-16 pt-20 md:pt-24 lg:grid-cols-[1.05fr_0.95fr]`}>
            <div>
              <div className="mb-6 flex items-center gap-4">
                <Image
                  src="/headshot.png"
                  alt="Aleksandrs Drozdovs"
                  width={88}
                  height={88}
                  preload
                  className="h-[68px] w-[68px] rounded-full border border-hair object-cover shadow-[0_8px_22px_-10px_rgba(18,21,28,0.45)] ring-1 ring-cobalt/10 sm:h-[76px] sm:w-[76px]"
                />
                <div className="leading-tight">
                  <div className="font-serif text-lg text-ink">{site.name}</div>
                  <div className="font-mono text-xs uppercase tracking-[0.08em] text-ink-3">Dublin · Maynooth 2026</div>
                </div>
              </div>
              <span className="eyebrow">
                {site.status} · {site.location}
              </span>
              <h1 className="mt-5 text-balance font-serif text-[clamp(2.5rem,6vw,4.25rem)] font-medium leading-[1.02] tracking-[-0.02em]">
                <BlurText
                  as="span"
                  text={site.headline}
                  animateBy="words"
                  delay={90}
                  stepDuration={0.5}
                  easing={[0.23, 1, 0.32, 1]}
                  animationFrom={{ filter: 'blur(8px)', opacity: 0, y: 12 }}
                  animationTo={[{ filter: 'blur(0px)', opacity: 1, y: 0 }]}
                />
                <BlurText
                  as="span"
                  className="italic text-cobalt"
                  text={site.headlineAccent}
                  animateBy="words"
                  delay={90}
                  stepDuration={0.5}
                  easing={[0.23, 1, 0.32, 1]}
                  animationFrom={{ filter: 'blur(8px)', opacity: 0, y: 12 }}
                  animationTo={[{ filter: 'blur(0px)', opacity: 1, y: 0 }]}
                />
              </h1>
              <p className="mt-6 max-w-[48ch] text-lg leading-relaxed text-ink-2">{site.lede}</p>

              <dl className="mt-9 flex flex-wrap gap-9">
                {heroMetrics.map((m) => (
                  <div key={m.label}>
                    <dd data-stat-value className="whitespace-nowrap font-serif text-[1.9rem] leading-none tracking-[-0.01em] text-cobalt">
                      <MetricValue value={m.value} duration={1.2} />
                    </dd>
                    <dt className="mt-2 font-mono text-xs uppercase tracking-[0.08em] text-ink-3">
                      <a href={m.href} className="border-b border-transparent transition-colors hover:border-cobalt hover:text-cobalt">
                        {m.label} ↓
                      </a>
                    </dt>
                  </div>
                ))}
              </dl>

              <div className="mt-9 flex flex-wrap gap-3.5">
                <a href="#work" className="btn btn-primary">
                  See the proof →
                </a>
                <a href={site.cvUrl} download={site.cvFileName} className="btn btn-ghost">
                  Download CV
                </a>
              </div>
            </div>

            <Reveal>
              <EquityCurve />
            </Reveal>
          </div>
        </header>

        {/* ---------- SELECTED WORK ---------- */}
        <section id="work">
          <div className={`${CONTAINER} py-20 md:py-28`}>
            <SectionHeader eyebrow="Selected work" title={selectedWorkTitle()} index="EVIDENCE" />

            {/* One note for every exhibit: lead B until Alex closes the walk-through gate. */}
            <p className="-mt-4 mb-10 max-w-[64ch] text-[0.95rem] leading-relaxed text-ink-2">
              <span className="font-medium text-ink">{HOW_THESE_WERE_BUILT}</span> {selectedWorkNote()}
            </p>

            <div>
              {work.map((ex, i) => {
                return (
                <Fragment key={ex.slug}>
                <Reveal
                  as="article"
                  className={`grid grid-cols-1 items-start gap-7 py-7 md:grid-cols-[100px_1fr_auto] ${
                    i === 0 ? 'border-t border-ink' : 'border-t border-hair'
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
                        <span key={t} className="rounded-sm border border-hair px-2.5 py-1 font-mono text-[11px] text-ink-3">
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
                            <MetricValue value={s.value} duration={1.2} />
                          </div>
                          <div className="mt-1 font-mono text-xs uppercase tracking-[0.08em] text-ink-3">{s.label}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </Reveal>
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

            {/* The five studies behind the hero number (plan section 4.2): a plain list, not more exhibits. */}
            <div id="verdicts" className="mt-14 scroll-mt-20 border-t border-ink pt-7">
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
          <div className={`${CONTAINER} py-20 md:py-28`}>
            <SectionHeader eyebrow="Open source" title="Merged upstream, under other people's review." index="UPSTREAM" />

            <Reveal>
              <p className="-mt-4 mb-10 max-w-[64ch] text-[0.95rem] leading-relaxed text-ink-2">{ossIntro}</p>
            </Reveal>

            <div>
              {ossContributions.map((c, i) => (
                <Reveal
                  as="article"
                  key={c.prUrl}
                  className={`grid grid-cols-1 items-start gap-4 py-6 md:grid-cols-[180px_1fr_auto] md:gap-7 ${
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
                    className="font-mono text-xs text-cobalt hover:underline md:pt-0.5"
                  >
                    PR {c.prNumber} ↗
                  </a>
                </Reveal>
              ))}
            </div>

          </div>
        </section>

        {/* ---------- EXPERIENCE & EDUCATION ---------- */}
        <section id="experience" className="border-t border-hair">
          <div className={`${CONTAINER} py-20 md:py-28`}>
            <SectionHeader eyebrow="Track record" title="Real work, research, and pressure." index="RECORD" />

            <div className="grid grid-cols-1 gap-14 md:grid-cols-2">
              <div>
                {experience.map((e, i) => (
                  <Reveal key={e.org} className={`py-5 ${i === 0 ? '' : 'border-t border-hair'}`}>
                    <div className="font-mono text-[11px] tracking-[0.06em] text-ink-3">
                      {e.when} · {e.location}
                    </div>
                    <h4 className="mt-1.5 font-semibold">{e.role}</h4>
                    <div className="text-sm text-cobalt">{e.org}</div>
                    <ul className="marker-list mt-3 flex flex-col gap-2">
                      {e.bullets.map((b, bi) => (
                        <li key={bi} className="pl-4 text-sm leading-relaxed text-ink-2">
                          {b.text}
                          {b.note && <span className="mt-1 block text-[13px] text-ink-3">{b.note}</span>}
                        </li>
                      ))}
                    </ul>
                  </Reveal>
                ))}
              </div>

              <div>
                <Reveal className="py-5">
                  <div className="font-mono text-[11px] tracking-[0.06em] text-ink-3">
                    {education.when} · {education.location}
                  </div>
                  <h4 className="mt-1.5 font-semibold">
                    {education.degree}, {education.honours}
                  </h4>
                  <div className="text-sm text-cobalt">{education.org}</div>
                  <p className="mt-3 text-sm leading-relaxed text-ink-2">{education.summary}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {education.coursework.map((c) => (
                      <span key={c} className="rounded-sm border border-hair px-2.5 py-1 font-mono text-[11px] text-ink-3">
                        {c}
                      </span>
                    ))}
                  </div>
                </Reveal>

                <Reveal className="border-t border-hair py-5">
                  <div className="font-mono text-xs uppercase tracking-[0.08em] text-ink-3">Certifications</div>
                  <ul className="mt-2.5 flex flex-col gap-1.5">
                    {education.certifications.map((c) => (
                      <li key={c} className="text-sm text-ink-2">
                        {c}
                      </li>
                    ))}
                  </ul>
                </Reveal>
              </div>
            </div>
          </div>
        </section>

        {/* ---------- AI-AGENT-BUILT ---------- */}
        {/* After his own record and before the archive; no nav item (plan section 4.4). */}
        <section id="ai-built" className="border-t border-hair">
          <div className={`${CONTAINER} py-20 md:py-28`}>
            <AgentBuiltBlock />
          </div>
        </section>

        {/* ---------- ARCHIVE ---------- */}
        {/* One line per project: its name and its status in words (plan section 4.5). */}
        <section id="archive" className="border-t border-hair">
          <div className={`${CONTAINER} py-20 md:py-28`}>
            <SectionHeader eyebrow="Archive" title={archiveTitle()} index="ARCHIVE" />
            <ul className="grid grid-cols-1 gap-x-10 md:grid-cols-2">
              {archive.map((p) => (
                <li key={p.slug} className="flex flex-wrap items-baseline gap-x-3 border-t border-hair py-2.5">
                  <Link
                    href={`/projects/${p.slug}`}
                    className="inline-flex min-h-6 items-center font-medium text-ink transition-colors hover:text-cobalt"
                  >
                    {p.title}
                  </Link>
                  <span className="text-sm text-ink-3">{p.status}</span>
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
          <div className={`${CONTAINER} py-20 md:py-28`}>
            <SectionHeader eyebrow="Stack" title="What I build with" index="STACK" />

            <div className="grid grid-cols-2 gap-x-8 gap-y-10 md:grid-cols-4">
              {skillGroups.map((g, i) => (
                <Reveal key={g.name} delay={i * 60}>
                  <h5 className="mb-3.5 border-b border-hair pb-2.5 font-mono text-xs uppercase tracking-[0.08em] text-ink-3">
                    {g.name}
                  </h5>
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
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- CHARACTER ---------- */}
        <section id="character" className="border-t border-hair">
          <div className={`${CONTAINER} py-20 md:py-28`}>
            <SectionHeader
              eyebrow="The stuff that changes how I work"
              title="Composure, tested three ways."
              index="CHARACTER"
            />
            <div className="grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-8">
              {character.map((c, i) => (
                <Reveal key={c.title} delay={i * 80} className="border-t border-ink pt-5">
                  <div className="font-mono text-xs tracking-[0.06em] text-cobalt">0{i + 1}</div>
                  <h4 className="mb-2.5 mt-1.5 font-mono text-xs uppercase tracking-[0.08em] text-ink">{c.title}</h4>
                  <p className="text-[0.95rem] leading-relaxed text-ink-2">{c.copy}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- CONTACT ---------- */}
        <section id="contact" className="border-t border-hair">
          <div className={`${CONTAINER} py-20 md:py-28`}>
            <span className="eyebrow">Get in touch</span>
            <h2 className="mt-3.5 max-w-[16ch] text-balance font-serif text-[clamp(1.9rem,5vw,3.25rem)] font-medium leading-[1.05] tracking-[-0.02em]">
              Hiring a graduate engineer? <em className="italic text-cobalt">Let&rsquo;s talk.</em>
            </h2>
            <p className="mt-5 max-w-[52ch] text-ink-2">
              Available now in Dublin, or remote across the EU and UK. Graduate software engineering, quantitative
              development, AI, fintech, and data-tooling roles. Best next step is email or LinkedIn.
            </p>
            {/* On a narrow phone the address breaks after the @ and stays inside the viewport. */}
            <a
              href={`mailto:${site.email}`}
              className="mt-8 inline-block max-w-full border-b border-cobalt/25 font-serif text-[clamp(1.25rem,3vw,1.9rem)] text-cobalt transition-colors [overflow-wrap:anywhere] hover:border-cobalt"
            >
              {emailUser}@<wbr />
              {emailDomain}
            </a>
            <div className="mt-8 flex flex-wrap gap-6 font-mono text-[13px] text-ink-2">
              <a href={site.linkedin} target="_blank" rel="noopener noreferrer" className="hover:text-cobalt">
                LinkedIn ↗
              </a>
              <a href={site.github} target="_blank" rel="noopener noreferrer" className="hover:text-cobalt">
                GitHub ↗
              </a>
              <a href={site.cvUrl} download={site.cvFileName} className="hover:text-cobalt">
                Download CV
              </a>
            </div>
          </div>
        </section>

        <footer className="border-t border-hair">
          <div className={`${CONTAINER} flex flex-col items-center justify-between gap-3 py-9 font-mono text-[11px] tracking-[0.04em] text-ink-3 sm:flex-row`}>
            <span>© 2026 Aleksandrs Drozdovs</span>
            <span>Built with Next.js · Tailwind · Deployed on Vercel</span>
          </div>
        </footer>
      </main>
    </>
  )
}
