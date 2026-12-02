import { SectionHeader } from '@/components/SectionHeader'
import { AGENT_BUILT_LABEL, AGENT_BUILT_ROLE_LINE, agentBuilt, agentBuiltRepos, agentBuiltUrl } from '@/lib/data'

// The AI-agent-built block (plan section 4.4, WP-08, H-05): the seven Java
// repos AI agents built to a process Alex set up. Its visual treatment is
// fixed by the plan so it reads neither as more exhibits nor as a warning:
// one framed plate (surface-2, a 1 px hairline, no shadow) with the heading
// and lead inside; rows as a compact table, never "Fig." or "Exhibit", no
// display-serif stat column; the "AI-agent-built" chip once per row in mono
// 12 px ink with a 1 px ink-3 border and no fill; the repo name in mono 14 px
// as the link; the sentence in 15 px ink-2; the test count in mono 13 px
// ink-3, right-aligned from 1024 and on its own last line below (the round-2
// designer review: at 768 three columns left the sentence about 240 px wide,
// so the rows stay stacked below 1024). No row leads
// with the count. The block has no nav item.
export function AgentBuiltBlock() {
  return (
    <div className="rounded-sm border border-hair bg-surface-2 px-5 py-9 sm:px-8 md:px-10 md:py-11">
      <SectionHeader eyebrow={AGENT_BUILT_LABEL} title={agentBuilt.title} index="AGENT-BUILT" />

      <p className="-mt-4 max-w-[68ch] text-[0.95rem] leading-relaxed text-ink-2">{agentBuilt.lead}</p>
      <p className="mt-4 max-w-[68ch] text-[0.95rem] leading-relaxed text-ink-2">
        {agentBuilt.roleLineIntro} <q className="text-ink">{AGENT_BUILT_ROLE_LINE}</q>
      </p>

      <ul className="mt-9 border-b border-hair">
        {agentBuiltRepos.map((r) => (
          <li
            key={r.repo}
            className="grid grid-cols-1 gap-y-2 border-t border-hair py-4 lg:grid-cols-[13.5rem_minmax(0,1fr)_auto] lg:items-baseline lg:gap-x-6"
          >
            <div className="flex flex-col items-start gap-1.5">
              <span className="rounded-sm border border-ink-3 px-1.5 py-px font-mono text-xs leading-5 text-ink">
                {AGENT_BUILT_LABEL}
              </span>
              <a
                href={agentBuiltUrl(r.repo)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-6 items-center font-mono text-sm text-ink transition-colors hover:text-cobalt"
              >
                {r.repo}
                <span aria-hidden="true" className="text-ink-3">
                  &nbsp;↗
                </span>
              </a>
            </div>
            <p className="max-w-[64ch] text-[15px] leading-relaxed text-ink-2">{r.line}</p>
            <p className="whitespace-nowrap font-mono text-[13px] text-ink-3 lg:text-right">{r.tests} JUnit tests</p>
          </li>
        ))}
      </ul>

      <p className="mt-5 max-w-[68ch] text-[13px] leading-relaxed text-ink-3">{agentBuilt.footnote}</p>
    </div>
  )
}
