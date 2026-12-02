import { STATUS } from './statuses'

// Open source: the six merged upstream pull requests in cv.md, newest first.
// Each summary says only what its pull request page shows (H-11), and each
// row links that page. Counts on the site come from the length of this list.
export type OssContribution = {
  repo: string
  org: string
  prNumber: string
  prUrl: string
  merged: string
  summary: string
}

export const ossContributions: OssContribution[] = [
  {
    repo: 'soccerdata',
    org: 'probberechts',
    prNumber: '#965',
    prUrl: 'https://github.com/probberechts/soccerdata/pull/965',
    merged: 'Oct 2026',
    summary:
      'The library parsed English month abbreviations such as "Aug" with the system locale, so it failed under a non-English one. Replaced that with a fixed English lookup at both call sites, with regression tests that run under a Spanish locale.',
  },
  {
    repo: 'hflow',
    org: 'Hebbian Robotics',
    prNumber: '#288',
    prUrl: 'https://github.com/Hebbian-Robotics/hflow/pull/288',
    merged: 'Aug 2026',
    summary:
      'Transform content refusals were filed under the catch-all infrastructure bucket, so an operator retrying by failure kind would retry a batch that could never succeed. Added a dedicated exception and a source-unsupported failure kind, and updated the docs to match.',
  },
  {
    repo: 'narwhals',
    org: 'narwhals-dev',
    prNumber: '#3856',
    prUrl: 'https://github.com/narwhals-dev/narwhals/pull/3856',
    merged: 'Aug 2026',
    summary:
      'On the pandas-like backend, from_dicts used the schema only as a dtype hint and ignored its column selection and order. Fixed by reindexing to the schema’s columns before the dtype cast, with tests for reordered, extra and missing keys.',
  },
  {
    repo: 'exchange_calendars',
    org: 'gerrymanoim',
    prNumber: '#593',
    prUrl: 'https://github.com/gerrymanoim/exchange_calendars/pull/593',
    merged: 'Aug 2026',
    summary:
      'Added a trading calendar for the Dubai Financial Market (XDFM), with holidays taken from DFM and Nasdaq Dubai circulars and cited inline. It starts at the 2022 date the UAE moved to a Monday to Friday week, which avoids modelling the old week with code that has an open upstream bug.',
  },
  {
    repo: 'holidays',
    org: 'vacanza',
    prNumber: '#3748',
    prUrl: 'https://github.com/vacanza/holidays/pull/3748',
    merged: 'Aug 2026',
    summary:
      'Added Russian as a supported language for Latvia’s holidays: the holiday names translated into Russian, and a localisation test.',
  },
  {
    repo: 'yfinance',
    org: 'ranaroussi',
    prNumber: '#2936',
    prUrl: 'https://github.com/ranaroussi/yfinance/pull/2936',
    merged: 'Aug 2026',
    summary:
      'An earlier, changelogged release changed which timezone the index returned by download() carries, but the docstring never stated the contract either way. Documented it: docstring only, no behaviour change.',
  },
]

const COUNT_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']

// A count in words, so a sentence never repeats a number that has gone stale.
export function countWord(n: number, { capital = false } = {}): string {
  const word = COUNT_WORDS[n] ?? String(n)
  return capital ? word[0].toUpperCase() + word.slice(1) : word
}

const mergedCount = countWord(ossContributions.length, { capital: true })

// The wording the public CV uses: these pull requests were built with Claude
// Code. Whether that holds for all six is a merge gate (WP-19 defence sheet).
export const ossIntro = `${mergedCount} of my pull requests are merged into other teams’ projects. Their maintainers reviewed them and their test suites had to pass. Like my other work outside Java, they were built with Claude Code.`

export type Metric = { value: string; label: string; href: string }
export type Stat = { value: string; label: string }

export const site = {
  name: 'Aleksandrs Drozdovs',
  initials: 'AD',
  role: 'Software Engineer',
  headline: 'Software engineer',
  headlineAccent: 'with quant instincts.',
  status: 'Available now · Graduate roles',
  location: 'Dublin, Ireland',
  lede:
    `Computer Science & Software Engineering graduate (Maynooth, 2026). Built with Claude Code and checked by tests: an AI assistant, a durable job queue in Go, and five pre-registered research programs that publish their verdict even when the answer is no. ${mergedCount} of my pull requests are merged upstream into other teams’ codebases.`,
  email: 'aleksandrs.drozdovs2005@gmail.com',
  cvUrl: '/cv.pdf',
  // The name the CV saves under. next.config.ts sends the same name for /cv.pdf.
  cvFileName: 'Aleksandrs-Drozdovs-CV.pdf',
  github: 'https://github.com/aleks-drozy',
  linkedin: 'https://www.linkedin.com/in/aleksandrsdrozdovs/',
}

