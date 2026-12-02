import { expect, test } from '@playwright/test'
import { describeModes } from './helpers/modes'
import { openFigurePanels, watchPage } from './helpers/page'

// The no-WebGL fallback: with every WebGL context request refused, opening
// Fig. 02a and Fig. 02b shows their static SVG figures, draws no canvas and
// logs no error.
describeModes(['no-webgl'], () => {
  test('Fig. 02 falls back to static figures without WebGL', async ({ page }) => {
    const problems = watchPage(page)
    await page.goto('/', { waitUntil: 'networkidle' })

    const webgl = await page.evaluate(() => !!document.createElement('canvas').getContext('webgl'))
    expect(webgl, 'the no-WebGL init script did not take effect').toBe(false)

    expect(await openFigurePanels(page, 'fallback')).toBe(2)
    await expect(page.locator('main canvas')).toHaveCount(0)

    const errors = problems.filter((p) => p.kind !== 'console-warning').map((p) => `${p.kind}: ${p.text}`)
    expect(errors, errors.join('\n')).toEqual([])
  })
})
