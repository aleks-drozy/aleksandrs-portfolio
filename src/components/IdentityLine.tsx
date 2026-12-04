import { DotJoined } from '@/components/DotJoined'
import { site } from '@/lib/data'

// The identity line on a page a reader may reach first from a shared link: a
// case study or /archive (plan section 3, "Case study pages as landing
// pages"). Whose page it is, then the CV, email and LinkedIn, one click each.
// No line of it starts with a middle dot (DotJoined).
export const IDENTITY_PARTS = [site.name, 'Graduate software engineer', 'Dublin'] as const
export const IDENTITY = IDENTITY_PARTS.join(' · ')

const LINK = 'inline-flex min-h-6 items-center text-cobalt underline decoration-cobalt/40 underline-offset-2 hover:decoration-cobalt'

export function IdentityLine() {
  return (
    <div data-identity className="mt-4 flex flex-wrap items-baseline gap-x-5 gap-y-1 text-sm text-ink-2">
      <p>
        <DotJoined parts={IDENTITY_PARTS} />
      </p>
      <ul className="flex flex-wrap gap-x-4">
        <li>
          <a href={site.cvUrl} download={site.cvFileName} className={LINK}>
            CV
          </a>
        </li>
        <li>
          <a href={`mailto:${site.email}`} className={LINK}>
            Email
          </a>
        </li>
        <li>
          <a href={site.linkedin} target="_blank" rel="noopener noreferrer" className={LINK}>
            LinkedIn
          </a>
        </li>
      </ul>
    </div>
  )
}