// Every hero number links to the section that proves it. Nothing here comes
// from a private repo: the old "790+ tests" figure did, and was unverifiable.
// H-10: the pull request count is the length of its list, and the one figure
// with no public record says it is self-reported.
export const heroMetrics: Metric[] = [
  { value: String(ossContributions.length), label: 'Merged upstream PRs', href: '#open-source' },
  { value: '~$15K', label: 'Live trading profit (self-reported)', href: '#experience' },
  { value: '5', label: 'Pre-registered verdicts', href: '#work' },
]

export type Exhibit = {
  fig: string
  kicker: string
  title: string
  blurb: string
  tags: string[]
  stats?: Stat[]
  slug: string
}

export const exhibits: Exhibit[] = [
  {
    fig: 'Fig. 02',
    kicker: 'Quant research',
    title: 'Options Pricing Engine',
    blurb:
      'Three independent option pricers (Black-Scholes closed form, a CRR binomial tree with American exercise, and a seeded Monte Carlo simulation) cross-validated through seven machine-checked numerical gates, all passing to sub-basis-point precision. Pointed at a real SPY option chain, the engine inverts market prices back to volatility and recovers the smile that flat-vol Black-Scholes says is impossible. The GitHub Pages explorer re-verifies all seven gates on every load.',
    tags: ['Python', 'Black-Scholes', 'Monte Carlo', 'CRR Binomial'],
    stats: [
      { value: '7/7', label: 'Validation gates pass' },
      { value: '2.84e-14', label: 'Parity precision' },
      { value: '13.6-15.9%', label: 'ATM IV smile range' },
    ],
    slug: 'options-pricing-engine',
  },
  {
    fig: 'Exhibit 03',
    kicker: 'ML forecasting · self-scoring · offline',
    title: 'Dublin Bikes Forecast',
    blurb: `Twice-daily bike and dock availability forecasts for all ~115 Dublin Bikes stations, each committed to a git ledger before its target time existed, so the track record could not be edited or restarted. Scored in public against pre-registered climatology and persistence baselines under a 28-day verdict gate: pass, or the site would say NOT PROVEN. Validation before launch cleared all eight confidence intervals. ${STATUS.offline}; the ledger shows the gap rather than hiding it.`,
    tags: ['Python', 'scikit-learn', 'GitHub Actions', 'Oracle Cloud', 'GBFS'],
    stats: [
      { value: '671K', label: 'Training rows' },
      { value: '8/8', label: 'Offline CIs positive' },
      { value: 'Offline', label: 'Since July 2026' },
    ],
    slug: 'dublin-bikes-forecast',
  },
  {
    fig: 'Exhibit 04',
    kicker: 'Quant research · applied ML',
    title: 'Alpha Signal Lab',
    blurb:
      'Does a gradient-boosted model beat plain momentum on 5-day cross-sectional equity returns? Twelve point-in-time features, purged walk-forward cross-validation, and eight automated leakage-audit tests run against the real pipeline, not mocks. A deliberately leaky twin shows what overclaiming looks like: honest rank IC 0.0100 versus 0.1506 from one mistake, shuffling instead of purging. The honest model does not beat momentum, and a SHAP diagnostic explains why.',
    tags: ['Python', 'LightGBM', 'SHAP', 'pandas', 'scikit-learn'],
    stats: [
      { value: '0.0100 / 0.1506', label: 'Honest vs leaky rank IC' },
      { value: '8/8', label: 'Leakage audits pass' },
      { value: '117', label: 'Tests (CI)' },
    ],
    slug: 'alpha-signal-lab',
  },
  {
    fig: 'Exhibit 05',
    kicker: 'Quant research · capstone',
    title: 'Quant Strategy Research Program',
    blurb:
      'Six pre-registered phases to settle whether the final-year strategy’s +$28.4K backtest edge (Fig. 01) was real: a no-lookahead bar-by-bar engine, leak-free walk-forward optimisation, Monte Carlo bootstraps, and cluster-bootstrap confidence intervals, with the verdict table hash-frozen before each run. The edge did not survive 10 years and three futures markets. The same gates caught a 60-minute timestamp bug in the source dataset along the way.',
    tags: ['Python', 'pandas', 'pytest', 'Statistics', 'GitHub Actions'],
    stats: [
      { value: '176', label: 'Tests (CI)' },
      { value: '1,402', label: 'OOS trades' },
      { value: '10 yrs', label: '× 3 markets' },
    ],
    slug: 'fyp-strategy-engine',
  },
  {
    fig: 'Exhibit 06',
    kicker: 'AI research, pre-registered',
    title: 'Prompt Placebo',
    blurb:
      'A pre-registered, paired-delta audit of six popular prompting techniques (role prompts, chain-of-thought, emotional stakes, tips, politeness, few-shot) across 1,438 questions and 23,008 API requests, with method, thresholds, and correction rule hash-frozen before the run. 0 of 39 comparisons earned a still_works verdict. The only two effects to survive Holm-Bonferroni correction are harms: politeness and few-shot both cut procedural-task accuracy on claude-sonnet-5 with reasoning disabled.',
    tags: ['Python', 'Anthropic API', 'Bootstrap CIs', 'Holm-Bonferroni'],
    stats: [
      { value: '0/39', label: 'Comparisons that "still work"' },
      { value: '-3.79pp', label: 'Few-shot accuracy drop, p=0.0004' },
      { value: '23,008', label: 'API requests, $20.01 spend' },
    ],
    slug: 'prompt-placebo',
  },
  {
    fig: 'Exhibit 07',
    kicker: 'Systems programming',
    title: 'jobq: Durable Job Queue (Go)',
    blurb:
      'A durable job queue in Go, standard library only: at-least-once delivery, actor-per-topic concurrency, leases with lazy expiry, and a CRC-checked, group-committed write-ahead log that cuts per-operation cost from 550µs to 65µs under sixteen producers. A crash harness kills the process cold, mid-write, across five rounds: zero acknowledged jobs lost, zero resurrected. Conservation and unique-settlement invariants hold under the race detector across thousands of randomized interleavings.',
    tags: ['Go', 'Write-Ahead Log', 'Property-Based Testing'],
    stats: [
      { value: '65µs', label: 'Per-op under 16 producers' },
      { value: '5/5', label: 'Crash rounds survived' },
      { value: '0', label: 'Jobs lost or resurrected' },
    ],
    slug: 'jobq',
  },
  {
    fig: 'Exhibit 08',
    kicker: 'Data engineering, dbt',
    title: 'Irish Property Price Index',
    blurb:
      'A mix-adjusted stratified price index over all 797,774 sales in the Irish Property Price Register, built in dbt and DuckDB and validated against the CSO’s official index rather than assumed correct. Finding: the raw median overstates national price growth by 2.22 index points but understates Dublin’s by 3.91, and in 31 of 187 months the two series disagree on direction entirely. Simpson’s paradox, live in real housing data.',
    tags: ['Python', 'dbt', 'DuckDB', 'SQL'],
    stats: [
      { value: '797,774', label: 'Real PPR sales' },
      { value: '+2.22 / -3.91', label: 'National vs Dublin index gap' },
      { value: '31/187', label: 'Months disagreeing on direction' },
    ],
    slug: 'irish-property-price-index',
  },
  {
    fig: 'Exhibit 09',
    kicker: 'Data engineering, entity resolution',
    title: 'registry-resolve',
    blurb:
      'Entity resolution across three real Irish open-data registers (CRO company records, the Register of Charities, public procurement awards): deterministic ID joins where an identifier exists, Splink probabilistic matching where it does not. Evaluated against 330 blind human-labelled pairs with planted self-consistency probes; a first-pass Cohen’s kappa of 0.608 was rejected against a stricter bar and re-measured to a genuine 1.000. Best-match-per-record resolution, after measuring that naive clustering would merge distinct real companies.',
    tags: ['Python', 'DuckDB', 'Splink', 'pandas'],
    stats: [
      { value: '898,481', label: 'Rows in entity spine' },
      { value: '1.000', label: 'Cohen’s kappa, self-consistency' },
      { value: '88.4% / 54.2%', label: 'Precision / recall at threshold' },
    ],
    slug: 'registry-resolve',
  },
  {
    fig: 'Exhibit 10',
    kicker: 'Full-stack app · paused',
    title: 'Personal Performance OS',
    blurb: `A personal operating system for sleep, training, nutrition, habits and daily execution, built across 145 pull requests merged to production: Supabase Postgres with Row-Level Security on all 33 tables (28 migrations), and a 792-test suite behind an auto-deploy pipeline. ${STATUS.dailyAtlas}: what remains is owner-side launch steps (OAuth verification, a custom domain, billing), not engineering.`,
    tags: ['Next.js', 'TypeScript', 'Supabase', 'Groq AI'],
    stats: [
      { value: '145', label: 'Merged PRs' },
      { value: '792', label: 'Tests, private repo' },
      { value: 'Paused', label: 'Feature-complete' },
    ],
    slug: 'personal-performance-os',
  },
]

