import type { NextConfig } from 'next'
import { PHASE_PRODUCTION_BUILD } from 'next/constants'
import { assertReleaseReady } from './src/content/claims-ledger'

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
    ]
  },
}

// H-04: a release build (RELEASE=1 npm run build) stops while any row of the
// claims ledger is still pending. Other builds and the dev server are not
// affected.
export default function config(phase: string): NextConfig {
  if (phase === PHASE_PRODUCTION_BUILD) assertReleaseReady(process.env)
  return nextConfig
}
