import type { MetadataRoute } from 'next'
import { robotsFile } from '@/lib/metadata'

// /robots.txt (S-04, S-07): crawling allowed on production, with the
// sitemap named; nothing allowed on a preview or development deployment.
export default function robots(): MetadataRoute.Robots {
  return robotsFile()
}