export type AlsoShipped = {
  title: string
  blurb: string
  slug: string
  github?: string
  live?: string
}

export const alsoShipped: AlsoShipped[] = [
  {
    title: 'Ghost Bus Tracker',
    blurb: `A 24/7 pipeline that polled Dublin's GTFS-Realtime feed every minute and classified every scheduled Dublin Bus / Go-Ahead trip into one of six honest outcomes, grading its own uptime in public alongside the routes it measured. A feed-health gate caught a real NTA data outage on its first live day and withdrew that day's verdicts rather than publish false accusations. ${STATUS.offline}, partway through its 14-day baseline window; the site shows the gap.`,
    slug: 'ghost-bus-tracker',
    // Offline, so no "Live" link; the case study links the public site.
    github: 'https://github.com/aleks-drozy/ghost-bus',
  },
  {
    title: 'Job-Hunt Analytics',
    blurb:
      'A month of one graduate’s real job search and AI-assistant operations, parsed from messy markdown trackers into a queryable DuckDB database and published as an anonymised static dashboard. A privacy gate enforced in CI was adversarially attacked and closed on 7 real leak paths before anything went public, behind a 164-test suite. Nine SQL analyses over 50 tracked applications and 65 logged assistant operations, deliberately framed as descriptive rather than inferential at that sample size, every rate published beside its raw numerator and denominator.',
    slug: 'job-hunt-analytics',
    github: 'https://github.com/aleks-drozy/job-hunt-analytics',
    live: 'https://aleks-drozy.github.io/job-hunt-analytics/',
  },
  {
    title: 'Football Career Trajectory Model',
    blurb:
      'Pre-registered Monte Carlo projection of young footballers’ careers on 24,057 FBref player-seasons, cross-checked on unseen 2025/26 data at six horizons. Verdict: NOT PROVEN, skilled but under-confident.',
    slug: 'football-trajectory',
    github: 'https://github.com/aleks-drozy/football-trajectory',
    live: 'https://aleks-drozy.github.io/football-trajectory/',
  },
  {
    title: 'JARVIS: voice-controlled AI assistant',
    blurb:
      'A personal AI butler that runs my mornings, now open source. A voice-controlled Iron-Man-style HUD (Electron, 100% local speech-to-text via whisper.cpp) sits on top of a scheduled, fully unattended agent pipeline that delivers a grounded morning brief to Telegram at 08:30, with two-way remote commands, DPAPI-encrypted credentials, and fail-closed safety rules. Its README records a command-injection bug that shipped and was then fixed.',
    slug: 'jarvis',
    github: 'https://github.com/aleks-drozy/jarvis',
  },
  {
    title: 'Maken: AI weight-cut SaaS',
    blurb: `A weight-cut coaching app for judo and BJJ athletes: onboarding, a Groq-streamed AI estimate and plan, weight tracking with a risk banner for cuts that cannot close, and an automated email drip. Tested in a friends-and-family alpha with real competitive athletes and coaches, then paused to put the degree and the graduate job search first. ${STATUS.maken}.`,
    slug: 'maken',
    live: 'https://maken-coach.vercel.app',
  },
  {
    title: 'Polymarket Favourite Bias',
    blurb:
      'Pre-registered backtest over 2,418 resolved Polymarket markets: favourites win 90.6% of the time and still lose ~1% after fees. Verdict: NOT PROVEN.',
    slug: 'polymarket-favourite-bias',
    github: 'https://github.com/aleks-drozy/polymarket-favourite-bias',
  },
  {
    title: 'NASDAQ-100 FYP Strategy',
    blurb:
      'Final-year Pine Script v6 strategy for NQ1! E-mini futures using Inverse Fair Value Gaps, Change in State of Delivery, and a liquidity-sweep filter, with fixed risk rules and honestly documented out-of-sample caveats. Its own sequel, the Quant Strategy Research Program, put this edge on trial and disproved it.',
    slug: 'fyp-trading-strategy',
    github: 'https://github.com/aleks-drozy/fyp-trading-strategy',
  },
  {
    title: 'Monte Carlo Robustness Study',
    blurb:
      'Monte Carlo stress-test of a real 72-trade NQ futures record: bootstrap resampling, order reshuffling, and drawdown-risk distributions, with an honest writeup of what survives.',
    slug: 'monte-carlo-robustness',
    github: 'https://github.com/aleks-drozy/Trading-Strategy-Monte-Carlo-Simulation',
  },
  {
    title: 'Trading Analytics Dashboard',
    blurb:
      '230+ commit full-stack trade journal and market-research app: Next.js dashboard, authenticated trade logging, analytics pages, a Python/FastAPI back end, tests, schemas, and Vercel deployment.',
    slug: 'trading-dashboard',
    github: 'https://github.com/aleks-drozy/Trading_Dashboard',
    live: 'https://tradingdashboard-one.vercel.app',
  },
  {
    title: 'Vectorised Backtesting Engine',
    blurb:
      'Python engine with a strategy registry, slippage/commission model, and walk-forward split. Benchmarks SMA Crossover and RSI Mean Reversion against the FYP strategy; GitHub Actions auto-updates results.',
    slug: 'backtest-engine',
    github: 'https://github.com/aleks-drozy/aleksander-backtest-engine',
  },
]

