import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Disclosure } from './Disclosure'

// The Fig. 02 toggles say their state in words (the round-3 designer review):
// no plus and no minus sign, which under the marker rule reads as a dash.
// e2e/no-dashes.spec.ts also refuses the minus sign on every rendered page.
const MINUS = String.fromCodePoint(0x2212)

describe('the disclosure toggle', () => {
  it('says Open, then Close, in words only', () => {
    const { container } = render(
      <Disclosure label="Fig. 02a · Live Black-Scholes price surface" hint="Interactive · WebGL">
        <p>panel</p>
      </Disclosure>,
    )
    const button = screen.getByRole('button')
    const state = () => container.querySelector('[data-disclosure-state]')!
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(state().textContent).toBe('Open')
    fireEvent.click(button)
    expect(button).toHaveAttribute('aria-expanded', 'true')
    expect(state().textContent).toBe('Close')
    expect(screen.getByText('panel')).toBeInTheDocument()
    expect(button.textContent).not.toMatch(new RegExp(`[+${MINUS}]`))
  })

  it('keeps the state word out of the button’s name; aria-expanded carries it', () => {
    const { container } = render(
      <Disclosure label="Fig. 02b · SPY implied-volatility smile">
        <p>panel</p>
      </Disclosure>,
    )
    expect(container.querySelector('[data-disclosure-state]')).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getByRole('button', { name: 'Fig. 02b · SPY implied-volatility smile' })).toBeInTheDocument()
  })
})
