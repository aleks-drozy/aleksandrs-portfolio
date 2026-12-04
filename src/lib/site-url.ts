// The site's address, in one place (S-07). Every canonical link, Open Graph
// URL, sitemap entry and the robots file build on it, and nothing else in src
// spells it out (src/lib/metadata.test.ts checks).
export const SITE_URL = 'https://aleksandrs-portfolio.vercel.app'

// The address as the page footers show it.
export const SITE_HOST = new URL(SITE_URL).host

// An absolute URL on the site for a path such as "/projects/jobq". The
// homepage is the bare address, as Next.js writes its canonical link, so the
// canonical, og:url, sitemap and structured data all name it the same way.
export function absoluteUrl(path: string): string {
  return path === '/' ? SITE_URL : new URL(path, SITE_URL).toString()
}

type Env = Record<string, string | undefined>

// Only production may be indexed (S-07). Vercel sets VERCEL_ENV to
// "production", "preview" or "development" at build time. A build with no
// VERCEL_ENV (a local `next build`) counts as production, so a local
// Lighthouse run scores the site as production will serve it.
export function isIndexable(env: Env = process.env): boolean {
  return env.VERCEL_ENV === undefined || env.VERCEL_ENV === '' || env.VERCEL_ENV === 'production'
}
