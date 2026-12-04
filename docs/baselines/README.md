# Baselines

Lighthouse scores and script weight that later changes are compared with
(plan section 5.3, criteria V-04 and V-05).

## How they are measured

1. Build and start the commit being measured: `npm run build`, then `npm run start`.
2. Run `node scripts/lighthouse.mjs --base http://localhost:3000 --label <commit> --summary docs/baselines/<commit>-lighthouse.json`.
3. Nothing else runs on the machine during the measurement.

The script loads each page once per preset without measuring it (so the
server's optimised images are cached, as they are on the CDN), then runs
Lighthouse 13.6 five times per page with the mobile and with the desktop
preset, each run in a fresh Chromium started by Playwright, and records
every run and the median of each figure. The raw JSON reports go to
`lighthouse-reports/` (not committed); attach them to the pull request.

**Script weight** is the sum of the transfer sizes of every script that
finished loading before the load event, read from the report's
network-requests audit (`scripts/script-weight.mjs`). Run
`node scripts/script-weight.mjs <report.json>` to see it for one report.

## c2d2176 (master before the refresh), measured 2026-12-02

File: `c2d2176-lighthouse.json`. Chromium 159.0.8154.6, Lighthouse 13.6.0,
a clean export of `c2d2176` installed with `npm ci`.

| Page | Preset | Performance | Accessibility | Best practices | SEO | LCP | CLS | Script weight |
|---|---|---|---|---|---|---|---|---|
| `/` | mobile | 100 | 98 | 100 | 100 | 905 ms | 0.0028 | 193,219 bytes (10 scripts) |
| `/` | desktop | 100 | 98 | 100 | 100 | 245 ms | 0.0004 | 193,219 bytes (10 scripts) |
| `/projects/options-pricing-engine` | mobile | 100 | 100 | 100 | 100 | 754 ms | 0.0022 | 183,870 bytes (9 scripts) |
| `/projects/options-pricing-engine` | desktop | 100 | 100 | 100 | 100 | 204 ms | 0.0004 | 183,870 bytes (9 scripts) |

All five runs gave the same four scores on every page and preset.

**Local and production differ.** The audit of the live site on 2026-11-30
measured the homepage at 97 / 98 / 100 / 100 on mobile (speed index 4.6 s)
and the case study at 100 / 100 / 100 / 91. A local build is served without
network latency, and on `localhost` the case study's canonical link points
to another origin, so Lighthouse does not flag that it names the homepage.
The canonical URLs are checked by their own tests (S-01), not by these
scores. Compare local numbers only with local numbers.

`/archive` did not exist at this commit or at `2ebaa66`, so neither
baseline has a row for it. It is a measured page from WP-07 on, which
built it (it is in the script's default pages).

## 2ebaa66 (after the WP-03 framework upgrade), measured 2026-12-02

File: `2ebaa66-lighthouse.json`. Next.js 16.4.6, React 19.3.1, Chromium
159.0.8154.6, Lighthouse 13.6.0, the same machine as the `c2d2176` row. This
is the baseline that later work is compared with (V-04 and V-05), so the
framework upgrade is never mixed into a later comparison.

| Page | Preset | Performance | Accessibility | Best practices | SEO | LCP | CLS | Script weight |
|---|---|---|---|---|---|---|---|---|
| `/` | mobile | 100 | 98 | 100 | 100 | 905 ms | 0.0028 | 199,000 bytes (9 scripts) |
| `/` | desktop | 100 | 98 | 100 | 100 | 245 ms | 0.0004 | 199,000 bytes (9 scripts) |
| `/projects/options-pricing-engine` | mobile | 100 | 100 | 100 | 100 | 754 ms | 0.0021 | 189,045 bytes (8 scripts) |
| `/projects/options-pricing-engine` | desktop | 100 | 100 | 100 | 100 | 205 ms | 0.0004 | 189,045 bytes (8 scripts) |

All five runs gave the same four scores on every page and preset. The scores
match `c2d2176`. Script weight rose by 5,781 bytes on `/` (3.0%) and by 5,175
bytes on the case study (2.8%), in one script fewer on each page: that is the
cost of the Next.js and React upgrade, and the reason this row exists.
