// Keeps each hyphenated word ("in-sample", "60-minute") on one line. Browsers
// may break a line after a hyphen, which splits a term across two lines; the
// text itself is unchanged, so it copies and reads the same.
export function KeepHyphenated({ text }: { text: string }) {
  return text.split(/(\S+-\S+)/).map((part, i) =>
    i % 2 === 1 ? (
      <span key={i} className="whitespace-nowrap">
        {part}
      </span>
    ) : (
      part
    ),
  )
}
