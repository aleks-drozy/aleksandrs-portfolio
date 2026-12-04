import { factRows } from '@/lib/data'

// First screen, block 3 (plan section 3): a definition list, each term before
// its value, with a hairline between rows. Below 768 the term sits above its
// value and the value is 14 px; from 768 the terms take a fixed 7.5rem column
// and the value is 15 px. On a short screen (under 760 px tall) the rows lose
// some padding first, the tie-break's first step.
export function FactRows() {
  return (
    <dl data-first-screen="facts" className="mt-5 border-b border-hair short:mt-4 short-narrow:mt-3">
      {factRows.map((row) => (
        <div
          key={row.term}
          className="grid grid-cols-1 gap-0.5 border-t border-hair py-2.5 short:py-2 short-narrow:gap-0 short-narrow:py-1.5 md:grid-cols-[7.5rem_minmax(0,1fr)] md:gap-x-4"
        >
          <dt className="font-mono text-xs uppercase leading-5 tracking-[0.08em] text-ink-3 short-narrow:leading-4 md:pt-px">{row.term}</dt>
          <dd className="text-pretty text-sm leading-normal text-ink md:text-[15px]">
            {row.value.map((part, i) =>
              typeof part === 'string' ? (
                part
              ) : (
                <a key={i} href={part.href} className="text-cobalt underline decoration-cobalt/40 underline-offset-2 hover:decoration-cobalt">
                  {part.text}
                </a>
              ),
            )}
          </dd>
        </div>
      ))}
    </dl>
  )
}
