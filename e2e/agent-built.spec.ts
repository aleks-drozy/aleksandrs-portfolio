import { expect, test } from '@playwright/test'
import { AGENT_BUILT_LABEL, AGENT_BUILT_ROLE_LINE, agentBuilt, agentBuiltRepos } from '../src/lib/data'
import { fontsReady } from './helpers/page'

// WP-08 in the browser (plan section 4.4, H-05, A-15): the AI-agent-built
// block's ARIA snapshot, its place on the page, no nav item, the fixed chip
// style, the row layout and its height: never taller than the Experience
// section (the round-3 recruiter review). Unit checks of its copy are in
// src/lib/agent-built.test.tsx.

const BLOCK = '#ai-built'

// A regex for the text. ": " is written ":\s", because the template is YAML.
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&').replace(/: /g, ':\\s')

// Generated from the data, so it follows the list; it fixes the structure:
// heading, lead, the quoted role line, then every row as label, repo link,
// sentence (shown from 1024 only) and test count, then the footnote.
function blockSnapshot(withSentence: boolean): string {
  const rows = agentBuiltRepos
    .map((r) =>
      [
        `    - listitem:`,
        `      - text: ${AGENT_BUILT_LABEL}`,
        `      - link "${r.repo}"`,
        ...(withSentence ? [`      - paragraph: /${escape(r.line)}/`] : []),
        `      - paragraph: ${r.tests} JUnit tests`,
      ].join('\n'),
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
  await expect(page.locator(BLOCK)).toMatchAriaSnapshot(blockSnapshot(page.viewportSize()!.width >= 1024))
})

// The round-3 recruiter review: his own record outweighs work he did not
// write, so the block is never taller than the Experience section, and it
// gets there without hiding the heading, the lead or the quoted role line.
test('the block is no taller than the Experience section, and keeps its heading, lead and role line', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' })
  await fontsReady(page)
  const height = (id: string) => page.locator(`section#${id}`).evaluate((el) => el.getBoundingClientRect().height)
  const block = await height('ai-built')
  const record = await height('experience')
  expect(block, `the AI-agent-built section is ${Math.round(block)} px, Experience ${Math.round(record)} px`).toBeLessThanOrEqual(record)
  await expect(page.locator(BLOCK).getByRole('heading', { level: 2, name: agentBuilt.title })).toBeVisible()
  await expect(page.locator(BLOCK).getByText(agentBuilt.lead, { exact: true })).toBeVisible()
  await expect(page.locator(`${BLOCK} q`)).toHaveText(AGENT_BUILT_ROLE_LINE)
  await expect(page.locator(`${BLOCK} q`)).toBeVisible()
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

// Each row: the chip, the name and the count (the round-3 recruiter review).
// Below 640 the chip and the count share the first line and the name takes
// the second; from 640 the three share one line. The sentence shows from
// 1024, in a column of its own right of the name, with the count under the
// name.
test('each row is the chip, the name and the count, with the sentence from 1024', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' })
  await fontsReady(page)
  const width = page.viewportSize()!.width
  const sameLine = (a: { y: number; height: number }, b: { y: number; height: number }) => Math.abs(a.y + a.height / 2 - (b.y + b.height / 2)) < 8
  for (const row of await page.locator(`${BLOCK} li`).all()) {
    const chip = (await row.getByText(AGENT_BUILT_LABEL, { exact: true }).boundingBox())!
    const name = (await row.getByRole('link').boundingBox())!
    const sentence = row.locator('p').filter({ hasNotText: /JUnit tests$/ })
    const count = (await row.locator('p').filter({ hasText: /JUnit tests$/ }).boundingBox())!
    const r = (await row.boundingBox())!
    // The name never breaks at a hyphen: one line at every width.
    expect(name.height, `${await row.getByRole('link').innerText()} stays on one line`).toBeLessThan(30)
    if (width >= 1024) {
      await expect(sentence).toBeVisible()
      const s = (await sentence.boundingBox())!
      expect(s.x, 'the sentence sits right of the name').toBeGreaterThan(name.x + name.width)
      expect(count.y, 'the count sits under the name').toBeGreaterThanOrEqual(name.y + name.height - 2)
      expect(Math.abs(count.x - chip.x), 'the count lines up with the chip').toBeLessThanOrEqual(1)
    } else {
      await expect(sentence).toBeHidden()
      if (width >= 640) {
        expect(sameLine(chip, name), 'the chip and the name share a line').toBe(true)
        expect(sameLine(name, count), 'the name and the count share a line').toBe(true)
      } else {
        expect(sameLine(chip, count), 'the chip and the count share the first line').toBe(true)
        expect(name.y, 'the name sits under the chip').toBeGreaterThanOrEqual(chip.y + chip.height - 1)
      }
      expect(Math.abs(count.x + count.width - (r.x + r.width)), 'the count ends at the row’s right edge').toBeLessThanOrEqual(1)
    }
  }
})
