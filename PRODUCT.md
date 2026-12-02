# Product

## Register

brand

## Users

Technical hiring managers, recruiters and interviewers looking at Aleksandrs Drozdovs (a 2026 Computer Science and Software Engineering graduate of Maynooth University, 2:1) for graduate roles in Dublin in software engineering, quant development and data. They skim fast, read code and numbers more readily than adjectives, and look for evidence that a candidate can ship and reason carefully, not just describe projects. Context: usually a laptop, a few minutes between other candidates, often looking for one specific signal (a tested claim, a real dataset, a merged pull request). Many arrive on a case study from a shared link and never see the homepage, so every case study is a landing page of its own.

## Product Purpose

Prove, not describe. Every exhibit exists to show that a claimed result is real and checkable: a pre-registered research verdict that says "edge disproven" or "NOT PROVEN" when the data says so, a self-testing options engine that re-checks itself on every page load, pull requests merged by other teams. Success is a reader leaving convinced that this person builds tested, honestly evaluated systems, and clear about which part of the work is his: Java is his strongest language (college work and LeetCode); in every project he sets the question and what counts as a pass, Claude Code writes the code, Java included, and tests decide whether it is done. Work that AI agents built end to end is labelled as such and never presented as his.

## Brand Personality

Quiet confidence, evidentiary, unshowy. Three words: precise, honest, unhyped. The voice reads like a lab notebook or an engineering postmortem, not a marketing page: numbered evidence ("Fig." only where a real figure renders: the hero equity curve is Fig. 01 and the Options Pricing Engine row is Fig. 02; every other exhibit is "Exhibit 03" to "Exhibit 08"), metrics stated with their caveats attached (Wilson CIs, "NOT PROVEN" verdicts shown as prominently as wins, a self-reported figure labelled self-reported), self-caught bugs disclosed rather than hidden. Nothing is claimed that is not backed by a linked repo, dataset or public page, or plainly labelled where it is not. A project that is offline, dormant or paused says so in words.

## Anti-references

Generic startup portfolio templates: gradient hero text, bouncing icon grids, unverifiable claims about being an exceptional engineer, stock photography, testimonial carousels. Also avoid: flashy data visualisation with no real data behind it, hype language ("revolutionary," "game-changing"), any claim that cannot be traced to a real commit, test run or public URL, and any wording that suggests he typed project code himself: Claude Code or AI agents wrote all of it.

## Design Principles

- Every claim is checkable: a metric, a link to the repo, or both, on the same screen. Every figure has a row in the claims ledger (`src/content/claims-ledger.ts`).
- Show working, not just conclusions: failed and disproven experiments (NOT PROVEN verdicts, self-caught bugs) carry the same visual weight as wins.
- Numbered evidence over marketing copy: the numbering frames the page as an exhibit log, not a highlight reel. "Fig." is reserved for rows that render an actual figure (the equity curve, the options engine panels); every other exhibit is "Exhibit NN", so the label never overclaims. The AI-agent-built block carries neither label.
- Quiet confidence over loud design: the interface never compensates for weak substance with visual noise. Restraint is the point.
- Plain words in body copy: no em dashes or en dashes, no filler adjectives; a claim reads the way a code comment or commit message would.

## Accessibility & Inclusion

The stated target is WCAG 2.2 AA on every route. The browser tests run axe with the WCAG 2.0, 2.1 and 2.2 A and AA tags (plus best practice) on the checked routes at four viewports, and check reflow, focus, the skip link, text size and contrast; the list of known failures may only shrink. Fig. 02a and Fig. 02b can still only be turned by dragging, so the site does not claim full WCAG 2.2 AA until their button controls ship. Reduced motion is respected everywhere: nothing animates, and Fig. 01 is fully drawn at first paint (`src/components/EquityCurve.reduced-motion.test.tsx`). Content never needs JavaScript to be visible. The site is light only today; a dark variant, if it is built, follows the system setting and keeps light as the reference.
