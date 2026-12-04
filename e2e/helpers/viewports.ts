// The viewport sets from section 5.1 of the refresh plan, in CSS px.
// playwright.config.ts turns every entry into a project named `<set>-<width>x<height>`.

export type Viewport = { width: number; height: number }

const vp = (width: number, height: number): Viewport => ({ width, height })

export const VIEWPORT_SETS = {
  // Every browser spec, the axe scan, the visual review.
  core: [vp(375, 812), vp(768, 1024), vp(1024, 700), vp(1440, 900)],
  // Sideways scroll, the menu, the header. 320 x 256 stands for 400% zoom on a
  // 1280 x 1024 screen; 667 x 375 is a phone held sideways.
  reflow: [vp(320, 256), vp(360, 640), vp(375, 812), vp(667, 375), vp(768, 1024), vp(1024, 700)],
  // The first screen rules in section 3 (e2e/fold.spec.ts, WP-10;
  // scripts/first-screen-shots.mjs takes the checkpoint screenshots).
  fold: [vp(375, 667), vp(375, 812), vp(1024, 700), vp(1366, 650), vp(1366, 768), vp(1536, 730), vp(1440, 900)],
  // M-07: the widths the header is checked at (e2e/header.spec.ts), from the
  // narrowest phone to the desktop link row on both sides of 1024.
  header: [vp(320, 640), vp(360, 640), vp(375, 812), vp(414, 896), vp(768, 1024), vp(1023, 700), vp(1024, 700), vp(1280, 800), vp(1440, 900)],
} as const

export type ViewportSet = keyof typeof VIEWPORT_SETS

export function viewportName({ width, height }: Viewport): string {
  return `${width}x${height}`
}

// Which viewport sets each browser spec (e2e/<name>.spec.ts) runs in. Every
// browser spec runs at the core viewports; the reflow check also runs at the
// reflow set. playwright.config.ts builds its projects from this, and
// e2e/helpers/known-failures.ts reads it to know where each check runs.
export const SPEC_SETS = {
  a11y: ['core'],
  smoke: ['core'],
  cv: ['core'],
  'no-webgl': ['core'],
  'route-change': ['core'],
  'no-dashes': ['core'],
  'text-size': ['core'],
  archive: ['core'],
  'agent-built': ['core'],
  'no-js': ['core'],
  'blocked-chunks': ['core'],
  'first-viewport': ['core'],
  'scroll-fade': ['core'],
  'reduced-motion': ['core'],
  'skip-link': ['core'],
  metadata: ['core'],
  // WP-11a's proof list (plan section 6): A-03, A-04 and A-20, A-10, A-11
  // outside the figures, A-19 and A-07.
  headings: ['core'],
  landmarks: ['core'],
  'link-names': ['core'],
  keyboard: ['core'],
  'forced-colors': ['core'],
  'text-spacing': ['core'],
  // M-06: the open menu at the reflow sizes, 667 x 375 and 320 x 256 among them.
  menu: ['reflow', 'core'],
  // M-07: one row at every width from 320 to 1440.
  header: ['header'],
  'tab-walk': ['core', 'reflow'],
  reflow: ['reflow', 'core'],
  'stat-values': ['reflow', 'core'],
  fold: ['fold'],
  // The round-3 designer review: no line of the identity line or the Fig. 01
  // caption starts with a middle dot, from 320 up and at the fold sizes.
  'middle-dots': ['header', 'fold'],
  // The round-3 accessibility review: real-background text contrast of the
  // static Fig. 02 figures, in reduced-motion and no-WebGL modes.
  'figure-contrast': ['core'],
} as const satisfies Record<string, readonly ViewportSet[]>

export type SpecName = keyof typeof SPEC_SETS

const SPEC_NAMES = Object.keys(SPEC_SETS) as SpecName[]

const setNames = (set: ViewportSet) => VIEWPORT_SETS[set].map(viewportName)

// The specs that the project for this set and viewport runs. A viewport that
// is in two of a spec's sets runs that spec once, in the first of them.
export function projectSpecs(set: ViewportSet, viewport: Viewport): SpecName[] {
  const name = viewportName(viewport)
  return SPEC_NAMES.filter((spec) => {
    const sets: readonly ViewportSet[] = SPEC_SETS[spec]
    const at = sets.indexOf(set)
    return at >= 0 && !sets.slice(0, at).some((earlier) => setNames(earlier).includes(name))
  })
}

// Every viewport a spec runs at, by name.
export function specViewports(spec: SpecName): string[] {
  const sets: readonly ViewportSet[] = SPEC_SETS[spec]
  return [...new Set(sets.flatMap(setNames))]
}
