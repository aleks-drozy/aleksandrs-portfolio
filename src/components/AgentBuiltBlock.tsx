import { SectionHeader } from '@/components/SectionHeader'
import { AGENT_BUILT_LABEL, AGENT_BUILT_ROLE_LINE, agentBuilt, agentBuiltRepos, agentBuiltUrl } from '@/lib/data'

// The AI-agent-built block (plan section 4.4, WP-08, H-05): the seven Java
// repos AI agents built to a process Alex set up. Its visual treatment is
// fixed by the plan so it reads neither as more exhibits nor as a warning:
// one framed plate (surface-2, a 1 px hairline, no shadow) with the heading
// and lead inside; rows as a compact table, never "Fig." or "Exhibit", no
// display-serif stat column; the "AI-agent-built" chip once per row in mono
// 12 px ink with a 1 px ink-3 border and no fill; the repo name in mono 14 px
// as the link; the test count in mono 13 px ink-3. No row leads with the
// count. The block has no nav item.
//
// The round-3 recruiter review: the plate is never taller than the
// Experience section, so his own record outweighs work he did not write
// (e2e/agent-built.spec.ts measures both). The heading, the lead and the
// quoted role line always show. Each row is the chip, the name and the count:
// on a phone the chip and the count share the first line and the name takes
// the second; from 640 all three share one line. From 1024 the one-sentence
// description shows in a second column, and the count moves under the name.
export function AgentBuiltBlock() {
  return (
    <div className="rounded-sm border border-hair bg-surface-2 px-5 py-8 sm:px-8 md:px-10">
      <SectionHeader eyebrow={AGENT_BUILT_LABEL} title={agentBuilt.title} index="AGENT-BUILT" wide />

      <p className="-mt-4 max-w-[84ch] text-[0.95rem] leading-relaxed text-ink-2">{agentBuilt.lead}</p>
      <p className="mt-3 max-w-[84ch] text-[0.95rem] leading-relaxed text-ink-2">
        {agentBuilt.roleLineIntro} <q className="text-ink">{AGENT_BUILT_ROLE_LINE}</q>
      </p>

      <ul className="mt-6 border-b border-hair">
        {agentBuiltRepos.map((r) => (
          <li
            key={r.repo}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 border-t border-hair py-2.5 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-x-6 lg:gap-y-0.5"
          >
            {/* Below 640 this wrapper steps aside (display: contents) so the
                name can take the full row under the chip and the count. */}
            <div className="contents sm:flex sm:flex-row sm:flex-wrap sm:items-baseline sm:gap-x-3 lg:col-start-1 lg:row-start-1">
              <span className="col-start-1 row-start-1 justify-self-start rounded-sm border border-ink-3 px-1.5 py-px font-mono text-xs leading-5 text-ink">
                {AGENT_BUILT_LABEL}
              </span>
              <a
                href={agentBuiltUrl(r.repo)}
                target="_blank"
                rel="noopener noreferrer"
                className="col-span-2 row-start-2 mt-1 inline-flex min-h-6 items-center justify-self-start whitespace-nowrap font-mono text-sm text-ink transition-colors hover:text-cobalt sm:mt-0"
              >
                {r.repo}
                <span aria-hidden="true" className="text-ink-3">
                  &nbsp;↗
                </span>
              </a>
            </div>
            <p className="hidden text-sm leading-snug text-ink-2 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:block lg:pt-0.5">{r.line}</p>
            <p className="col-start-2 row-start-1 whitespace-nowrap pt-0.5 text-right font-mono text-[13px] text-ink-3 lg:col-start-1 lg:row-start-2 lg:pt-0 lg:text-left">
              {r.tests} JUnit tests
            </p>
          </li>
        ))}
      </ul>

      <p className="mt-4 text-[13px] leading-relaxed text-ink-3">{agentBuilt.footnote}</p>
    </div>
  )
}
