import type { NextConfig } from 'next'
import { PHASE_PRODUCTION_BUILD } from 'next/constants'
import { ledgerReport } from './src/content/claims-ledger'
import { orderReport } from './src/lib/exhibit-order'
import { assertRelease } from './src/lib/release'
import { isIndexable } from './src/lib/site-url'

export const nextConfig: NextConfig = {
  images: {
    remotePatterns: [{ protocol: 'https', hostname: 'cdn.jsdelivr.net' }],
  },
  // /cv.pdf saves under his name, the same name the CV links give in their
  // download attribute (site.cvFileName in src/lib/data.ts). Inline, so a
  // shared link to /cv.pdf still opens in the browser's PDF viewer.
  async headers() {
    return [
      {
        source: '/cv.pdf',
        headers: [{ key: 'Content-Disposition', value: 'inline; filename="Aleksandrs-Drozdovs-CV.pdf"' }],
      },
      // A preview or development deployment is never indexed (S-07): every
      // response says so, the PDF and the images included, beside the
      // noindex in each page and a robots.txt that allows nothing.
      ...(isIndexable() ? [] : [{ source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex' }] }]),
    ]
  },
}

// A release build stops while any row of the claims ledger is still pending
// (H-04), or while the exhibit order is not settled: a how-built key still
// pending, or one of the first three exhibits not lead A (H-07). A release
// build is RELEASE=1 or Vercel's production build (src/lib/release.ts), so a
// merge to master fails its deploy, and the live site stays up, until both
// are ready. Both checks run, and one error lists everything still open.
// Preview builds and the dev server are not affected.
export default function config(phase: string): NextConfig {
  if (phase === PHASE_PRODUCTION_BUILD) assertRelease(process.env, () => [ledgerReport(), orderReport()])
  return nextConfig
}
