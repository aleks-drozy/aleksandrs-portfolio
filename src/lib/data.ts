import { FYP_RESULTS } from './fyp-data'
import { STATUS } from './statuses'

// Open source: the six merged upstream pull requests in cv.md, newest first.
// Each summary says only what its pull request page shows (H-11), and each
// row links that page. Counts on the site come from the length of this list.
// testsRan: the project's own test suite ran on the pull request and passed,
// as its checks show (gh pr view, 2026-12-02). yfinance #2936 ran no checks;
// soccerdata #965 passed its test and CI workflows (only codecov/project, a
// coverage status, failed).
export type OssContribution = {
  repo: string
  org: string
  prNumber: string
  prUrl: string
  merged: string
  summary: string
  testsRan: boolean
}

export const ossContributions: OssContribution[] = [
  {
    repo: 'soccerdata',
    org: 'probberechts',
    prNumber: '#965',
    prUrl: 'https://github.com/probberechts/soccerdata/pull/965',
    testsRan: true,
    merged: 'Oct 2026',
    summary:
      'The library parsed English month abbreviations such as "Aug" with the system locale, so it failed under a non-English one. Replaced that with a fixed English lookup at both call sites, with regression tests that run under a Spanish locale.',
  },
  {
    repo: 'hflow',
    org: 'Hebbian Robotics',
    prNumber: '#288',
    prUrl: 'https://github.com/Hebbian-Robotics/hflow/pull/288',
    testsRan: true,
    merged: 'Aug 2026',
    summary:
      'Transform content refusals were filed under the catch-all infrastructure bucket, so an operator retrying by failure kind would retry a batch that could never succeed. Added a dedicated exception and a source-unsupported failure kind, and updated the docs to match.',
  },
  {
    repo: 'narwhals',
    org: 'narwhals-dev',
    prNumber: '#3856',
    prUrl: 'https://github.com/narwhals-dev/narwhals/pull/3856',
    testsRan: true,
    merged: 'Aug 2026',
    summary:
      'On the pandas-like backend, from_dicts used the schema only as a dtype hint and ignored its column selection and order. Fixed by reindexing to the schema’s columns before the dtype cast, with tests for reordered, extra and missing keys.',
  },
  {
    repo: 'exchange_calendars',
    org: 'gerrymanoim',
    prNumber: '#593',
    prUrl: 'https://github.com/gerrymanoim/exchange_calendars/pull/593',
    testsRan: true,
    merged: 'Aug 2026',
    summary:
      'Added a trading calendar for the Dubai Financial Market (XDFM), with holidays taken from DFM and Nasdaq Dubai circulars and cited inline. It starts at the 2022 date the UAE moved to a Monday to Friday week, which avoids modelling the old week with code that has an open upstream bug.',
  },
  {
    repo: 'holidays',
    org: 'vacanza',
    prNumber: '#3748',
    prUrl: 'https://github.com/vacanza/holidays/pull/3748',
    testsRan: true,
    merged: 'Aug 2026',
    summary:
      'Added Russian as a supported language for Latvia’s holidays: the holiday names translated into Russian, and a localisation test.',
  },
  {
    repo: 'yfinance',
    org: 'ranaroussi',
    prNumber: '#2936',
    prUrl: 'https://github.com/ranaroussi/yfinance/pull/2936',
    testsRan: false,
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
const testedCount = countWord(ossContributions.filter((c) => c.testsRan).length, { capital: true })

// What the record shows, and no more: every pull request was merged by the
// project's maintainers, but not every one had a review, and one ran no
// checks at all. The last sentence is the wording the public CV uses: like
// every project he leads, Java included, they were built with Claude Code.
export const ossIntro = `${mergedCount} of my pull requests are merged into other teams’ projects by their maintainers. ${testedCount} of them ran the project’s test suite on the pull request and passed it. Like all my projects, they were built with Claude Code.`

export type Metric = { value: string; label: string; href: string }
export type Stat = { value: string; label: string }

// What he is looking for, in the words of question 4's default (plan section
// 10): three role types, Dublin, no dates. The first screen and the contact
// paragraph both use it. "data" comes from that default, not from cv.md,
// whose Profile names other role types; the public CV is regenerated with
// these three once Alex confirms question 4.
export const OPEN_TO = 'Open to graduate roles in software engineering, quant development and data'

export const site = {
  name: 'Aleksandrs Drozdovs',
  initials: 'AD',
  role: 'Software Engineer',
  headline: 'Software engineer',
  headlineAccent: 'with quant instincts.',
  // First screen, block 1 (plan section 3). The old status eyebrow is merged
  // in here, so "Dublin" appears once.
  status: `Dublin · ${OPEN_TO}`,
  // First screen, block 5: one concrete catch from cv.md that repeats no hero
  // number (cv.md, Quantitative Strategy Research Program).
  lede: 'While testing my own trading strategy I found a 60-minute timestamp bug in a third-party market dataset and proved it with lag-correlation evidence.',
  email: 'aleksandrs.drozdovs2005@gmail.com',
  cvUrl: '/cv.pdf',
  // The name the CV saves under. next.config.ts sends the same name for /cv.pdf.
  cvFileName: 'Aleksandrs-Drozdovs-CV.pdf',
  github: 'https://github.com/aleks-drozy',
  linkedin: 'https://www.linkedin.com/in/aleksandrsdrozdovs/',
}

// Prompt Placebo's result, in the one wording the plan allows everywhere
// (section 4.1): never "verdict PLACEBO", never "0 of 39 still work" alone.
export const PROMPT_PLACEBO_RESULT = 'none of 39 comparisons earned a still-works verdict: 20 placebo, 17 inconclusive, 2 harmful'

const sentence = (text: string) => text[0].toUpperCase() + text.slice(1)

// The verdict list (#verdicts, plan section 4.2): the studies behind the hero
// number, each with its verdict in words and a link to its case study. A
// study counts only where the pass rule was fixed in public before its
// results: four do. Alpha Signal Lab is left out (WP-00b answer 2c): its
// methodology and its results were committed one second apart, so "fixed
// before the run" cannot be shown for it. Two of the four (football and
// Polymarket) are archive projects, which is why the list closes Selected
// work instead of being more exhibits.
export type Verdict = { slug: string; study: string; verdict: string }

export const verdicts: Verdict[] = [
  { slug: 'fyp-strategy-engine', study: 'Quant Strategy Research Program', verdict: 'Edge disproven' },
  { slug: 'prompt-placebo', study: 'Prompt Placebo', verdict: sentence(PROMPT_PLACEBO_RESULT) },
  { slug: 'football-trajectory', study: 'Football Career Trajectory Model', verdict: 'NOT PROVEN' },
  { slug: 'polymarket-favourite-bias', study: 'Polymarket Favourite Bias', verdict: 'NOT PROVEN' },
]

export const verdictsTitle = `${countWord(verdicts.length, { capital: true })} studies, each published with its pass rule fixed before the run`

// First screen, block 6: three numbers, each a link to the section that
// proves it, in the plan's order and words (section 3). Nothing here comes
// from a private repo. H-10: the pull request and study counts are the
// lengths of their lists, and the one figure with no public record says it
// is self-reported.
export const heroMetrics: Metric[] = [
  { value: String(ossContributions.length), label: 'merged upstream pull requests', href: '#open-source' },
  { value: String(verdicts.length), label: 'studies published with the pass rule fixed before the run', href: '#verdicts' },
  { value: '~$15K', label: 'live trading profit, DLT Capital internship (self-reported)', href: '#experience' },
]

// First screen, block 3: the fact rows, each term before its value (plan
// section 3). A value is plain text with at most one link in it.
export type FactPart = string | { text: string; href: string }
export type FactRow = { term: string; value: FactPart[] }

export const factText = (row: FactRow): string => row.value.map((p) => (typeof p === 'string' ? p : p.text)).join('')

export const factRows: FactRow[] = [
  {
    // cv.md Education.
    term: 'Degree',
    value: ['BSc (Hons) Computer Science and Software Engineering, Maynooth University. Graduated 2026, 2:1.'],
  },
  {
    // cv.md Experience, DLT Capital (Full-Time Internship, Feb 2025 to Jul 2025).
    term: 'Internship',
    value: ['Six months full time at DLT Capital, quantitative researcher and software engineer. February to July 2025.'],
  },
  {
    // cv.md Technical Skills, proficiency line. The basis line in his own
    // words sits under Java in the Stack section (college work and LeetCode),
    // so this row links to it with the plan's words. Claude Code writes the
    // code of every project, Java ones included, so nothing here may read as
    // if his Java projects were typed by hand. The weaker wording the round-2
    // board asked for: "the question", not "the design", because every case
    // study says "Designed and built with Claude Code" (src/lib/how-built.test.ts
    // checks it).
    term: 'How I build',
    value: [
      'Java is my strongest language (',
      { text: 'where my Java comes from', href: '#skills' },
      '). I set the question and what counts as a pass, Claude Code writes all the code, and tests decide if it is done.',
    ],
  },
]

// Fig. 01 in the hero (plan section 3): the caption and three stacked rows
// under the chart. Win rate and profit factor stay on the case study, where
// the figure keeps its full form. All four figures are in cv.md.
export type FigureRow = { label: string; value: string; link?: { text: string; href: string } }

export const heroFigure: { caption: string; rows: FigureRow[] } = {
  caption: 'NASDAQ-100 final-year strategy · in-sample backtest',
  rows: [
    { label: 'In-sample backtest', value: FYP_RESULTS.inSample.netPnl },
    { label: 'Out-of-sample test', value: '1,402 trades, about 10 years, 3 markets' },
    { label: 'Verdict', value: 'edge disproven', link: { text: 'Read the verdict', href: '/projects/fyp-strategy-engine' } },
  ],
}

// The contact paragraph (plan section 3, question 4's default): the role
// types, Dublin, and no date beyond the graduation year.
export const contactParagraph =
  'I graduated in 2026 and I am looking for a graduate role in Dublin in software engineering, quant development or data. Email or LinkedIn is the quickest way to reach me.'

// Selected work (plan section 4.1): the seven exhibits in the plan's order,
// each with one plain line and only figures the claims ledger marks ok. The
// order that renders, the labels (Fig. 02, then Exhibit 03 onwards) and which
// exhibit moves to the archive come from src/lib/exhibit-order.ts, which
// holds one how-built key for each one.
export type Exhibit = {
  slug: string
  kicker: string
  title: string
  line: string
  tags: string[]
  stats?: Stat[]
}

export const exhibits: Exhibit[] = [
  {
    slug: 'options-pricing-engine',
    kicker: 'Quant research',
    title: 'Options Pricing Engine',
    line: 'Three option pricers (Black-Scholes, a CRR binomial tree and a seeded Monte Carlo) that check each other through seven numerical gates, then recover the volatility smile from a real SPY option chain. Built in one day with Claude Code to a test-first plan; 59 tests.',
    tags: ['Python', 'Black-Scholes', 'Monte Carlo', 'CRR Binomial'],
    stats: [
      { value: '7/7', label: 'Validation gates pass' },
      { value: '2.84e-14', label: 'Parity precision' },
      { value: '13.6-15.9%', label: 'ATM IV smile range' },
    ],
  },
  {
    slug: 'fyp-strategy-engine',
    kicker: 'Quant research · capstone',
    title: 'Quant Strategy Research Program',
    line: 'A six-phase, pre-registered test of whether my final-year strategy’s +$28,400 backtest edge was real. Across about 10 years and three futures markets (1,402 out-of-sample trades), it was not. 176 tests.',
    tags: ['Python', 'pandas', 'pytest', 'Statistics', 'GitHub Actions'],
    stats: [
      { value: '176', label: 'Tests (CI)' },
      { value: '1,402', label: 'OOS trades' },
      { value: '10 yrs', label: '× 3 markets' },
    ],
  },
  {
    slug: 'jobq',
    kicker: 'Systems programming',
    title: 'jobq: Durable Job Queue (Go)',
    line: 'A durable single-node job queue in Go, standard library only, with a write-ahead log. A crash harness kills it mid-write across 5 rounds: zero acknowledged jobs lost, zero resurrected.',
    tags: ['Go', 'Write-Ahead Log', 'Property-Based Testing'],
    stats: [
      { value: '65µs', label: 'Per-op under 16 producers' },
      { value: '5/5', label: 'Crash rounds survived' },
      { value: '0', label: 'Jobs lost or resurrected' },
    ],
  },
  {
    slug: 'irish-property-price-index',
    kicker: 'Data engineering, dbt',
    title: 'Irish Property Price Index',
    line: 'A mix-adjusted house price index over 797,774 Property Price Register sales, built in SQL as 14 dbt models with 91 dbt tests and checked for direction against the CSO’s official index.',
    tags: ['Python', 'dbt', 'DuckDB', 'SQL'],
    stats: [
      { value: '797,774', label: 'Real PPR sales' },
      { value: '14', label: 'dbt models' },
      { value: '91', label: 'dbt tests' },
    ],
  },
  {
    slug: 'registry-resolve',
    kicker: 'Data engineering, entity resolution',
    title: 'registry-resolve',
    line: 'Links three open Irish registers (about 821K companies, about 11K charities and procurement awards with no supplier ID): exact joins first, Splink probabilistic matching for the rest, scored against about 300 human-labelled pairs. 224 unit tests.',
    tags: ['Python', 'DuckDB', 'Splink', 'pandas'],
    stats: [
      { value: '898,481', label: 'Rows in entity spine' },
      { value: '224', label: 'Unit tests' },
      { value: '~300', label: 'Human-labelled pairs' },
    ],
  },
  {
    slug: 'alpha-signal-lab',
    kicker: 'Quant research · applied ML',
    title: 'Alpha Signal Lab',
    line: 'Tests whether gradient boosting on 12 price and volume features beats plain momentum on 5-day equity returns. A deliberately leaky copy of the pipeline scores a rank IC of 0.1506; the honest one scores 0.0100.',
    tags: ['Python', 'LightGBM', 'SHAP', 'pandas', 'scikit-learn'],
    stats: [
      { value: '0.0100 / 0.1506', label: 'Honest vs leaky rank IC' },
      { value: '8/8', label: 'Leakage audits pass' },
    ],
  },
  {
    // No stat column: every figure it could show waits on WP-00b item 1.
    slug: 'prompt-placebo',
    kicker: 'AI research, pre-registered',
    title: 'Prompt Placebo',
    line: `A pre-registered experiment on whether six 2023-era prompt techniques still improve accuracy on 2026 models, with the method and verdict rule hash-frozen before any full run. ${sentence(PROMPT_PLACEBO_RESULT)}.`,
    tags: ['Python', 'Anthropic API', 'Bootstrap CIs', 'Holm-Bonferroni'],
  },
]

// The archive (plan section 4.5): every project outside Selected work, one
// line each, with its status in words (H-08, A-16). The homepage lists name
// and status only; /archive adds the line and the Case study, Source and Live
// links, which come from each case study (projectLinks in case-studies.ts).
// An exhibit keyed to the archive joins the end of this list (archiveList in
// exhibit-order.ts), so twelve is a minimum.
export type ArchiveEntry = { slug: string; title: string; status: string; line: string }

// The status an exhibit carries if it moves to the archive: every exhibit is a public repo.
export const OPEN_SOURCE = 'Open source'

export const archiveProjects: ArchiveEntry[] = [
  {
    slug: 'dublin-bikes-forecast',
    title: 'Dublin Bikes Forecast',
    status: STATUS.offline,
    line: 'A forecasting service for about 115 Dublin Bikes stations that committed each forecast to git before its target time and scored itself in public.',
  },
  {
    slug: 'ghost-bus-tracker',
    title: 'Ghost Bus Tracker',
    status: STATUS.offline,
    line: 'A pipeline that polled Dublin’s live bus feed every minute and sorted each scheduled trip into one of six outcomes. Its feed-health gate caught a real data outage on its first day.',
  },
  {
    slug: 'personal-performance-os',
    title: 'DailyAtlas (Personal Performance OS)',
    status: STATUS.dailyAtlas,
    line: 'A life-tracking app on Next.js and Supabase: 33 tables, a 792-test suite, 145 merged pull requests.',
  },
  {
    slug: 'maken',
    title: 'Maken',
    status: STATUS.maken,
    line: 'A weight-cut coaching app for judo and BJJ athletes, tested in a friends-and-family alpha.',
  },
  {
    slug: 'jarvis',
    title: 'JARVIS',
    status: OPEN_SOURCE,
    line: 'A voice-driven personal assistant: local speech-to-text, scheduled collectors and a daily 08:30 Telegram briefing.',
  },
  {
    // Case study and Source only: no Live link anywhere (H-12, question 8), and no application counts.
    slug: 'job-hunt-analytics',
    title: 'Job-Hunt Analytics',
    status: OPEN_SOURCE,
    line: 'A tested pipeline that parses markdown trackers into DuckDB and publishes an anonymised export behind a privacy gate. An adversarial review of the gate found and fixed 8 defects (5 leak paths, 3 fail-open checks) before anything went public. 164 tests.',
  },
  {
    slug: 'football-trajectory',
    title: 'Football Career Trajectory Model',
    status: 'Verdict: NOT PROVEN',
    line: 'A pre-registered Monte Carlo model over 24,057 player-seasons, with a public predictions ledger.',
  },
  {
    slug: 'polymarket-favourite-bias',
    title: 'Polymarket Favourite Bias',
    status: 'Verdict: NOT PROVEN',
    line: 'A pre-registered backtest over 2,418 resolved markets: favourites win 90.6% of bets and still lose about 1% after fees.',
  },
  {
    slug: 'fyp-trading-strategy',
    title: 'NASDAQ-100 final-year strategy',
    status: 'Edge disproven',
    line: 'The Pine Script strategy behind Fig. 01: +$28,400 in backtesting, later disproved by the research program.',
  },
  {
    slug: 'monte-carlo-robustness',
    title: 'Monte Carlo Robustness Study',
    status: 'Honest null',
    line: 'How much of the +$28,400 headline was luck: a 5% to 95% profit-factor interval of 1.11 to 2.67, and an ML trade filter that did not beat taking every trade. 28 tests.',
  },
  {
    slug: 'trading-dashboard',
    title: 'Trading Analytics Dashboard',
    status: 'Live behind login',
    line: 'A full-stack trading journal (Next.js front end, FastAPI back end), 230+ commits.',
  },
  {
    slug: 'backtest-engine',
    title: 'Vectorised Backtesting Engine',
    status: OPEN_SOURCE,
    line: 'A Python backtesting engine with walk-forward analysis, tests and CI.',
  },
]

// The AI-agent-built block (plan section 4.4, WP-08, H-05): seven Java repos
// that AI agents built to a process Alex set up. The plan was written for six;
// bond-auction-recompute was published on 2026-12-02 and is the seventh. The
// block sits after Experience and before the archive, has no nav item, and
// is never part of Selected work, a hero number or the Stack section. Every
// row carries the label; the role line is quoted character for character.
// Lines and test counts are from cv.md and article-digest.md.
export const AGENT_BUILT_LABEL = 'AI-agent-built'
export const AGENT_BUILT_ROLE_LINE = 'Commissioned by Alex. Researched, chosen, designed, written and tested by AI agents.'

export type AgentBuiltRepo = { repo: string; line: string; tests: number }

export const agentBuiltRepos: AgentBuiltRepo[] = [
  {
    repo: 'webhook-reliability-lab',
    line: 'Sends signed webhooks with duplicates, late and forged deliveries to a correct receiver and to 13 receivers broken on purpose. Everything is local and made up.',
    tests: 95,
  },
  {
    repo: 'fund-report-preflight',
    line: 'Checks a fund manager’s AIFMD Annex IV report before upload against ESMA’s schema and 21 of the Central Bank of Ireland’s 183 published data-quality codes. Not a compliance tool; submits nothing.',
    tests: 99,
  },
  {
    repo: 'eu261-rules-engine',
    line: 'EU261 flight delay and cancellation rules as decision tables, each row citing its article, with 70 worked cases. Not legal advice.',
    tests: 237,
  },
  {
    repo: 'route-reconcile',
    line: 'Compares a model of Linux kernel routes with an invented switch table, shows where traffic would differ and plans the fixes in a safe order. The switch table format is invented.',
    tests: 261,
  },
  {
    repo: 'failover-bench',
    line: 'Simulates a three-link gateway under the Linux bonding active-backup rules and replays any run exactly from a seed. A model, not tested against a real kernel or hardware.',
    tests: 213,
  },
  {
    repo: 'defined-terms-check',
    line: 'Reads a contract draft and lists defined terms that are missing, unused, defined twice or inconsistent. Fixed rules, not an LLM. Not legal advice.',
    tests: 115,
  },
  {
    repo: 'bond-auction-recompute',
    line: 'Rebuilds the published prices of US Treasury note and bond auctions from their yields with the regulation’s formulas, in exact fractions. Works from a dated copy of public results; not investment advice.',
    tests: 240,
  },
]

export const agentBuiltUrl = (repo: string) => `https://github.com/aleks-drozy/${repo}`

const agentCount = countWord(agentBuiltRepos.length)

export const agentBuilt = {
  title: `${countWord(agentBuiltRepos.length, { capital: true })} Java projects built by AI agents, commissioned by me.`,
  // His part first; every role in the process named as an AI agent.
  lead: `I set up the process, commissioned each project and chose to publish it. Everything else was done by AI agents (Claude Code) working from a spec: a separate agent that wrote the expected answers, builder agents, a test-engineer agent, four reviewer agents, CI, and a five-seat board of AI reviewers that had to approve the result. I did not hand-write the code, and each README says so. These ${agentCount} are not evidence of my own Java.`,
  roleLineIntro: 'Every README says:',
  footnote:
    'Test totals are from each repo’s latest CI run, checked on 1 December 2026 (bond-auction-recompute on 2 December). Each total includes one skipped test.',
}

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
        text: 'Built and tested automated trading systems for crypto and futures markets, specifying the systematic entry/exit, position sizing and risk-management logic and building it in PineScript on TradingView with AI-assisted development.',
      },
      {
        text: 'Built the backtesting and monitoring workflows used to research, validate and watch live strategies, also with AI-assisted development.',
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
    'Final-year project: an automated NASDAQ-100 futures strategy, built in PineScript with Claude Code, later rebuilt and stress-tested in Python as a six-phase, pre-registered research program that disproved its backtest edge. A team project in weekly sprints with a rotating scrum master. Industrial work placement at DLT Capital, February to July 2025.',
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
// the strongest language; its basis line is his own words from cv.md (college
// work and LeetCode), the same words the public CV uses. Every other language
// is working knowledge, built with Claude Code and checked with tests, and
// links a project on this site that uses it. Pine Script is one of them: the
// final-year strategy and the DLT Capital systems were built in it with
// AI-assisted development (cv.md, Experience and Education). Tools are cut to
// what the projects on the site use: each names one (a case study slug).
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
        // cv.md Technical Skills: the approved first-person sentence (WP-00b answer 5b).
        detail: 'Java was the first language I learned, where I learned the basics and syntax of programming. It is the language I used most at college, and all my LeetCode practice is in Java.',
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
      { name: 'Pine Script', project: 'fyp-trading-strategy' },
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

// WP-06: the judo and trading panels keep only what cv.md says (the coaching
// sentence since WP-00b answer 6a; the trading line as cv.md words it, with
// no "verified": there is no public record of the payouts). The AI panel uses
// the weaker wording, the same as the How I build row: "the question", not
// "the design", and only tests decide, since not every project has CI or a
// browser check. Claude Code writes the code of every project, Java included;
// the seven AI-agent-built repos differ in that AI agents also chose,
// designed and reviewed them (their README role line).
export const character: CharacterPanel[] = [
  {
    title: 'Judo: 16 years, black belt',
    copy:
      'Black belt, with 16 years of competitive judo at regional, national and international level. Multiple Irish national medals, and I have represented Ireland at international competitions. I coach kids at my club and train and coach alongside Irish judo pathway members.',
  },
  {
    title: 'Algorithmic trading',
    copy:
      'I hold a funded trading account with real payouts. I develop and trade systematic strategies, bridging quantitative research with live execution.',
  },
  {
    title: 'How I work with AI',
    copy:
      'I set the question and what counts as a pass. Claude Code writes all the code, Java included, and tests decide whether it is done. Seven Java projects on my GitHub went further: AI agents researched, chose, designed, wrote and tested them to a process I set up, and each README says so.',
  },
]
