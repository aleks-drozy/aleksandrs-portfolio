import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import type { Metadata } from 'next'
import { describe, expect, it, vi } from 'vitest'
import { nextConfig } from '../../next.config'
import { caseStudies, getCaseStudy } from './case-studies'
import { numberTokens } from './claim-text'
import { findDashes } from './dashes'
import { archiveProjects, exhibits, site } from './data'
import {
  archiveMetadata,
  CASE_DESCRIPTIONS,
  caseStudyMetadata,
  homeMetadata,
  jsonLdScript,
  notFoundMetadata,
  profilePageJsonLd,
  robotsFile,
  rootMetadata,
  sitemapEntries,
  sitemapPaths,
  UNLISTED_SLUGS,
} from './metadata'
import { absoluteUrl, isIndexable, SITE_HOST, SITE_URL } from './site-url'

// S-01 to S-07 (WP-13): what each route tells a search engine and a link
// preview. e2e/metadata.spec.ts reads the same fields out of the served <head>.

const ROOT = path.resolve(__dirname, '../..')
const SLUGS = caseStudies.map((cs) => cs.slug)

type Route = { path: string; metadata: Metadata }

const ROUTES: Route[] = [
  { path: '/', metadata: homeMetadata() },
  { path: '/archive', metadata: archiveMetadata() },
  ...SLUGS.map((slug) => ({ path: `/projects/${slug}`, metadata: caseStudyMetadata(slug) })),
]

const titleOf = (m: Metadata) => String(m.title)
const descriptionOf = (m: Metadata) => m.description ?? ''

describe('S-01: each route is its own canonical', () => {
  it('covers the homepage, /archive and all 20 case studies', () => {
    expect(ROUTES).toHaveLength(22)
  })

  it.each(ROUTES.map((r) => [r.path, r] as const))('%s names its own absolute address', (route, { metadata }) => {
    expect(metadata.alternates?.canonical).toBe(absoluteUrl(route))
    expect(String(metadata.alternates?.canonical)).toMatch(new RegExp(`^${SITE_URL.replace(/\./g, '\\.')}(/|$)`))
  })

  it('no case study points at the homepage, and no two routes share a canonical', () => {
    const canonicals = ROUTES.map((r) => String(r.metadata.alternates?.canonical))
    expect(new Set(canonicals).size).toBe(ROUTES.length)
    for (const slug of SLUGS) expect(caseStudyMetadata(slug).alternates?.canonical).not.toBe(absoluteUrl('/'))
  })

  it('the root layout sets no canonical, so no route inherits one', () => {
    expect(rootMetadata({}).alternates).toBeUndefined()
  })
})

describe('S-02: a unique title and description per route', () => {
  it('every title is unique, ends with the name after a pipe and has no dash', () => {
    const titles = ROUTES.map((r) => titleOf(r.metadata))
    expect(new Set(titles).size).toBe(titles.length)
    for (const title of [...titles, String(notFoundMetadata().title)]) {
      expect(title).toContain(' | ')
      expect(findDashes(title), title).toEqual([])
    }
    for (const slug of SLUGS) expect(titleOf(caseStudyMetadata(slug))).toBe(`${getCaseStudy(slug)!.title} | ${site.name}`)
  })

  it('every description is 70 to 160 characters, unique and has no dash', () => {
    const descriptions = ROUTES.map((r) => descriptionOf(r.metadata))
    expect(new Set(descriptions).size).toBe(descriptions.length)
    for (const d of descriptions) {
      expect(d.length, d).toBeGreaterThanOrEqual(70)
      expect(d.length, d).toBeLessThanOrEqual(160)
      expect(findDashes(d), d).toEqual([])
    }
  })

  it('has exactly one description per case study', () => {
    expect(Object.keys(CASE_DESCRIPTIONS).sort()).toEqual([...SLUGS].sort())
  })

  // A description is the project's own one-line framing, cut to fit: it may
  // drop a figure but never add one.
  it.each(SLUGS)('the description of %s adds no figure', (slug) => {
    const cs = getCaseStudy(slug)!
    const line = [...exhibits, ...archiveProjects].find((p) => p.slug === slug)?.line ?? ''
    const own = [line, cs.title, cs.timeline, ...cs.sections.flatMap((s) => [...(s.paragraphs ?? []), ...(s.bullets ?? [])])].join('\n')
    const available = new Set(numberTokens(own))
    const added = numberTokens(CASE_DESCRIPTIONS[slug]).filter((t) => !available.has(t))
    expect(added, `${slug}: figures not in its own line, title or case study`).toEqual([])
  })
})

describe('S-03: Open Graph and Twitter fields per page', () => {
  it.each(ROUTES.map((r) => [r.path, r] as const))('%s sets its own og and twitter fields', (route, { metadata }) => {
    const og = metadata.openGraph as Record<string, unknown>
    const twitter = metadata.twitter as Record<string, unknown>
    expect(og.title).toBe(metadata.title)
    expect(og.description).toBe(metadata.description)
    expect(og.url).toBe(absoluteUrl(route))
    expect(og.type).toBe(route.startsWith('/projects/') ? 'article' : 'website')
    expect(og.siteName).toBe(site.name)
    expect(twitter.card).toBe('summary_large_image')
    expect(twitter.title).toBe(metadata.title)
    expect(twitter.description).toBe(metadata.description)
  })

  it('a shared jobq link shows jobq, not the homepage', () => {
    const jobq = caseStudyMetadata('jobq')
    expect(jobq.title).not.toBe(homeMetadata().title)
    expect(jobq.description).not.toBe(homeMetadata().description)
    expect((jobq.openGraph as { url: string }).url).toBe(`${SITE_URL}/projects/jobq`)
  })
})

