import Link from 'next/link'
import { projectLinks } from '@/lib/case-studies'

// The same three links on every exhibit and archive row, where they exist:
// Case study, Source and Live (plan section 3). Each keeps its visible word at
// the start of its accessible name and adds the project, so no two links on a
// page share a name and point to different places ("Case study: jobq", A-10).
// The arrows are hidden from assistive technology. Each link is at least
// 24 px tall (A-12).
export function ProjectLinks({ slug, title, className = '' }: { slug: string; title: string; className?: string }) {
  const { source, live } = projectLinks(slug)
  const name = <span className="sr-only">: {title}</span>
  const link = 'inline-flex min-h-6 items-center font-mono text-xs'
  return (
    <div className={`flex flex-wrap items-center gap-x-5 gap-y-1 ${className}`}>
      <Link href={`/projects/${slug}`} className={`${link} text-cobalt hover:underline`}>
        Case study{name}
        <span aria-hidden="true">&nbsp;→</span>
      </Link>
      {source && (
        <a href={source} target="_blank" rel="noopener noreferrer" className={`${link} text-ink-3 hover:text-cobalt`}>
          Source{name}
          <span aria-hidden="true">&nbsp;↗</span>
        </a>
      )}
      {live && (
        <a href={live} target="_blank" rel="noopener noreferrer" className={`${link} text-ink-3 hover:text-cobalt`}>
          Live{name}
          <span aria-hidden="true">&nbsp;↗</span>
        </a>
      )}
    </div>
  )
}
