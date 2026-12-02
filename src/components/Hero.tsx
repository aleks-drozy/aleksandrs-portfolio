import Image from 'next/image'
import { EquityCurve } from '@/components/EquityCurve'
import { FactRows } from '@/components/FactRows'
import { KeepHyphenated } from '@/components/KeepHyphenated'
import { heroMetrics, site } from '@/lib/data'

// The first screen (plan section 3, WP-10). Left column, six blocks in this
// order: identity and status, the headline, the fact rows, the actions, then
// the lede and the three numbers as one proof strip under a hairline. Right
// column from 1024: Fig. 01, hero variant. Every block is plain server-rendered
// text: nothing here fades in, and only Fig. 01's line draws (WP-09).
//
// Each block carries data-first-screen, which e2e/fold.spec.ts reads to check
// the fold rules at the seven fold viewports. On a screen under 760 px tall
// the spacing gives way first (the tie-break's first step, the `short:`
// variant in globals.css); no content is cut.

const TEXT_LINK = 'inline-flex min-h-6 items-center text-ink-2 underline decoration-hair underline-offset-4 transition-colors hover:text-cobalt hover:decoration-cobalt'

export function Hero({ container }: { container: string }) {
  return (
    <header id="top" className="border-b border-hair">
      <div
        className={`${container} grid grid-cols-1 items-start gap-10 pb-12 pt-6 sm:pt-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-12 lg:pb-16 lg:pt-12 short:pt-4 short:lg:pt-6 short-narrow:pt-3`}
      >
        <div>
          {/* 1. Identity and status. "Dublin" appears once, in the status line. */}
          <div
            data-first-screen="identity"
            className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 sm:gap-x-4 md:gap-y-0.5"
          >
            <Image
              src="/headshot.png"
              alt=""
              width={88}
              height={88}
              preload
              className="h-11 w-11 rounded-full border border-hair object-cover ring-1 ring-cobalt/10 sm:h-14 sm:w-14 md:row-span-2 md:h-16 md:w-16"
            />
            <p className="font-serif text-xl leading-tight text-ink md:self-end md:text-[22px]">{site.name}</p>
            <p className="col-span-2 text-pretty text-sm leading-snug text-ink-2 md:col-span-1 md:col-start-2 md:self-start">{site.status}</p>
          </div>

          {/* 2. Headline: plain text, no entrance animation, no per-word spans. */}
          <h1
            data-first-screen="headline"
            className="mt-5 font-serif text-[34px] font-medium leading-[1.05] tracking-[-0.02em] sm:text-[44px] lg:text-[40px] xl:text-[48px] short:mt-4 short-narrow:mt-3"
          >
            <span className="block">{site.headline}</span>{' '}
            <span className="block italic text-cobalt">{site.headlineAccent}</span>
          </h1>

          {/* 3. Fact rows: Degree, Internship, How I build. */}
          <FactRows />

          {/* 4. Actions: two buttons, then Email, GitHub and LinkedIn (the next line below 768). */}
          <div
            data-first-screen="actions"
            className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3 short:mt-4 short-narrow:mt-3 short-narrow:gap-y-2"
          >
            <div className="flex gap-3">
              <a href="#work" className="btn btn-primary">
                See the work
              </a>
              <a href={site.cvUrl} download={site.cvFileName} className="btn btn-ghost">
                Download CV
              </a>
            </div>
            <ul className="flex basis-full gap-5 text-sm md:basis-auto">
              <li>
                <a href={`mailto:${site.email}`} className={TEXT_LINK}>
                  Email
                </a>
              </li>
              <li>
                <a href={site.github} target="_blank" rel="noopener noreferrer" className={TEXT_LINK}>
                  GitHub
                </a>
              </li>
              <li>
                <a href={site.linkedin} target="_blank" rel="noopener noreferrer" className={TEXT_LINK}>
                  LinkedIn
                </a>
              </li>
            </ul>
          </div>

          {/* 5 and 6. The proof strip: the lede, then the three numbers, each a link. */}
          <div className="mt-6 border-t border-hair pt-5 short:mt-5 short:pt-4">
            {/* At most 48 characters per line: about 21.5em of Geist at 16 px. */}
            <p data-first-screen="lede" className="max-w-[21.5em] text-pretty text-base leading-relaxed text-ink-2">
              <KeepHyphenated text={site.lede} />
            </p>
            {/* The values sit left-aligned, with tabular figures, in a column
                as wide as the widest value; from 640 the labels start 16 px
                after it, so all three share one left edge (round-3 designer
                review). Below 640 each value sits above its label. */}
            <ul data-first-screen="numbers" className="mt-4 grid grid-cols-[max-content_minmax(0,1fr)] gap-x-4 gap-y-3 sm:gap-y-2">
              {heroMetrics.map((m) => (
                <li key={m.href} className="col-span-2 grid grid-cols-subgrid">
                  <a
                    href={m.href}
                    className="group col-span-2 grid grid-cols-1 gap-y-1 sm:grid-cols-subgrid sm:items-baseline sm:gap-x-4"
                  >
                    <span
                      data-stat-value
                      className="justify-self-start whitespace-nowrap font-serif text-[30px] tabular-nums leading-none tracking-[-0.01em] text-cobalt"
                    >
                      {m.value}
                    </span>
                    {/* Lowercase mono label: 0.02em tracking (plan amendment 6). */}
                    <span className="font-mono text-xs leading-snug tracking-[0.02em] text-ink-3 transition-colors group-hover:text-cobalt">
                      {m.label}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Fig. 01 is never wrapped and never starts transparent; only its line draws (WP-09).
            Decision (round-2 designer review, left open by the spec): Fig. 01
            stays top-aligned with block 1 at every width. Centring it from
            1280 would push its caption below the name and headline it is read
            beside; the empty space under it at 1366 to 1536 is accepted. */}
        <EquityCurve variant="hero" />
      </div>
    </header>
  )
}
