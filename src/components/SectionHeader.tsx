// The heading block every homepage section opens with: an eyebrow label, the
// section heading (h2) and, from 640 px, its index label. Index labels carry
// no numeral (plan section 2): only exhibits and figures are numbered. An
// index label that only repeats the eyebrow ("Archive" and "ARCHIVE",
// "AI-agent-built" and "AGENT-BUILT") is left out, so the block stays quiet.

const letters = (text: string) => text.toLowerCase().replace(/[^a-z]/g, '')

export function repeatsEyebrow(eyebrow: string, index: string): boolean {
  return letters(eyebrow).includes(letters(index))
}

export function SectionHeader({ eyebrow, title, index }: { eyebrow: string; title: string; index: string }) {
  return (
    <div className="mb-11 flex items-end justify-between gap-6">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h2 className="mt-3.5 max-w-[20ch] text-balance font-serif text-[clamp(1.6rem,3.4vw,2.35rem)] font-medium leading-[1.1] tracking-[-0.015em]">
          {title}
        </h2>
      </div>
      {!repeatsEyebrow(eyebrow, index) && <span className="hidden shrink-0 font-mono text-xs tracking-[0.08em] text-ink-3 sm:block">{index}</span>}
    </div>
  )
}
