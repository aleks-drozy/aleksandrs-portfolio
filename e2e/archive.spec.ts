import { expect, test } from '@playwright/test'
import { projectLinks } from '../src/lib/case-studies'
import { site, verdicts } from '../src/lib/data'
import { archiveList, selectedWork } from '../src/lib/exhibit-order'
import { shortStatus } from '../src/lib/statuses'

// WP-07 in the browser. H-07: Selected work renders in the order and with the
// labels the exhibit order gives. The verdict list and the homepage archive
// list show what the data holds (the homepage list gives each status in its
// short form, on its own line under the name), and /archive answers 200 with
// every row and every internal link resolving. H-12: Job-Hunt Analytics has
// no Live link on any route.

const JOB_HUNT_DASHBOARD = 'a[href*="github.io/job-hunt-analytics"]'

test('Selected work renders the gate file’s order and labels', async ({ page }) => {
  await page.goto('/')
  const work = selectedWork()
  const rows = page.locator('#work article')
  await expect(rows.locator('h3')).toHaveText(work.map((e) => e.title))
  for (const [i, ex] of work.entries()) {
    await expect(rows.nth(i).locator('div').first()).toContainText(ex.label)
    await expect(rows.nth(i).getByRole('link', { name: `Case study: ${ex.title}` })).toHaveAttribute('href', `/projects/${ex.slug}`)
  }
})

test('the verdict list names each study and links its case study', async ({ page }) => {
  await page.goto('/')
  const items = page.locator('#verdicts li')
  await expect(items).toHaveCount(verdicts.length)
  for (const [i, v] of verdicts.entries()) {
    await expect(items.nth(i).getByRole('link', { name: v.study, exact: true })).toHaveAttribute('href', `/projects/${v.slug}`)
    await expect(items.nth(i)).toContainText(v.verdict)
  }
  // The hero number is the length of the list, and it links here.
  await expect(page.locator('a[href="#verdicts"]')).toHaveCount(1)
})

test('the homepage archive list gives one line per project and links the full archive', async ({ page }) => {
  await page.goto('/')
  const items = page.locator('#archive li')
  const archive = archiveList()
  await expect(items).toHaveCount(archive.length)
  for (const [i, p] of archive.entries()) {
    await expect(items.nth(i).getByRole('link')).toHaveAccessibleName(p.title)
    await expect(items.nth(i)).toContainText(p.title)
    const status = items.nth(i).getByText(shortStatus(p.status), { exact: true })
    await expect(status).toBeVisible()
    // The status sits on its own line, under the name.
    const name = (await items.nth(i).getByRole('link').boundingBox())!
    expect((await status.boundingBox())!.y, `${p.title}: the status sits under the name`).toBeGreaterThanOrEqual(name.y + name.height - 1)
  }
  await expect(page.locator('#archive').getByRole('link', { name: 'Full archive' })).toHaveAttribute('href', '/archive')
})

test('/archive lists every project with its status, line and links, and each internal link answers', async ({ page, request }) => {
  const response = await page.goto('/archive')
  expect(response?.status()).toBe(200)
  await expect(page.locator('main h1')).toHaveCount(1)

  const archive = archiveList()
  // A project row is a list item with its name as a heading (the identity
  // line under the h1 is a list of links too).
  const rows = page.locator('main li:has(h2)')
  await expect(rows).toHaveCount(archive.length)
  for (const [i, p] of archive.entries()) {
    const row = rows.nth(i)
    await expect(row.getByRole('heading', { level: 2 })).toHaveText(p.title)
    await expect(row).toContainText(p.status)
    await expect(row).toContainText(p.line)
    await expect(row.getByRole('link', { name: `Case study: ${p.title}` })).toHaveAttribute('href', `/projects/${p.slug}`)
    const { source, live } = projectLinks(p.slug)
    await expect(row.getByRole('link', { name: `Source: ${p.title}` })).toHaveCount(source ? 1 : 0)
    await expect(row.getByRole('link', { name: `Live: ${p.title}` })).toHaveCount(live ? 1 : 0)
    if (source) await expect(row.getByRole('link', { name: `Source: ${p.title}` })).toHaveAttribute('href', source)
    if (live) await expect(row.getByRole('link', { name: `Live: ${p.title}` })).toHaveAttribute('href', live)
  }

  // Every link that stays on the site answers 200. In-page links (the skip
  // link, WP-11a) point at an element on this page. External links are
  // https and come from the case studies (checked in src/lib/data.test.ts);
  // the one mail link is the identity line's, to the site's own address.
  const hrefs = (await page.locator('a[href]').evaluateAll((links) => links.map((a) => a.getAttribute('href')!))).filter(
    (h) => h !== `mailto:${site.email}`,
  )
  const internal = [...new Set(hrefs.filter((h) => h.startsWith('/')).map((h) => h.split('#')[0] || '/'))]
  expect(internal.length).toBeGreaterThan(archive.length)
  for (const path of internal) {
    expect((await request.get(path)).status(), path).toBe(200)
  }
  for (const href of hrefs.filter((h) => h.startsWith('#'))) {
    expect(await page.locator(`[id="${href.slice(1)}"]`).count(), `${href} should name an element on the page`).toBe(1)
  }
  for (const href of hrefs.filter((h) => !h.startsWith('/') && !h.startsWith('#'))) expect(href).toMatch(/^https:\/\//)
})

for (const route of ['/', '/archive', '/projects/job-hunt-analytics']) {
  test(`Job-Hunt Analytics has no Live link: ${route}`, async ({ page }) => {
    const response = await page.goto(route)
    expect(response?.status()).toBe(200)
    await expect(page.locator(JOB_HUNT_DASHBOARD)).toHaveCount(0)
    await expect(page.getByRole('link', { name: /^Live.*Job-Hunt Analytics/ })).toHaveCount(0)
  })
}
