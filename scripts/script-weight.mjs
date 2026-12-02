// Script weight of a page (plan V-04): the sum of script transfer sizes up to
// the load event, read from the network-requests audit of a Lighthouse report.
//
// As a module: import { scriptWeight } from './script-weight.mjs'
// From the command line: node scripts/script-weight.mjs <report.json> [more reports]
// prints each report's weight and the median.
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

export function scriptWeight(lhr) {
  const requests = lhr.audits?.['network-requests']?.details
  const metrics = lhr.audits?.metrics?.details?.items?.[0]
  if (!requests?.items || !metrics) throw new Error('the report has no network-requests or metrics audit')
  const networkStartTs = requests.debugData?.networkStartTimeTs
  if (typeof networkStartTs !== 'number' || typeof metrics.observedLoadTs !== 'number') {
    throw new Error('the report has no network start or load timestamp')
  }
  // Both timestamps are in microseconds; request times are milliseconds after networkStartTimeTs.
  const loadMs = (metrics.observedLoadTs - networkStartTs) / 1000
  const scripts = requests.items.filter(
    (r) => r.resourceType === 'Script' && r.finished !== false && r.networkEndTime <= loadMs,
  )
  return {
    bytes: scripts.reduce((sum, r) => sum + (r.transferSize ?? 0), 0),
    requests: scripts.length,
    loadMs: Math.round(loadMs),
    scripts: scripts.map((r) => ({ path: new URL(r.url).pathname, transferSize: r.transferSize ?? 0 })),
  }
}

export function median(values) {
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

function main(files) {
  if (files.length === 0) {
    console.error('usage: node scripts/script-weight.mjs <lighthouse-report.json> [more reports]')
    process.exit(2)
  }
  const weights = files.map((file) => {
    const weight = scriptWeight(JSON.parse(fs.readFileSync(file, 'utf8')))
    console.log(`${path.basename(file)}: ${weight.bytes} bytes in ${weight.requests} scripts before load (${weight.loadMs} ms)`)
    return weight.bytes
  })
  if (weights.length > 1) console.log(`median: ${median(weights)} bytes`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main(process.argv.slice(2))
}
