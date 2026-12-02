import { caseStudies } from '../../src/lib/case-studies'

// The routes every browser spec checks (plan section 5.1). `/archive`
// joined in WP-07, the package that built it.

export const NOT_FOUND_ROUTE = '/this-page-does-not-exist'

export const CHECKED_ROUTES = [
  '/',
  '/archive',
  '/projects/options-pricing-engine',
  // Renders Fig. 01, the equity curve.
  '/projects/fyp-trading-strategy',
  '/projects/jobq',
  NOT_FOUND_ROUTE,
] as const

export type CheckedRoute = (typeof CHECKED_ROUTES)[number]

export function expectedStatus(route: string): number {
  return route === NOT_FOUND_ROUTE ? 404 : 200
}

// The case studies outside CHECKED_ROUTES. The checks that hold on every
// route (no dashes, whole stat values, the label floor) visit these too,
// in the default mode only.
export const OTHER_CASE_STUDY_ROUTES = caseStudies
  .map((cs) => `/projects/${cs.slug}`)
  .filter((route) => !(CHECKED_ROUTES as readonly string[]).includes(route))
