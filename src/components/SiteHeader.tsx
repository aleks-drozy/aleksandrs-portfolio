'use client'

import Link from 'next/link'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { site } from '@/lib/data'

// The one site header (plan section 3, WP-11a), on every route and outside
// main, so the skip link passes it (A-02). Opaque, with no blur, so nothing
// scrolls under it at lowered contrast (A-05).
//
// From 1024 px (lg): the wordmark, the link row, then the CV button. Below
// 1024: the wordmark, a CV button 44 px tall and a 44 x 44 menu button whose
// panel holds the links. The wordmark and the controls sit 16 px apart or
// more and never wrap (M-07).
//
// The menu (M-06, A-11, A-15, A-19): the button keeps one name ("Menu") and
// says open or closed through aria-expanded and aria-controls. Its glyph is
// drawn with strokes in the current text colour, so it survives forced
// colours. The panel is capped at the visible viewport under the header and
// scrolls inside. It closes on Escape (focus goes back to the button), on
// choosing a link, when focus leaves it, and when the page, not the panel,
// scrolls more than 80 px.

type NavLink = { href: string; label: string }

const HOME_LINKS: NavLink[] = [
  { href: '#work', label: 'Work' },
  { href: '#open-source', label: 'Open source' },
  { href: '#experience', label: 'Experience' },
  { href: '#archive', label: 'Archive' },
  { href: '#contact', label: 'Contact' },
]

const PAGE_LINKS: NavLink[] = [
  { href: '/#work', label: 'All work' },
  { href: '/#contact', label: 'Contact' },
]

// How far the page may scroll with the menu open before it closes.
const CLOSE_AFTER_SCROLL = 80

const ROW_LINK = 'whitespace-nowrap font-mono text-xs uppercase tracking-[0.08em] text-ink-3 transition-colors hover:text-ink'
const PANEL_LINK = 'flex min-h-11 items-center font-mono text-sm uppercase tracking-[0.08em] text-ink-2 hover:text-cobalt'

export function SiteHeader({ home = false, children }: { home?: boolean; children?: ReactNode }) {
  const links = home ? HOME_LINKS : PAGE_LINKS
  const [open, setOpen] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const navRef = useRef<HTMLElement>(null)
  const panelId = useId()

  // Escape, a press outside the header's nav, and a page scroll of more than
  // 80 px close an open menu. Scrolling inside the panel scrolls the panel,
  // not the window, so it does not count.
  useEffect(() => {
    if (!open) return
    const startY = window.scrollY
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      buttonRef.current?.focus()
    }
    const onPointer = (event: PointerEvent) => {
      if (!navRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onScroll = () => {
      if (Math.abs(window.scrollY - startY) > CLOSE_AFTER_SCROLL) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointer)
      window.removeEventListener('scroll', onScroll)
    }
  }, [open])

  // Focus leaving the header's nav (the CV link, the button and the panel) closes the menu.
  const onBlur = (event: React.FocusEvent<HTMLElement>) => {
    const next = event.relatedTarget as Node | null
    if (open && next && !navRef.current?.contains(next)) setOpen(false)
  }

  return (
    <header className="sticky top-0 z-40 border-b border-hair bg-paper">
      <div className="mx-auto flex h-16 max-w-[1180px] items-center justify-between gap-4 px-6 sm:px-8">
        <Link href={home ? '#top' : '/'} className="whitespace-nowrap font-mono text-[13px] font-semibold tracking-[0.04em] text-ink">
          A<span className="text-cobalt">·</span>DROZDOVS
        </Link>

        <nav ref={navRef} aria-label="Primary" onBlur={onBlur} className="flex items-center gap-2 lg:gap-8">
          <ul className="hidden items-center gap-8 lg:flex">
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className={`inline-flex min-h-6 items-center ${ROW_LINK}`}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>

          <a href={site.cvUrl} download={site.cvFileName} className="btn btn-ghost !min-h-11 !px-4 text-xs">
            CV
          </a>

          <button
            ref={buttonRef}
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="flex h-11 w-11 items-center justify-center text-ink lg:hidden"
            aria-label="Menu"
            aria-expanded={open}
            aria-controls={panelId}
          >
            <svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
              {open ? (
                <>
                  <line x1="4" y1="4" x2="16" y2="16" />
                  <line x1="16" y1="4" x2="4" y2="16" />
                </>
              ) : (
                <>
                  <line x1="3" y1="5" x2="17" y2="5" />
                  <line x1="3" y1="10" x2="17" y2="10" />
                  <line x1="3" y1="15" x2="17" y2="15" />
                </>
              )}
            </svg>
          </button>

          {/* tabIndex -1: a click on the panel's own padding keeps focus inside, so it stays open. */}
          <div
            id={panelId}
            hidden={!open}
            tabIndex={-1}
            className="absolute inset-x-0 top-full max-h-[calc(100dvh-var(--site-header-height))] overflow-y-auto overscroll-contain border-b border-hair bg-paper lg:hidden"
          >
            <ul className="mx-auto flex max-w-[1180px] flex-col px-6 py-2 sm:px-8">
              {links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} onClick={() => setOpen(false)} className={PANEL_LINK}>
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </nav>
      </div>
      {children}
    </header>
  )
}
