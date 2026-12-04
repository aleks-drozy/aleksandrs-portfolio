import { buildSmileLines, nearestStrikePoint, FLAT_VOL_REFERENCE, SPY_SNAPSHOT } from '@/lib/spy-chain'
import { KeepHyphenated } from '@/components/KeepHyphenated'

const W = 720
const H = 405
const PX = 44
const PT = 26
const PB = 34

const IV_MIN = 0.08
const IV_MAX = 0.28

const WASH = '#e9edfb'
const COBALT = '#1e3fcc'
const COBALT_DEEP = '#16309e'

function lerpHex(a: string, b: string, t: number): string {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16))
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16))
  const c = pa.map((v, i) => Math.round(v + (pb[i] - v) * t))
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`
}

function yFor(iv: number): number {
  const t = Math.min(Math.max((iv - IV_MIN) / (IV_MAX - IV_MIN), 0), 1)
  return H - PB - t * (H - PT - PB)
}

// Where each expiry's label goes, on the plain surface. A curve that reaches
// the right edge is labelled in the right gutter, beyond every curve. A curve
// that stops short is labelled just below and right of its last point, where
// the longer curves (which run above it there) do not reach. Labels that
// would sit closer than one line of text to each other are pushed apart, top
// to bottom.
const LABEL_GAP = 6
const LABEL_LINE = 11
const LABEL_DROP = 14

type SmileLine = ReturnType<typeof buildSmileLines>[number]

function expiryLabels(lines: SmileLine[], xFor: (strike: number) => number) {
  const placed = lines
    .map((line) => {
      const last = line.points[line.points.length - 1]
      const end = xFor(last.strike)
      const gutter = end >= W - PX - 0.5
      const x = gutter ? W - PX + LABEL_GAP : end + 2
      const y = yFor(last.iv) + (gutter ? 3 : LABEL_DROP)
      return { key: line.expiry, text: `${line.dte}d`, x, y }
    })
    .sort((a, b) => a.y - b.y)
  for (let i = 1; i < placed.length; i++) {
    for (let j = 0; j < i; j++) {
      const near = Math.abs(placed[i].x - placed[j].x) < 24
      if (near && placed[i].y - placed[j].y < LABEL_LINE) placed[i].y = placed[j].y + LABEL_LINE
    }
  }
  return placed
}

// SVG small-multiples fallback for VolSmileScene: same data, same
// wash-to-cobalt ramp, zero three.js. Serves as the reduced-motion,
// no-WebGL, and low-end-device fallback, and doubles as the loading
// placeholder while the three.js chunk is fetched.
export function VolSmileChart() {
  const lines = buildSmileLines()
  const spot = SPY_SNAPSHOT.spot
  const allStrikes = lines.flatMap((l) => l.points.map((p) => p.strike))
  const minK = Math.min(...allStrikes)
  const maxK = Math.max(...allStrikes)
  const xFor = (k: number) => PX + ((k - minK) / (maxK - minK)) * (W - PX * 2)

  return (
    <figure className="m-0 border border-hair bg-surface p-5 shadow-[0_18px_40px_-28px_rgba(18,21,28,0.35)]">
      {/* The two parts wrap onto their own lines on a narrow screen instead
          of running into each other (the round-3 accessibility review). */}
      <figcaption className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 font-mono text-[10.5px] uppercase tracking-[0.08em] text-ink-3">
        <span>
          Fig. 02b market data · <span className="text-ink"><KeepHyphenated text="SPY implied-volatility smile" /></span>
        </span>
        <span>Static · reduced motion</span>
      </figcaption>

      <div className="relative aspect-[16/9] w-full">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-full w-full"
          role="img"
          aria-label={`SPY implied volatility smile across ${lines.length} expiries, spot ${spot}, showing implied vol curving upward at strikes away from the money on every real quoted expiry, versus the flat ${(FLAT_VOL_REFERENCE * 100).toFixed(0)}% assumption used by the Black-Scholes surface above`}
        >
          {[0.15, 0.2].map((v) => (
            <g key={v}>
              <line x1={PX} y1={yFor(v)} x2={W - PX} y2={yFor(v)} stroke="var(--color-ink-3)" strokeOpacity={0.18} strokeWidth={0.75} />
              <text x={PX - 6} y={yFor(v) + 3} textAnchor="end" className="font-mono" fontSize={9} fill="var(--color-ink-3)">
                {(v * 100).toFixed(0)}%
              </text>
            </g>
          ))}

          <line
            x1={PX}
            y1={yFor(FLAT_VOL_REFERENCE)}
            x2={W - PX}
            y2={yFor(FLAT_VOL_REFERENCE)}
            stroke="var(--color-ink-3)"
            strokeWidth={1.25}
            strokeDasharray="4 4"
          />
          {/* ink-2, not ink-3: at 375 on Linux a smile curve runs behind this
              label, and ink-3 measured 4.44:1 there in CI. */}
          <text x={W - PX} y={yFor(FLAT_VOL_REFERENCE) - 5} textAnchor="end" className="font-mono" fontSize={9} fill="var(--color-ink-2)">
            flat vol 15%
          </text>

          <line x1={xFor(spot)} y1={PT} x2={xFor(spot)} y2={H - PB} stroke={COBALT_DEEP} strokeWidth={1.5} strokeDasharray="5 4" />

          {lines.map((line, li) => {
            const opacity = 0.55 + (0.45 * li) / Math.max(lines.length - 1, 1)
            const path = line.points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${xFor(p.strike)} ${yFor(p.iv)}`).join(' ')
            return (
              <g key={line.expiry} opacity={opacity}>
                <path d={path} fill="none" stroke={COBALT} strokeWidth={1.5} />
                {line.points.map((p) => (
                  <circle key={p.strike} cx={xFor(p.strike)} cy={yFor(p.iv)} r={2.1} fill={lerpHex(WASH, COBALT, Math.min(Math.max((p.iv - IV_MIN) / (IV_MAX - IV_MIN), 0), 1))} />
                ))}
              </g>
            )
          })}

          {/* The expiry labels sit outside the faded line groups, at full
              opacity in ink-3, at the end of each curve on the plain surface,
              so each keeps at least 4.5:1 (inside the groups, and over the
              curves, they fell to 2.32 to 3.58:1). */}
          {expiryLabels(lines, xFor).map((label) => (
            <text key={label.key} x={label.x} y={label.y} className="font-mono" fontSize={8.5} fill="var(--color-ink-3)">
              {label.text}
            </text>
          ))}
        </svg>
      </div>

      {/* A labelled region that takes focus, so a keyboard can scroll the
          table sideways on a narrow screen (A-06, A-11; moved into the short
          release from WP-11b). It shows the global focus ring. */}
      <div tabIndex={0} role="region" aria-label="SPY at-the-money values by expiry" className="mt-3.5 overflow-x-auto border-t border-hair pt-3.5">
        <table className="w-full min-w-[480px] border-collapse font-mono text-[10.5px] text-ink-3">
          <thead>
            <tr className="text-left uppercase tracking-[0.08em]">
              <th className="pb-1.5 pr-4">Expiry</th>
              <th className="pb-1.5 pr-4">Strike (ATM)</th>
              <th className="pb-1.5 pr-4">Mid</th>
              <th className="pb-1.5">Implied vol</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((line) => {
              const atm = nearestStrikePoint(line, spot)
              return (
                <tr key={line.expiry} className="border-t border-hair">
                  <td className="py-1.5 pr-4 text-ink">
                    {line.expiry} · {line.dte}d
                  </td>
                  <td className="py-1.5 pr-4">${atm.strike.toFixed(0)}</td>
                  <td className="py-1.5 pr-4">${atm.mid.toFixed(2)}</td>
                  <td className="py-1.5 text-cobalt">{(atm.iv * 100).toFixed(1)}%</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <div className="mt-3.5 flex flex-wrap gap-6 border-t border-hair pt-3.5 font-mono text-[11px] text-ink-3">
        <div>
          SPY chain · captured {SPY_SNAPSHOT.fetchedUtc.slice(0, 10)} · spot ${spot.toFixed(2)} · mids inverted via bisection on
          load
        </div>
      </div>
    </figure>
  )
}