// A bullet may carry a note shown under it, such as the self-reported label
// on a figure that has no public record.
export type ExperienceBullet = { text: string; note?: string }

export type ExperienceEntry = {
  when: string
  location: string
  role: string
  org: string
  bullets: ExperienceBullet[]
}

// Roles, dates and bullets as cv.md gives them. The UPS role stays off the site.
export const SELF_REPORTED_NOTE = 'Self-reported. There is no public record of this figure.'

export const experience: ExperienceEntry[] = [
  {
    when: 'Feb 2025 to Jul 2025',
    location: 'Maynooth',
    role: 'Quantitative Researcher & Software Engineer (Full-Time Internship)',
    org: 'DLT Capital',
    bullets: [
      {
        text: 'Researched and implemented systematic trading strategies that generated approximately $15,000 in live trading profit, applying technical analysis, statistical filters and strict risk rules.',
        note: SELF_REPORTED_NOTE,
      },
      {
        text: 'Built and tested automated trading systems for crypto and futures markets, encoding systematic entry/exit, position sizing and risk-management logic in PineScript on TradingView.',
      },
      {
        text: 'Developed the supporting software and backtesting workflows used to research, validate and monitor live strategies, contributing to a more reliable and repeatable research process.',
      },
    ],
  },
  {
    when: 'Jul 2023 to Apr 2025',
    location: 'Dublin',
    role: 'Sales Assistant (Part-Time)',
    org: 'Circle K',
    bullets: [
      {
        text: 'Operated POS and payment systems in a high-volume forecourt environment, resolving payment and system issues quickly while maintaining accurate cash handling.',
      },
      {
        text: 'Kept stock levels and store standards under tight time pressure during peak trading, collaborating with colleagues to keep service moving.',
      },
    ],
  },
  {
    when: 'Nov 2022 to present',
    location: 'Dublin',
    role: 'First Aid Assistant (Volunteer)',
    org: 'Resus First Aid Ireland',
    bullets: [
      {
        text: 'Assess and respond to medical emergencies calmly under pressure, completing accurate incident documentation and following health-and-safety protocols precisely.',
      },
    ],
  },
]

