import type { MetadataRoute } from 'next'
import { sitemapEntries } from '@/lib/metadata'

// /sitemap.xml (S-04): the homepage, /archive and every listed case study.
export default function sitemap(): MetadataRoute.Sitemap {
  return sitemapEntries()
}
