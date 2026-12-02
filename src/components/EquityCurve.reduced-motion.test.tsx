import { describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { EquityCurve, FIG_DRAW_CLASS } from './EquityCurve'
import { globalRules } from '@/test/css'

// The line draw is CSS only (WP-09). With reduced motion the stylesheet gives
// the clip no animation, so what shows is the markup itself, which must be
// the full curve. The browser check is e2e/reduced-motion.spec.ts.

describe('EquityCurve with prefers-reduced-motion', () => {
  it('reveals the full curve immediately instead of animating', () => {
    const { container } = render(<EquityCurve />)
    const clipRect = container.querySelector('clipPath rect')
    expect(clipRect).not.toBeNull()
    // the clip is the full viewBox width (720) in the markup, not 0
    expect(parseFloat(clipRect!.getAttribute('width')!)).toBe(720)
    expect(clipRect!.getAttribute('transform')).toBeNull()
    // and nothing in the stylesheet narrows it unless motion is allowed
    const moving = globalRules().filter((r) => r.selector.includes(`.${FIG_DRAW_CLASS}`) && /animation|transform/.test(r.body))
    expect(moving.length).toBeGreaterThan(0)
    for (const rule of moving) expect(rule.conditions).toContain('@media (prefers-reduced-motion: no-preference)')
  })
})
