import Link from 'next/link'
import { projectLinks } from '@/lib/case-studies'

// The same three links on every exhibit and archive row, where they exist:
// Case study, Source and Live (plan section 3). Each accessible name starts
// with the visible word and adds the project, "Case study: jobq", so no two
// links on a page share a name and point to different places (A-10) and the
// visible text stays inside the name (2.5.3). An aria-label, because Chromium
// puts a space before a visually hidden suffix ("Case study : jobq"). The
// arrows are decoration. Each link is at least 24 px tall (A-12).
export function ProjectLinks({ slug, title, className = '' }: { slug: string; title: string; className?: string }) {
  const { source, live } = projectLinks(slug)
  const link = 'inline-flex min-h-6 items-center font-mono text-xs'
  return (
    <div className={`flex flex-wrap items-center gap-x-5 gap-y-1 ${className}`}>
      <Link href={`/projects/${slug}`} aria-label={`Case study: ${title}`} className={`${link} text-cobalt hover:underline`}>
        Case study<span aria-hidden="true">&nbsp;→</span>
      </Link>
      {source && (
        <a href={source} target="_blank" rel="noopener noreferrer" aria-label={`Source: ${title}`} className={`${link} text-ink-3 hover:text-cobalt`}>
          Source<span aria-hidden="true">&nbsp;↗</span>
        </a>
      )}
      {live && (
        <a href={live} target="_blank" rel="noopener noreferrer" aria-label={`Live: ${title}`} className={`${link} text-ink-3 hover:text-cobalt`}>
          Live<span aria-hidden="true">&nbsp;↗</span>
        </a>
      )}
    </div>
  )
}
