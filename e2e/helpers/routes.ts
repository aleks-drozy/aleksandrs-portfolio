// The routes every browser spec checks (plan section 5.1).
// `/archive` joins this list in WP-07, the package that builds it.

export const NOT_FOUND_ROUTE = '/this-page-does-not-exist'

export const CHECKED_ROUTES = [
  '/',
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
