import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { EquityCurve, FIG_DRAW_CLASS } from './EquityCurve'
import { FYP_EQUITY_POINTS, FYP_RESULTS } from '@/lib/fyp-data'
import { keyframe, rulesFor } from '@/test/css'

// The prefers-reduced-motion case lives in EquityCurve.reduced-motion.test.tsx.
// The line draw is CSS only (globals.css, WP-09): the markup is the finished
// figure, and the stylesheet decides whether the clip widens from nothing.

describe('EquityCurve', () => {
  it('renders an accessible chart naming the real result', () => {
    render(<EquityCurve />)
    const svg = screen.getByRole('img')
    expect(svg).toHaveAccessibleName(/72 trades.*28,400/)
  })

  it('draws the equity line through every data point', () => {
    const { container } = render(<EquityCurve />)
    const line = container.querySelector('path[fill="none"]')
    expect(line).not.toBeNull()
    const d = line!.getAttribute('d')!
    expect(d.startsWith('M')).toBe(true)
    // one M plus one L per remaining point
    const commands = d.match(/[ML]/g)!
    expect(commands).toHaveLength(FYP_EQUITY_POINTS.length)
    expect(d).not.toMatch(/NaN/)
  })

  it('shows the in-sample net P&L, win rate, and profit factor', () => {
    render(<EquityCurve />)
    expect(screen.getByText(FYP_RESULTS.inSample.netPnl)).toBeInTheDocument()
    expect(screen.getByText(FYP_RESULTS.inSample.winRate)).toBeInTheDocument()
    expect(screen.getByText(FYP_RESULTS.inSample.profitFactor)).toBeInTheDocument()
  })

  // WP-10, plan section 3: on the first screen the figure has a two-line
  // caption and three stacked rows; the in-sample figure is in ink, not green,
  // so the verdict carries equal weight; win rate and profit factor stay on
  // the case study.
  it('in its hero variant shows the caption, three rows and the verdict link, with the figure in ink', () => {
    const { container } = render(<EquityCurve variant="hero" />)
    expect(container.querySelector('figcaption')).toHaveTextContent('Fig. 01 · NASDAQ-100 final-year strategy · in-sample backtest')
    const rows = [...container.querySelectorAll('dl > div')].map((row) => row.textContent?.replace(/\s+/g, ' ').trim())
    expect(rows).toEqual([
      'In-sample backtest: +$28,400',
      'Out-of-sample test: 1,402 trades, about 10 years, 3 markets',
      'Verdict: edge disproven Read the verdict →',
    ])
    // Each term comes before its value (A-04).
    for (const row of container.querySelectorAll('dl > div')) {
      expect([...row.children].map((el) => el.tagName)).toEqual(['DT', 'DD'])
    }
    const pnl = screen.getByText(FYP_RESULTS.inSample.netPnl)
    expect(pnl.closest('dd')).toHaveClass('text-ink')
    expect(pnl.closest('.text-pos')).toBeNull()
    expect(screen.getByRole('link', { name: 'Read the verdict' })).toHaveAttribute('href', '/projects/fyp-strategy-engine')
    expect(screen.queryByText(FYP_RESULTS.inSample.winRate)).toBeNull()
    expect(screen.queryByText(FYP_RESULTS.inSample.profitFactor)).toBeNull()
    // The same real curve as the case study.
    expect(screen.getByRole('img')).toHaveAccessibleName(/72 trades.*28,400/)
  })

  it('starts the reveal hidden when motion is allowed', () => {
    const { container } = render(<EquityCurve />)
    const clipRect = container.querySelector('clipPath rect')
    expect(clipRect).toHaveClass(FIG_DRAW_CLASS)
    // With motion allowed, and only then, the clip runs the draw animation,
    // whose first keyframe is a clip of zero width.
    const draw = rulesFor(`.${FIG_DRAW_CLASS}`)
    expect(draw.map((r) => r.conditions)).toEqual([['@media (prefers-reduced-motion: no-preference)']])
    expect(draw[0].body).toMatch(/animation:\s*fig-draw\s/)
    expect(keyframe('fig-draw', 'from')).toMatch(/^transform:\s*scaleX\(0\);?$/)
  })
})
