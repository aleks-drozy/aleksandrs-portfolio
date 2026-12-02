import type { Metadata, MetadataRoute } from 'next'
import { caseStudies, getCaseStudy } from './case-studies'
import { education, site } from './data'
import { absoluteUrl, isIndexable } from './site-url'

// What each route tells a search engine and a link preview (S-01 to S-07,
// WP-13): its title, description, canonical address, Open Graph and Twitter
// fields, and whether it may be indexed. The pages, the sitemap and the
// robots file all build from here; src/lib/metadata.test.ts checks every
// route. The preview images themselves are src/lib/og-copy.ts.

// Titles use a pipe, never a dash (S-02, H-01).
export const titleFor = (page: string) => `${page} | ${site.name}`

export const HOME_TITLE = `${site.name} | Graduate software engineer, Dublin`
export const HOME_DESCRIPTION =
  'Graduate software engineer in Dublin: Computer Science and Software Engineering at Maynooth University (2026, 2:1) and six months full time at DLT Capital.'

export const ARCHIVE_TITLE = titleFor('Archive')
export const ARCHIVE_DESCRIPTION =
  'Every project outside Selected work, each with its status in words, one line, and links to its case study, source and live page where they exist.'

export const NOT_FOUND_TITLE = titleFor('Page not found')
export const NOT_FOUND_DESCRIPTION = 'There is no page at this address. Everything on the site starts from the homepage.'

// Speed-to-Lead stays unlisted (plan section 4.6): noindex, and out of the sitemap.
export const UNLISTED_SLUGS: readonly string[] = ['speed-to-lead']

// One description per case study, 70 to 160 characters (S-02). Each is the
// project's one-line framing on the homepage or /archive (src/lib/data.ts),
// cut to fit where it is longer, with its state in words where the project is
// offline, dormant or paused. None adds a figure: every number in it is in
// the project's own line, title or case study (metadata.test.ts checks).
export const CASE_DESCRIPTIONS: Readonly<Record<string, string>> = {
  'options-pricing-engine':
    'Three option pricers that check each other through seven numerical gates, then recover the volatility smile from a real SPY option chain. 59 tests.',
  'fyp-strategy-engine':
    'A six-phase, pre-registered test of whether my final-year strategy’s +$28,400 backtest edge was real. Across about 10 years and three markets, it was not.',
  jobq: 'A durable single-node job queue in Go with a write-ahead log. A crash harness kills it mid-write across 5 rounds: zero acknowledged jobs lost, zero resurrected.',
  'irish-property-price-index':
    'A mix-adjusted house price index over 797,774 Property Price Register sales, built in SQL as 14 dbt models and checked for direction against the CSO’s index.',
  'registry-resolve':
    'Links three open Irish registers: exact joins first, Splink probabilistic matching for the rest, scored against about 300 human-labelled pairs. 224 unit tests.',
  'alpha-signal-lab':
    'Does gradient boosting on 12 price and volume features beat plain momentum on 5-day returns? A leaky copy scores a rank IC of 0.1506; the honest one 0.0100.',
  'prompt-placebo':
    'A pre-registered test of whether six 2023-era prompt techniques still improve accuracy on 2026 models, with the verdict rule hash-frozen before any full run.',
  'dublin-bikes-forecast':
    'A forecasting service for about 115 Dublin Bikes stations that committed each forecast to git before its target time. Offline since July 2026.',
  'ghost-bus-tracker':
    'A pipeline that polled Dublin’s live bus feed every minute and sorted each scheduled trip into one of six outcomes. Offline since July 2026.',
  'personal-performance-os':
    'A life-tracking app on Next.js and Supabase: 33 tables, a 792-test suite, 145 merged pull requests. Paused and feature-complete; private repo.',
  maken: 'A weight-cut coaching app for judo and BJJ athletes, tested in a friends-and-family alpha. Dormant since May 2026; private repo.',
  jarvis: 'A voice-driven personal assistant: local speech-to-text, scheduled collectors and a daily 08:30 Telegram briefing.',
  'job-hunt-analytics':
    'A tested pipeline that parses markdown trackers into DuckDB and publishes an anonymised export behind a privacy gate. 164 tests.',
  'football-trajectory': 'A pre-registered Monte Carlo model over 24,057 player-seasons, with a public predictions ledger. Verdict: NOT PROVEN.',
  'polymarket-favourite-bias':
    'A pre-registered backtest over 2,418 resolved markets: favourites win 90.6% of bets and still lose about 1% after fees.',
  'fyp-trading-strategy':
    'My final-year NASDAQ-100 futures strategy in Pine Script: +$28,400 in backtesting, later disproved by the research program.',
  'monte-carlo-robustness':
    'How much of the +$28,400 headline was luck: a 5% to 95% profit-factor interval of 1.11 to 2.67, and an ML trade filter that did not beat taking every trade.',
  'trading-dashboard': 'A full-stack trading journal (Next.js front end, FastAPI back end), 230+ commits. Live behind login.',
  'backtest-engine': 'A vectorised Python backtesting engine with walk-forward analysis, tests and CI.',
  'speed-to-lead':
    'A prototype AI receptionist for local businesses, shown as a scripted demo that qualifies each enquiry. Booking and alerts are designed, not built.',
}

