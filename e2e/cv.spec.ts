import { expect, test } from '@playwright/test'
import { knownCheckFailure } from './helpers/known-failures'
import { waitForAnyDownload } from './helpers/page'
import { viewportName } from './helpers/viewports'

// M-03, browser half: /cv.pdf answers as a PDF, every CV control points at it,
// and the CV saves under the name Aleksandrs-Drozdovs-CV.pdf.
const CV_FILE_NAME = 'Aleksandrs-Drozdovs-CV.pdf'

test('/cv.pdf answers 200 as a PDF', async ({ request }) => {
  const response = await request.get('/cv.pdf')
  expect(response.status()).toBe(200)
  expect(response.headers()['content-type']).toContain('application/pdf')
  const body = await response.body()
  expect(body.subarray(0, 5).toString('latin1')).toBe('%PDF-')
})

test('every CV control on / points at /cv.pdf', async ({ page }) => {
  await page.goto('/')
  const controls = page.getByRole('link', { name: /\bCV\b/, includeHidden: true })
  expect(await controls.count()).toBeGreaterThan(0)
  for (const href of await controls.evaluateAll((links) => links.map((a) => a.getAttribute('href')))) {
    expect(href).toBe('/cv.pdf')
  }
})

// A case study is a landing page (plan section 3): a reader who arrives from a
// shared link sees a CV control at scroll 0, at every width, without opening
// anything, and it saves under his name.
for (const route of ['/projects/jobq', '/archive']) {
  test(`a CV control is in view at scroll 0 and saves under his name: ${route}`, async ({ page }) => {
    await page.goto(route)
    const controls = page.getByRole('link', { name: /\bCV\b/ })
    let inView = 0
    for (const control of await controls.all()) {
      if (!(await control.isVisible())) continue
      await expect(control).toHaveAttribute('href', '/cv.pdf')
      await expect(control).toHaveAttribute('download', CV_FILE_NAME)
      const box = (await control.boundingBox())!
      if (box.y >= 0 && box.y + box.height <= page.viewportSize()!.height) inView++
    }
    expect(inView, 'a CV control fully in view at scroll 0').toBeGreaterThan(0)
  })
}

test(`the CV saves as ${CV_FILE_NAME}`, async ({ page }) => {
  const where = { route: '/', viewport: viewportName(page.viewportSize()!), mode: 'default' as const }
  // While the check is listed in e2e/known-failures.json, the file must save
  // under the listed name. So a broken test still fails, and so does a fixed
  // file name, until the entry is deleted.
  const known = knownCheckFailure('cv-download-file-name', where)
  await page.goto('/')
  const control = page.locator('main').getByRole('link', { name: /\bCV\b/ }).first()
  await control.scrollIntoViewIfNeeded()
  const download = waitForAnyDownload(page)
  await control.click()
  const saved = (await download).suggestedFilename()
  const message = known
    ? `e2e/known-failures.json lists the CV as saving under ${known.actual} until ${known.owner}; if it now saves as ${CV_FILE_NAME}, delete the entry`
    : undefined
  expect(saved, message).toBe(known ? known.actual : CV_FILE_NAME)
})
