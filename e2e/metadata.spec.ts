import { expect, test, type APIRequestContext, type Page } from '@playwright/test'
import { caseStudies } from '../src/lib/case-studies'
import { sitemapPaths } from '../src/lib/metadata'
import { absoluteUrl, SITE_URL } from '../src/lib/site-url'
import { NOT_FOUND_ROUTE } from './helpers/routes'

// WP-13 in the browser: what each route's <head> says, read from the served
// pages (S-01 to S-04, S-06), and the link preview images, fetched (O-01).
// src/lib/metadata.test.ts and src/lib/og-copy.test.ts check the same values
// at their source.

const ROUTES = ['/', '/archive', ...caseStudies.map((cs) => `/projects/${cs.slug}`)]

type Head = {
  title: string
  canonical: string | null
  robots: string | null
  meta: Record<string, string>
}

async function readHead(page: Page): Promise<Head> {
  return page.evaluate(() => {
    const meta: Record<string, string> = {}
    for (const el of document.head.querySelectorAll('meta[content]')) {
      const key = el.getAttribute('property') ?? el.getAttribute('name')
      if (key && !(key in meta)) meta[key] = el.getAttribute('content') ?? ''
    }
    return {
      title: document.title,
      canonical: document.head.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? null,
      robots: document.head.querySelector('meta[name="robots"]')?.getAttribute('content') ?? null,
      meta,
    }
  })
}

// The images name the production address (metadataBase); fetch the same path
// from the server under test.
const localPath = (url: string) => {
  const u = new URL(url)
  expect(u.origin, url).toBe(SITE_URL)
  return `${u.pathname}${u.search}`
}

// Width and height from a PNG's header (the IHDR chunk).
function pngSize(body: Buffer) {
  expect(body.subarray(0, 8).toString('hex'), 'PNG signature').toBe('89504e470d0a1a0a')
  return { width: body.readUInt32BE(16), height: body.readUInt32BE(20) }
}

async function expectCard(request: APIRequestContext, url: string | undefined, where: string) {
  expect(url, `${where} should be set`).toBeTruthy()
  const response = await request.get(localPath(url!))
  expect(response.status(), `${where} ${url}`).toBe(200)
  expect(response.headers()['content-type'], where).toBe('image/png')
  expect(pngSize(await response.body()), where).toEqual({ width: 1200, height: 630 })
}

test('every route names its own canonical, title, description, Open Graph and Twitter fields (S-01 to S-03)', async ({ page }) => {
  const titles = new Set<string>()
  for (const route of ROUTES) {
    const response = await page.goto(route, { waitUntil: 'domcontentloaded' })
    expect(response?.status(), route).toBe(200)
    const head = await readHead(page)
    const own = absoluteUrl(route)

    expect(head.canonical, route).toBe(own)
    expect(head.meta['og:url'], route).toBe(own)
    expect(head.meta['og:type'], route).toBe(route.startsWith('/projects/') ? 'article' : 'website')
    expect(head.meta['og:title'], route).toBe(head.title)
    expect(head.meta['twitter:title'], route).toBe(head.title)
    expect(head.meta['og:description'], route).toBe(head.meta.description)
    expect(head.meta['twitter:description'], route).toBe(head.meta.description)
    expect(head.meta['twitter:card'], route).toBe('summary_large_image')
    expect(head.meta['og:image:alt'], route).toBeTruthy()
    expect(head.title, route).toContain(' | ')
    titles.add(head.title)
  }
  expect(titles.size, 'every title is unique').toBe(ROUTES.length)
})

test('every route’s og:image and twitter:image is a 1200 x 630 PNG (O-01)', async ({ page, request }) => {
  for (const route of ROUTES) {
    await page.goto(route, { waitUntil: 'domcontentloaded' })
    const head = await readHead(page)
    await expectCard(request, head.meta['og:image'], `${route} og:image`)
    await expectCard(request, head.meta['twitter:image'], `${route} twitter:image`)
  }
})

test('a case study shares its own card, not the homepage’s', async ({ page }) => {
  await page.goto('/projects/jobq', { waitUntil: 'domcontentloaded' })
  const jobq = await readHead(page)
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  const home = await readHead(page)
  expect(jobq.meta['og:image']).toContain('/projects/jobq/opengraph-image')
  expect(jobq.meta['og:image']).not.toBe(home.meta['og:image'])
  expect(jobq.meta['og:title']).not.toBe(home.meta['og:title'])
})

test('/sitemap.xml lists /, /archive and 19 case studies, each answering 200 (S-04)', async ({ request }) => {
  const response = await request.get('/sitemap.xml')
  expect(response.status()).toBe(200)
  expect(response.headers()['content-type']).toContain('xml')
  const locs = [...(await response.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
  expect(locs).toEqual(sitemapPaths().map(absoluteUrl))
  expect(locs).toHaveLength(21)
  expect(locs).not.toContain(absoluteUrl('/projects/speed-to-lead'))
  for (const loc of locs) expect((await request.get(localPath(loc))).status(), loc).toBe(200)
})

test('/robots.txt allows crawling and names the sitemap (S-04)', async ({ request }) => {
  const response = await request.get('/robots.txt')
  expect(response.status()).toBe(200)
  const text = await response.text()
  expect(text).toMatch(/^User-Agent: \*$/m)
  expect(text).toMatch(/^Allow: \/$/m)
  expect(text).not.toMatch(/^Disallow:/m)
  expect(text).toContain(`Sitemap: ${SITE_URL}/sitemap.xml`)
})

test('Speed-to-Lead is noindex; every listed route is not (S-04)', async ({ page }) => {
  for (const route of ROUTES) {
    await page.goto(route, { waitUntil: 'domcontentloaded' })
    const { robots } = await readHead(page)
    // Spelled out, not read from src/lib/metadata.ts, so the check cannot follow a change there.
    const unlisted = route === '/projects/speed-to-lead'
    if (unlisted) expect(robots, route).toMatch(/\bnoindex\b/)
    else expect(robots ?? '', route).not.toMatch(/\bnoindex\b/)
  }
})

test('the homepage carries a ProfilePage about a Person, city only (S-05)', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  const scripts = await page.locator('script[type="application/ld+json"]').allTextContents()
  expect(scripts).toHaveLength(1)
  const data = JSON.parse(scripts[0])
  expect(data['@type']).toBe('ProfilePage')
  expect(data.mainEntity['@type']).toBe('Person')
  expect(data.mainEntity.jobTitle).toBe('Graduate software engineer')
  expect(data.mainEntity.address).toEqual({ '@type': 'PostalAddress', addressLocality: 'Dublin' })
  expect(scripts[0]).not.toMatch(/telephone|streetAddress/i)
})

test('the not-found page answers 404, is noindex and has its own title (S-06)', async ({ page }) => {
  const response = await page.goto(NOT_FOUND_ROUTE, { waitUntil: 'domcontentloaded' })
  expect(response?.status()).toBe(404)
  const head = await readHead(page)
  expect(head.robots).toMatch(/\bnoindex\b/)
  expect(head.title).toBe('Page not found | Aleksandrs Drozdovs')
  expect(head.canonical).toBeNull()
  await expect(page.getByRole('link', { name: 'Go to the homepage' })).toHaveAttribute('href', '/')
})

test('there is no card for a case study that does not exist', async ({ request }) => {
  expect((await request.get('/projects/no-such-project/opengraph-image')).status()).toBe(404)
  expect((await request.get('/projects/no-such-project/twitter-image')).status()).toBe(404)
})

test('the old static link preview image is gone (O-04)', async ({ request }) => {
  expect((await request.get('/og.png')).status()).toBe(404)
})