describe('S-04: sitemap, robots and the unlisted page', () => {
  it('the sitemap lists /, /archive and 19 case studies, and not Speed-to-Lead', () => {
    const paths = sitemapPaths()
    expect(paths.slice(0, 2)).toEqual(['/', '/archive'])
    expect(paths).toHaveLength(21)
    expect(paths).not.toContain('/projects/speed-to-lead')
    expect(new Set(paths).size).toBe(paths.length)
    expect(sitemapEntries().map((e) => e.url)).toEqual(paths.map(absoluteUrl))
  })

  it('robots.txt allows crawling on production and names the sitemap', () => {
    expect(robotsFile({ VERCEL_ENV: 'production' })).toEqual({
      rules: [{ userAgent: '*', allow: '/' }],
      sitemap: `${SITE_URL}/sitemap.xml`,
    })
  })

  it('Speed-to-Lead is noindex and every other case study is not', () => {
    expect(UNLISTED_SLUGS).toEqual(['speed-to-lead'])
    expect(caseStudyMetadata('speed-to-lead').robots).toEqual({ index: false, follow: true })
    for (const slug of SLUGS.filter((s) => s !== 'speed-to-lead')) expect(caseStudyMetadata(slug).robots, slug).toBeUndefined()
  })
})

describe('S-05: structured data', () => {
  const data = profilePageJsonLd()
  const person = data.mainEntity

  it('is a ProfilePage whose main entity is a Person', () => {
    expect(data['@type']).toBe('ProfilePage')
    expect(person['@type']).toBe('Person')
    expect(person.name).toBe(site.name)
    expect(person.jobTitle).toBe('Graduate software engineer')
    expect(person.alumniOf).toEqual({ '@type': 'CollegeOrUniversity', name: 'Maynooth University' })
    expect(person.sameAs).toEqual([site.github, site.linkedin])
    expect(person.email).toBe(`mailto:${site.email}`)
  })

  it('gives the city only: no street address, no phone', () => {
    expect(person.address).toEqual({ '@type': 'PostalAddress', addressLocality: 'Dublin' })
    const json = JSON.stringify(data)
    expect(json).not.toMatch(/telephone|streetAddress|postalCode/i)
    expect(json).not.toMatch(/\+?\d(?:[\s().-]{0,2}\d){8,}/)
  })

  it('cannot close its script tag', () => {
    expect(jsonLdScript({ a: '</script>' })).not.toContain('</')
  })
})

describe('S-07: one site address, and previews are not indexable', () => {
  it('no other source file in src spells out the site address', () => {
    const files = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard', 'src'], { cwd: ROOT, encoding: 'utf8' })
      .split('\0')
      .filter((f) => /\.(ts|tsx)$/.test(f) && !/\.test\.tsx?$/.test(f) && f !== 'src/lib/site-url.ts')
    expect(files.length).toBeGreaterThan(20)
    const spelled = files.filter((f) => readFileSync(path.join(ROOT, f), 'utf8').includes(SITE_HOST))
    expect(spelled).toEqual([])
  })

  it('only a production build, or one with no VERCEL_ENV, is indexable', () => {
    expect(isIndexable({})).toBe(true)
    expect(isIndexable({ VERCEL_ENV: 'production' })).toBe(true)
    expect(isIndexable({ VERCEL_ENV: 'preview' })).toBe(false)
    expect(isIndexable({ VERCEL_ENV: 'development' })).toBe(false)
  })

  it('a preview build marks every page noindex and its robots.txt allows nothing', () => {
    expect(rootMetadata({ VERCEL_ENV: 'preview' }).robots).toEqual({ index: false, follow: false })
    expect(rootMetadata({ VERCEL_ENV: 'production' }).robots).toBeUndefined()
    expect(robotsFile({ VERCEL_ENV: 'preview' })).toEqual({ rules: [{ userAgent: '*', disallow: '/' }] })
  })

  it('a preview build sends X-Robots-Tag: noindex on every response, and production does not', async () => {
    const noindexRule = (rules: { source: string; headers: { key: string; value: string }[] }[]) =>
      rules.find((r) => r.source === '/:path*' && r.headers.some((h) => h.key === 'X-Robots-Tag' && h.value === 'noindex'))
    vi.stubEnv('VERCEL_ENV', 'preview')
    expect(noindexRule(await nextConfig.headers!())).toBeTruthy()
    vi.stubEnv('VERCEL_ENV', 'production')
    expect(noindexRule(await nextConfig.headers!())).toBeUndefined()
    vi.unstubAllEnvs()
  })

  it('every relative URL resolves against the site address', () => {
    expect(String(rootMetadata({}).metadataBase)).toBe(`${SITE_URL}/`)
  })
})
