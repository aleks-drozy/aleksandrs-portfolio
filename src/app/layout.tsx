import type { Metadata } from 'next'
import { Fraunces } from 'next/font/google'
import { GeistSans } from 'geist/font/sans'
import { GeistMono } from 'geist/font/mono'
import { SkipLink } from '@/components/SkipLink'
import { RouteFocusReset } from '@/components/RouteFocusReset'
import { rootMetadata } from '@/lib/metadata'
import './globals.css'

const fraunces = Fraunces({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  variable: '--font-fraunces',
  display: 'swap',
})

// The base for every route's metadata, and no canonical of its own: each
// route names its own address (S-01, src/lib/metadata.ts).
export const metadata: Metadata = rootMetadata()

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${fraunces.variable} ${GeistSans.variable} ${GeistMono.variable}`}>
      <body>
        {/* First in the tab order on every route, before any header (A-02). */}
        <SkipLink />
        {/* After a client-side route change, Tab starts again at the skip link (R-03). */}
        <RouteFocusReset />
        {children}
      </body>
    </html>
  )
}
