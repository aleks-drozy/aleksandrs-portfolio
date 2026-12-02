// H-08: the state of each project that is no longer running, in words, as
// cv.md and article-digest.md give it. The homepage row and the case study
// both read these, so the two cannot disagree. A-16: a state is always given
// in words, never by colour alone.

export const STATUS = {
  // Dublin Bikes Forecast and Ghost Bus Tracker ran on one Oracle Cloud
  // account, which was terminated in July 2026.
  offline: 'Offline since July 2026 (hosting account terminated)',
  maken: 'Dormant since May 2026, private repo',
  dailyAtlas: 'Paused, feature-complete, private repo',
} as const

// The short form the homepage archive list shows (plan section 4.5): the
// status without its reason in brackets. /archive and the case study keep
// the reason.
export function shortStatus(status: string): string {
  return status.replace(/\s*\([^)]*\)$/, '')
}
