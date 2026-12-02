import { describe, expect, it } from 'vitest'
import { assertRelease, isReleaseBuild, releaseError, type ReleaseReport } from './release'

// The release check fails closed (src/lib/release.ts): a build is a release
// build when RELEASE=1 or when Vercel builds production, and one error lists
// every problem from every check.

const ledger: ReleaseReport = { check: 'the claims ledger', problems: ['row-a (waiting on WP-00b item 7): a figure'] }
const order: ReleaseReport = { check: 'the exhibit order', problems: ['jobq has no how-built key yet'] }
const clean = (check: string): ReleaseReport => ({ check, problems: [] })

describe('a release build', () => {
  it('is one asked for with RELEASE=1', () => {
    expect(isReleaseBuild({ RELEASE: '1' })).toBe(true)
  })

  it('is Vercel’s production build, with no RELEASE set', () => {
    expect(isReleaseBuild({ VERCEL_ENV: 'production' })).toBe(true)
  })

  it('is not a preview, development or plain local build', () => {
    expect(isReleaseBuild({})).toBe(false)
    expect(isReleaseBuild({ RELEASE: '0' })).toBe(false)
    expect(isReleaseBuild({ VERCEL_ENV: 'preview' })).toBe(false)
    expect(isReleaseBuild({ VERCEL_ENV: 'development' })).toBe(false)
  })
})

describe('the release error', () => {
  it('lists the problems of every check that is not ready, in one message', () => {
    const error = releaseError([ledger, order])
    expect(error?.message).toMatch(/the claims ledger and the exhibit order not ready/)
    expect(error?.message).toContain('row-a (waiting on WP-00b item 7): a figure')
    expect(error?.message).toContain('jobq has no how-built key yet')
  })

  it('leaves out a check that is ready, and is null when every check is', () => {
    expect(releaseError([clean('the claims ledger'), order])?.message).not.toContain('the claims ledger')
    expect(releaseError([clean('a'), clean('b')])).toBeNull()
  })
})

describe('assertRelease', () => {
  it('throws on Vercel’s production build while a check has a problem', () => {
    expect(() => assertRelease({ VERCEL_ENV: 'production' }, () => [ledger, order])).toThrow(/Release build stopped/)
  })

  it('does not even run the checks on a preview build', () => {
    let ran = false
    assertRelease({ VERCEL_ENV: 'preview' }, () => {
      ran = true
      return [ledger]
    })
    expect(ran).toBe(false)
  })

  it('lets a release build through when every check is ready', () => {
    expect(() => assertRelease({ RELEASE: '1' }, () => [clean('a'), clean('b')])).not.toThrow()
  })
})
