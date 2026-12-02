import { expect, test } from '@playwright/test'
import { AGENT_BUILT_LABEL, AGENT_BUILT_ROLE_LINE, agentBuilt, agentBuiltRepos } from '../src/lib/data'

// WP-08 in the browser (plan section 4.4, H-05, A-15): the AI-agent-built
// block's ARIA snapshot, its place on the page, no nav item, the fixed chip
// style and the row layout (stacked at 375; the count right-aligned on the
// same row from 768). Unit checks of its copy are in src/lib/agent-built.test.tsx.

const BLOCK = '#ai-built'

// A regex for the text. ": " is written ":\s", because the template is YAML.
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&').replace(/: /g, ':\\s')

// Generated from the data, so it follows the list; it fixes the structure:
// heading, lead, the quoted role line, then every row as label, repo link,
// sentence and test count, then the footnote.
function blockSnapshot(): string {
  const rows = agentBuiltRepos
    .map(
      (r) => `    - listitem:
      - text: ${AGENT_BUILT_LABEL}
      - link "${r.repo}"
      - paragraph: /${escape(r.line)}/
      - paragraph: ${r.tests} JUnit tests`,
    )
    .join('\n')
  return `
- heading "${agentBuilt.title}" [level=2]
- paragraph: /${escape(agentBuilt.lead)}/
- paragraph: /${escape(agentBuilt.roleLineIntro)}.*${escape(AGENT_BUILT_ROLE_LINE)}/
- list:
${rows}
- paragraph: /${escape(agentBuilt.footnote)}/
`
}

test('the block matches its ARIA snapshot', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator(BLOCK)).toMatchAriaSnapshot(blockSnapshot())
})

test('the block sits after Experience and before the archive, and has no nav item', async ({ page }) => {
  await page.goto('/')
  const order = await page.evaluate(() => [...document.querySelectorAll('main section[id]')].map((s) => s.id))
  expect(order.indexOf('experience')).toBeGreaterThanOrEqual(0)
  expect(order.indexOf('ai-built')).toBe(order.indexOf('experience') + 1)
  expect(order.indexOf('archive')).toBe(order.indexOf('ai-built') + 1)
  await expect(page.locator('a[href="#ai-built"], a[href="/#ai-built"]')).toHaveCount(0)
  await expect(page.getByRole('navigation').getByText(/agent/i)).toHaveCount(0)
})

test('the plate and every chip keep the fixed treatment', async ({ page }) => {
  await page.goto('/')
  const plate = page.locator(`${BLOCK} > div > div`).first()
  await expect(plate).toHaveCSS('background-color', 'rgb(240, 243, 248)')
  await expect(plate).toHaveCSS('box-shadow', 'none')
  await expect(plate).toHaveCSS('border-top-width', '1px')

  const chips = page.locator(`${BLOCK} li`).getByText(AGENT_BUILT_LABEL, { exact: true })
  await expect(chips).toHaveCount(agentBuiltRepos.length)
  for (const chip of await chips.all()) {
    await expect(chip).toBeVisible()
    await expect(chip).toHaveCSS('color', 'rgb(18, 21, 28)')
    await expect(chip).toHaveCSS('border-top-color', 'rgb(93, 101, 117)')
    await expect(chip).toHaveCSS('border-top-width', '1px')
    await expect(chip).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
    await expect(chip).toHaveCSS('font-size', '12px')
  }
})

// The round-2 designer review: three columns only from 1024. At 768 they left
// the sentence about 240 px wide, so the rows stay stacked below 1024.
test('rows stack below 1024 and put the count on the same line from 1024', async ({ page }) => {
  await page.goto('/')
  const wide = page.viewportSize()!.width >= 1024
  for (const row of await page.locator(`${BLOCK} li`).all()) {
    const count = row.locator('p').filter({ hasText: /JUnit tests$/ })
    const sentence = row.locator('p').filter({ hasNotText: /JUnit tests$/ })
    const s = (await sentence.boundingBox())!
    const c = (await count.boundingBox())!
    const r = (await row.boundingBox())!
    if (wide) {
      await expect(count).toHaveCSS('text-align', 'right')
      expect(c.y, 'the count starts on the sentence’s first line').toBeLessThan(s.y + s.height / 2)
      expect(c.x, 'the count sits right of the sentence').toBeGreaterThan(s.x + s.width - 1)
      expect(Math.abs(c.x + c.width - (r.x + r.width)), 'the count ends at the row’s right edge').toBeLessThanOrEqual(1)
    } else {
      expect(c.y, 'the count is on its own line below the sentence').toBeGreaterThanOrEqual(s.y + s.height - 1)
    }
  }
})
