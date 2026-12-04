// The one site footer, on every route (A-04: one contentinfo). It names how
// the site itself is built, Claude Code included (plan rule 2: the AI-assisted
// part is never hidden).
export function SiteFooter() {
  return (
    <footer className="border-t border-hair">
      <div className="mx-auto flex w-full max-w-[1180px] flex-col items-center justify-between gap-3 px-6 py-9 text-center font-mono text-xs tracking-[0.04em] text-ink-3 sm:flex-row sm:px-8 sm:text-left">
        <span>© 2026 Aleksandrs Drozdovs</span>
        <span>Built with Claude Code, Next.js and Tailwind · Deployed on Vercel</span>
      </div>
    </footer>
  )
}
