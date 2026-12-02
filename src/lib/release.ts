// When a build is a release build, and what stops one.
//
// A release build is one that is asked for (RELEASE=1, as the CI release
// job and a local check run it) or one Vercel makes for production
// (VERCEL_ENV=production, which Vercel sets for every build of master). So
// the gates fail closed: a merge to master while a gate is open fails its
// production build, and the site that is live stays live. Preview and
// development builds go ahead and show the weaker claims.
//
// next.config.ts runs every release check and throws once with every
// problem, so one build lists everything that is still open.

export type Env = Record<string, string | undefined>

export function isReleaseBuild(env: Env): boolean {
  return env.RELEASE === '1' || env.VERCEL_ENV === 'production'
}

// What a release check reports: its name and what is still open.
export type ReleaseReport = { check: string; problems: string[] }

export function releaseError(reports: ReleaseReport[]): Error | null {
  const open = reports.filter((r) => r.problems.length > 0)
  if (open.length === 0) return null
  const sections = open.map((r) => `${r.check} (${r.problems.length}):\n${r.problems.map((p) => `  ${p}`).join('\n')}`)
  return new Error(`Release build stopped: ${open.map((r) => r.check).join(' and ')} not ready.\n\n${sections.join('\n\n')}`)
}

// Throws on a release build while any report has a problem. Other builds go ahead.
export function assertRelease(env: Env, reports: () => ReleaseReport[]): void {
  if (!isReleaseBuild(env)) return
  const error = releaseError(reports())
  if (error) throw error
}
