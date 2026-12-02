import { Fragment } from 'react'
import { KeepHyphenated } from '@/components/KeepHyphenated'
import { heroFigure } from '@/lib/data'
import { FYP_EQUITY_POINTS, FYP_RESULTS } from '@/lib/fyp-data'

// real 16:9 coordinate space: uniform scaling, no stretching
const W = 720
const H = 405
const PX = 8 // horizontal padding
const PT = 26 // top padding
const PB = 30 // bottom padding

// The class on the clip rect that draws the line (globals.css). The markup
// itself is the finished figure: the clip is full width, so with reduced
// motion, without CSS animation support or before any script runs, the whole
// curve shows at first paint. Only with motion allowed does the CSS animation
// widen the clip from nothing, once. No element is ever transparent.
export const FIG_DRAW_CLASS = 'fig-draw'

// "full" is the case study figure: caption, curve and the three in-sample
// results. "hero" is the first screen's (plan section 3): a two-line caption,
// the same curve, then three stacked rows of label and value, the in-sample
// figure in ink so the verdict carries equal weight.
export function EquityCurve({ variant = 'full' }: { variant?: 'full' | 'hero' }) {
  const hero = variant === 'hero'
  const pnls = FYP_EQUITY_POINTS.map((p) => p.pnl)
  const minPnl = Math.min(0, ...pnls)
  const maxPnl = Math.max(...pnls)
  const range = maxPnl - minPnl || 1
  const n = FYP_EQUITY_POINTS.length

  const xAt = (i: number) => PX + (i / (n - 1)) * (W - PX * 2)
  const yAt = (v: number) => PT + (1 - (v - minPnl) / range) * (H - PT - PB)

  const pts = FYP_EQUITY_POINTS.map((p, i) => [xAt(i), yAt(p.pnl)] as const)
  const line = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')
  const area = `${line} L${xAt(n - 1).toFixed(1)} ${H - PB} L${xAt(0).toFixed(1)} ${H - PB} Z`
  const zeroY = yAt(0)
  const [endX, endY] = pts[pts.length - 1]

  const vLines = Array.from({ length: 7 }, (_, k) => PX + (k / 6) * (W - PX * 2))
  const hLines = Array.from({ length: 4 }, (_, k) => PT + (k / 3) * (H - PT - PB))

  return (
    <figure
      data-figure={variant}
      className={`m-0 border border-hair bg-surface shadow-[0_18px_40px_-28px_rgba(18,21,28,0.35)] ${hero ? 'p-4 sm:p-5' : 'p-5'}`}
    >
      {hero ? (
        // Sentence case, as the spec gives it (plan section 3). Each separator
        // is bound to the word after it, so a line break never leaves a dot
        // hanging at the end of a line; a phrase may still wrap between its
        // own words, never inside a hyphenated one.
        <figcaption className="mb-3 font-mono text-xs leading-5 tracking-[0.02em] text-ink-3">
          Fig. 01
          {heroFigure.caption.split(' · ').map((part) => {
            const [first, ...rest] = part.split(' ')
            return (
              <Fragment key={part}>
                {' '}
                <span className="whitespace-nowrap">
                  · <span className="text-ink">{first}</span>
                </span>
                {rest.length > 0 && (
                  <span className="text-ink">
                    {' '}
                    <KeepHyphenated text={rest.join(' ')} />
                  </span>
                )}
              </Fragment>
            )
          })}
        </figcaption>
      ) : (
        <figcaption className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 font-mono text-xs uppercase tracking-[0.08em] text-ink-3">
          <span>
            Fig. 01 · <span className="text-ink">NASDAQ-100 FYP strategy</span>
          </span>
          <span className="text-right">In-sample · edge disproven OOS</span>
        </figcaption>
      )}

      <div className="relative aspect-[16/9] w-full">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-full w-full"
          role="img"
          aria-label="Cumulative profit and loss across 72 trades, January 2025 to February 2026, ending at plus 28,400 dollars"
        >
          <defs>
            <linearGradient id="eqFill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="var(--color-cobalt)" stopOpacity="0.16" />
              <stop offset="100%" stopColor="var(--color-cobalt)" stopOpacity="0" />
            </linearGradient>
            <clipPath id="eqReveal">
              <rect className={FIG_DRAW_CLASS} x="0" y="0" width={W} height={H} />
            </clipPath>
          </defs>

          {/* static grid */}
          <g stroke="var(--color-hair-2)" strokeWidth="1">
            {vLines.map((x, i) => (
              <line key={`v${i}`} x1={x} y1={PT} x2={x} y2={H - PB} />
            ))}
            {hLines.map((y, i) => (
              <line key={`h${i}`} x1={PX} y1={y} x2={W - PX} y2={y} />
            ))}
          </g>

          {/* zero baseline */}
          <line x1={PX} y1={zeroY} x2={W - PX} y2={zeroY} stroke="var(--color-ink-3)" strokeWidth="1" strokeDasharray="4 5" />

          {/* area, line and end marker (solid; the clip does the drawing, so
              the marker appears when the line reaches it) */}
          <g clipPath="url(#eqReveal)">
            <path d={area} fill="url(#eqFill)" />
            <path d={line} fill="none" stroke="var(--color-cobalt)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx={endX} cy={endY} r="4.5" fill="var(--color-cobalt)" />
          </g>
        </svg>

        <span className="pointer-events-none absolute bottom-1.5 left-0 font-mono text-xs text-ink-3">Jan 2025</span>
        <span className="pointer-events-none absolute bottom-1.5 right-0 font-mono text-xs text-ink-3">Feb 2026</span>
      </div>

      {hero ? (
        <dl className="mt-3.5 flex flex-col gap-1 border-t border-hair pt-3 text-sm leading-snug">
          {heroFigure.rows.map((row) => (
            <div key={row.label}>
              <dt className="inline text-ink-2">
                <KeepHyphenated text={`${row.label}:`} />
              </dt>{' '}
              <dd className="inline font-medium text-ink">
                {/* A line may break between the parts of a value, never inside one ("3 markets"). */}
                {row.value.split(', ').map((part, i) => (
                  <Fragment key={i}>
                    {i > 0 && ', '}
                    <span className="whitespace-nowrap">{part}</span>
                  </Fragment>
                ))}
                {row.link && ' '}
                {row.link && (
                  <a
                    href={row.link.href}
                    className="ml-2 inline-flex min-h-6 items-center text-cobalt underline decoration-cobalt/40 underline-offset-2 hover:decoration-cobalt"
                  >
                    {row.link.text}
                    <span aria-hidden="true">&nbsp;→</span>
                  </a>
                )}
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <div className="mt-3.5 flex gap-6 border-t border-hair pt-3.5">
          <div className="font-mono text-xs text-ink-3">
            <span className="mb-0.5 block text-base tracking-[-0.01em] text-pos">{FYP_RESULTS.inSample.netPnl}</span>
            Net P&amp;L
          </div>
          <div className="font-mono text-xs text-ink-3">
            <span className="mb-0.5 block text-base tracking-[-0.01em] text-ink">{FYP_RESULTS.inSample.winRate}</span>
            Win rate
          </div>
          <div className="font-mono text-xs text-ink-3">
            <span className="mb-0.5 block text-base tracking-[-0.01em] text-ink">{FYP_RESULTS.inSample.profitFactor}</span>
            Profit factor
          </div>
        </div>
      )}
    </figure>
  )
}
