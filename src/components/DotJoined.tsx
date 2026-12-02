import { Fragment } from 'react'
import { KeepHyphenated } from '@/components/KeepHyphenated'

// Phrases joined by middle dots ("a · b · c"), for the identity line and the
// Fig. 01 caption. A line may break after a dot, never before one: the last
// word of each phrase and the dot after it stay together, so no line starts
// with a dot at any width (the round-3 designer review checked 320 to 414
// px). A hyphenated word never splits. The text reads and copies the same as
// the plain string.
export function DotJoined({
  parts,
  partClassName,
  dotClassName,
}: {
  parts: readonly string[]
  partClassName?: (index: number) => string | undefined
  dotClassName?: string
}) {
  return parts.map((part, i) => {
    const words = part.split(' ')
    const last = words.pop()
    const more = i < parts.length - 1
    return (
      <Fragment key={i}>
        <span className={partClassName?.(i)}>
          {words.length > 0 && <KeepHyphenated text={`${words.join(' ')} `} />}
          <span className="whitespace-nowrap">
            {last}
            {more && <span className={dotClassName}> ·</span>}
          </span>
        </span>
        {more && ' '}
      </Fragment>
    )
  })
}
