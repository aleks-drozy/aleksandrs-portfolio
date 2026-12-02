import type { NextConfig } from 'next'
const nextConfig: NextConfig = {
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
export default nextConfig