export type Education = {
  when: string
  location: string
  degree: string
  honours: string
  org: string
  summary: string
  coursework: string[]
  certifications: string[]
}

// cv.md Education. The modules are its list, in its order.
export const education: Education = {
  when: 'Sept 2022 to Sept 2026',
  location: 'Maynooth, Ireland',
  degree: 'B.Sc. (Hons) Computer Science & Software Engineering',
  honours: '2:1 Honours',
  org: 'Maynooth University',
  summary:
    'Final-year project: an automated NASDAQ-100 futures strategy in PineScript, later rebuilt and stress-tested in Python as a six-phase, pre-registered research program that disproved its backtest edge. A team project in weekly sprints with a rotating scrum master. Industrial work placement at DLT Capital, February to July 2025.',
  coursework: [
    'Machine Learning & Neural Networks',
    'Artificial Intelligence & Language Processing',
    'Parallel & Distributed Systems',
    'Algorithms & Data Structures',
    'Software Design',
    'Testing & Verification',
    'Operating Systems (Concurrency)',
    'Computer Networks',
    'Databases',
    'Theory of Computation',
  ],
  certifications: ['Claude Code 101 (Anthropic, 2026)', 'Claude Platform 101 (Anthropic, 2026)'],
}

// The Stack section, "What I build with" (WP-06, H-09). Java stands alone as
// the strongest language; its basis line is his own words from cv.md, the
// same words the public CV uses (question 6, a merge gate). Every other
// language is working knowledge, built with Claude Code and checked with
// tests, and links a project on this site that uses it. Tools are cut to
// what the projects on the site use: each names one (a case study slug).
// Pine Script stays off this list until Alex says how the 2025 strategy was
// written (WP-00b item 6e); its case study states no build method either.
// detail: a line shown under the item, such as the basis for the Java claim.
export type SkillItem = { name: string; detail?: string; project?: string }
export type SkillGroup = { name: string; note?: string; items: SkillItem[]; linkProjects?: boolean }

