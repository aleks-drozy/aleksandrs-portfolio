// The WP-10 screenshot checkpoint (plan section 3): static screenshots of the
// homepage's first screen at every fold viewport, in the light scheme with
// reduced motion, so Fig. 01 is fully drawn and nothing is mid-animation. Each
// image is the viewport at scroll position 0, so the fold is its bottom edge.
//
// Start a production server first (npm run build, then npx next start), then:
//   node scripts/first-screen-shots.mjs <base URL> <output folder>
// for example: node scripts/first-screen-shots.mjs http://localhost:3200 ../shots
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from '@playwright/test'

// The fold set from plan section 5.1 (e2e/helpers/viewports.ts), width x height in CSS px.
const FOLD_VIEWPORTS = [
  [375, 667],
  [375, 812],
  [1024, 700],
  [1366, 650],
  [1366, 768],
  [1536, 730],
  [1440, 900],
]

async function main([baseURL, outDir]) {
  if (!baseURL || !outDir) {
    console.error('usage: node scripts/first-screen-shots.mjs <base URL> <output folder>')
    process.exit(2)
  }
  fs.mkdirSync(outDir, { recursive: true })
  const browser = await chromium.launch()
  try {
    for (const [width, height] of FOLD_VIEWPORTS) {
      const context = await browser.newContext({
        viewport: { width, height },
        deviceScaleFactor: 1,
        colorScheme: 'light',
        reducedMotion: 'reduce',
      })
      const page = await context.newPage()
      const response = await page.goto(new URL('/', baseURL).href, { waitUntil: 'networkidle' })
      if (response?.status() !== 200) throw new Error(`/ answered ${response?.status()} at ${width}x${height}`)
      await page.evaluate(() => document.fonts.ready)
      const file = path.join(outDir, `first-screen-${width}x${height}.png`)
      await page.screenshot({ path: file })
      console.log(`${width}x${height}: ${file}`)
      await context.close()
    }
  } finally {
    await browser.close()
  }
}

await main(process.argv.slice(2))