export function caseDescription(slug: string): string {
  const description = CASE_DESCRIPTIONS[slug]
  if (!description) throw new Error(`no description for case study ${slug}`)
  return description
}

type PageInput = {
  path: string
  title: string
  description: string
  type?: 'website' | 'article'
  index?: boolean
}

// A route's metadata. The canonical link and og:url are the route's own
// absolute address (S-01, S-03). The images come from the opengraph-image and
// twitter-image files next to each route, which Next.js adds to the head.
export function pageMetadata({ path, title, description, type = 'website', index = true }: PageInput): Metadata {
  const url = absoluteUrl(path)
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type, siteName: site.name, locale: 'en_IE' },
    twitter: { card: 'summary_large_image', title, description },
    ...(index ? {} : { robots: { index: false, follow: true } }),
  }
}

export const homeMetadata = (): Metadata => pageMetadata({ path: '/', title: HOME_TITLE, description: HOME_DESCRIPTION })

export const archiveMetadata = (): Metadata =>
  pageMetadata({ path: '/archive', title: ARCHIVE_TITLE, description: ARCHIVE_DESCRIPTION })

export function caseStudyMetadata(slug: string): Metadata {
  const cs = getCaseStudy(slug)
  if (!cs) return { title: NOT_FOUND_TITLE, description: NOT_FOUND_DESCRIPTION }
  return pageMetadata({
    path: `/projects/${cs.slug}`,
    title: titleFor(cs.title),
    description: caseDescription(cs.slug),
    type: 'article',
    index: !UNLISTED_SLUGS.includes(cs.slug),
  })
}

export const notFoundMetadata = (): Metadata => ({ title: NOT_FOUND_TITLE, description: NOT_FOUND_DESCRIPTION })

// The root layout's metadata: the base every route's relative URLs resolve
// against, the defaults a route without its own metadata falls back to, and,
// on a preview or development deployment, noindex on every page (S-07).
export function rootMetadata(env: Record<string, string | undefined> = process.env): Metadata {
  return {
    metadataBase: new URL(absoluteUrl('/')),
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    authors: [{ name: site.name }],
    ...(isIndexable(env) ? {} : { robots: { index: false, follow: false } }),
  }
}

// The routes in the sitemap (S-04): the homepage, /archive and every listed case study.
export function sitemapPaths(): string[] {
  const listed = caseStudies.filter((cs) => !UNLISTED_SLUGS.includes(cs.slug)).map((cs) => `/projects/${cs.slug}`)
  return ['/', '/archive', ...listed]
}

export function sitemapEntries(): MetadataRoute.Sitemap {
  return sitemapPaths().map((path) => ({ url: absoluteUrl(path) }))
}

// robots.txt (S-04, S-07): production allows every crawler and names the
// sitemap; a preview or development deployment allows none.
export function robotsFile(env: Record<string, string | undefined> = process.env): MetadataRoute.Robots {
  if (!isIndexable(env)) return { rules: [{ userAgent: '*', disallow: '/' }] }
  return { rules: [{ userAgent: '*', allow: '/' }], sitemap: absoluteUrl('/sitemap.xml') }
}

// Structured data for the homepage (S-05): a ProfilePage about a Person. City
// only, no street address and no phone number.
export function profilePageJsonLd() {
  const home = absoluteUrl('/')
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url: home,
    mainEntity: {
      '@type': 'Person',
      name: site.name,
      jobTitle: 'Graduate software engineer',
      url: home,
      email: `mailto:${site.email}`,
      address: { '@type': 'PostalAddress', addressLocality: 'Dublin' },
      alumniOf: { '@type': 'CollegeOrUniversity', name: education.org },
      sameAs: [site.github, site.linkedin],
    },
  }
}

// JSON for a script tag: "<" is escaped so the data can never close the tag.
export const jsonLdScript = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c')
