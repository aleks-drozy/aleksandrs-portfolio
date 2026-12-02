import { expect, test } from '@playwright/test'
import { fontsReady, SCROLL_FADE } from './helpers/page'
import { FADE_DISTANCE, walkForFaint } from './helpers/visibility'
import { viewportName } from './helpers/viewports'

// R-04 (d) and (e), plan section 5.6 and WP-09: the homepage's scroll effect
// is CSS only, behind @supports (animation-timeline: view()) and
// prefers-reduced-motion: no-preference, with no class added by script. It
// moves 8 px of travel only, with no delay, and has finished once a block's
// top edge is 48 px into the viewport. It never touches opacity: the round-2
// accessibility review's resting-contrast rule says nothing more than 48 px
// above the bottom edge may be under full opacity, and text that is never
// transparent cannot come to rest part transparent. The page is walked in
// 100 px steps to the very bottom. Default mode. (The case studies and
// /archive have no such blocks.)

const FADE = `.${SCROLL_FADE}`

test('the scroll fade is CSS only, behind its feature and motion checks', async ({ page, request }) => {
  const response = await page.goto('/', { waitUntil: 'networkidle' })
  expect(response?.status()).toBe(200)

  // The only rule that gives the class its animation sits inside both checks.
  const rules = await page.evaluate((selector) => {
    const found: { conditions: string[]; animation: string }[] = []
    const visit = (list: CSSRuleList) => {
      for (const rule of list) {
        if (rule instanceof CSSStyleRule && rule.selectorText === selector) {
          const conditions: string[] = []
          for (let parent = rule.parentRule; parent; parent = parent.parentRule) {
            if (parent instanceof CSSConditionRule) conditions.push(`${parent.constructor.name} ${parent.conditionText}`)
          }
          found.push({ conditions, animation: rule.style.animationName })
        }
        if ('cssRules' in rule) visit((rule as CSSGroupingRule).cssRules)
      }
    }
    for (const sheet of document.styleSheets) visit(sheet.cssRules)
    return found
  }, FADE)
  expect(rules.length, `rules for ${FADE}`).toBe(1)
  expect(rules[0].animation).toBe('scroll-fade')
  expect(rules[0].conditions.join(' | ')).toMatch(/CSSMediaRule \(prefers-reduced-motion: ?no-preference\)/)
  expect(rules[0].conditions.join(' | ')).toMatch(/CSSSupportsRule \(animation-timeline: ?view\(\)\)/)

  // The class is in the server HTML on every block that has it: no script adds it.
  const html = await (await request.get('/')).text()
  const inHtml = [...html.matchAll(/class="([^"]*)"/g)].filter((m) => m[1].split(/\s+/).includes(SCROLL_FADE)).length
  const inPage = await page.locator(FADE).count()
  expect(inPage, 'the homepage should have fade blocks').toBeGreaterThan(5)
  expect(inPage).toBe(inHtml)

  // Each block's one animation follows its own view, not time, moves 8 px of
  // travel and nothing else, with no delay, and ends 48 px into the viewport.
  const animations = await page.locator(FADE).evaluateAll((elements) =>
    elements.map((el) => {
      const list = el.getAnimations()
      const effect = list[0]?.effect as KeyframeEffect | undefined
      const style = getComputedStyle(el)
      return {
        count: list.length,
        name: list[0] instanceof CSSAnimation ? list[0].animationName : '',
        scrollDriven: !!list[0] && list[0].timeline !== document.timeline && list[0].timeline?.constructor.name === 'ViewTimeline',
        delay: effect?.getTiming().delay ?? null,
        range: `${style.getPropertyValue('animation-range-start')} ${style.getPropertyValue('animation-range-end')}`,
        frames: (effect?.getKeyframes() ?? []).map(({ offset, transform }) => ({ offset, transform })),
        properties: [...new Set((effect?.getKeyframes() ?? []).flatMap((frame) => Object.keys(frame)))]
          .filter((key) => !['offset', 'computedOffset', 'easing', 'composite'].includes(key))
          .sort(),
      }
    }),
  )
  for (const a of animations) {
    expect(a.count).toBe(1)
    expect(a.name).toBe('scroll-fade')
    expect(a.scrollDriven).toBe(true)
    expect(a.delay).toBe(0)
    expect(a.properties, 'the effect moves the block and never touches its opacity').toEqual(['transform'])
    expect(a.range).toMatch(/^entry 0(px|%)? entry 48px$/)
    expect(a.frames[0]).toMatchObject({ offset: 0, transform: 'translateY(8px)' })
  }
})

test('nothing more than 48 px above the bottom edge is under full opacity, at any scroll position', async ({ page }) => {
  test.setTimeout(240_000)
  const response = await page.goto('/', { waitUntil: 'networkidle' })
  expect(response?.status()).toBe(200)
  await fontsReady(page)

  // The effect is real: at the top, a block well below the first screen
  // still sits 8 px low, waiting for the reader.
  const below = await page.locator(FADE).evaluateAll((elements) =>
    elements
      .filter((el) => el.getBoundingClientRect().top > window.innerHeight + 200)
      .map((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform === 'none' ? undefined : getComputedStyle(el).transform).m42),
  )
  expect(below.length).toBeGreaterThan(0)
  expect(Math.max(...below)).toBe(8)

  // Walking down in 100 px steps, everything more than 48 px above the
  // bottom edge is at full opacity at every stop, and at the bottom of the
  // page everything in view is.
  const problems = await walkForFaint(page, FADE_DISTANCE)
  expect(problems, `at ${viewportName(page.viewportSize()!)}:\n${problems.join('\n')}`).toEqual([])
})
