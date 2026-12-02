import type { NextConfig } from 'next'
import { PHASE_PRODUCTION_BUILD } from 'next/constants'
import { assertReleaseReady } from './src/content/claims-ledger'
import { assertExhibitGate } from './src/lib/exhibit-gate'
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

// A release build (RELEASE=1 npm run build) stops while any row of the claims
// ledger is still pending (H-04), and while the exhibit walk-through gate is
// open: an exhibit unanswered, or one of the first three not confirmed (H-07).
// Other builds and the dev server are not affected.
export default function config(phase: string): NextConfig {
  if (phase === PHASE_PRODUCTION_BUILD) {
    assertReleaseReady(process.env)
    assertExhibitGate(process.env)
  }
  return nextConfig
}