export const STRONGEST_LANGUAGE = 'Strongest language'
export const WORKING_KNOWLEDGE = 'Working knowledge'

export const skillGroups: SkillGroup[] = [
  {
    name: STRONGEST_LANGUAGE,
    items: [
      {
        name: 'Java',
        detail: 'The first language I learned, the one I used most at college, and the language of all my LeetCode practice.',
      },
    ],
  },
  {
    name: WORKING_KNOWLEDGE,
    note: 'Built with Claude Code and checked with tests.',
    linkProjects: true,
    items: [
      { name: 'Python', project: 'options-pricing-engine' },
      { name: 'TypeScript', project: 'trading-dashboard' },
      { name: 'Go', project: 'jobq' },
      { name: 'SQL', project: 'irish-property-price-index' },
      { name: 'PowerShell', project: 'jarvis' },
    ],
  },
  {
    name: 'Data and research',
    items: [
      { name: 'pandas', project: 'fyp-strategy-engine' },
      { name: 'NumPy', project: 'fyp-strategy-engine' },
      { name: 'pytest', project: 'fyp-strategy-engine' },
      { name: 'scikit-learn', project: 'alpha-signal-lab' },
      { name: 'LightGBM', project: 'alpha-signal-lab' },
      { name: 'dbt', project: 'irish-property-price-index' },
      { name: 'DuckDB', project: 'irish-property-price-index' },
      { name: 'Splink', project: 'registry-resolve' },
    ],
  },
  {
    name: 'Tools',
    items: [
      { name: 'Claude Code', project: 'options-pricing-engine' },
      { name: 'Anthropic API', project: 'prompt-placebo' },
      { name: 'Next.js', project: 'trading-dashboard' },
      { name: 'FastAPI', project: 'trading-dashboard' },
      { name: 'Supabase', project: 'personal-performance-os' },
      { name: 'Electron', project: 'jarvis' },
      { name: 'GitHub Actions', project: 'fyp-strategy-engine' },
      { name: 'Vercel', project: 'trading-dashboard' },
    ],
  },
]

export type CharacterPanel = { title: string; copy: string }

// WP-06: the judo and trading panels keep only what cv.md says. The coaching
// sentence waits on WP-00b item 6a: it is cut if Alex says no.
export const character: CharacterPanel[] = [
  {
    title: 'Judo: 16 years, black belt',
    copy:
      'Black belt, with 16 years of competitive judo at regional, national and international level. Multiple Irish national medals, and I have represented Ireland at international competitions. I coach kids at my club and train and coach alongside Irish judo pathway members.',
  },
  {
    title: 'Algorithmic trading',
    copy:
      'Funded-account holder with verified real payouts. I develop and trade systematic strategies, bridging quantitative research with live execution.',
  },
  {
    title: 'How I work with AI',
    copy:
      'I set the question, the design and what counts as a pass. Claude Code writes the code. Tests, CI and a real browser decide whether it is done. Seven Java projects on my GitHub are different: AI agents built them to a process I set up, I did not hand-write the code, and each README says so.',
  },
]
