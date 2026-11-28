# Home Ledger — build log (make.fun bounty best-household-budget-site-20261126-1457)

Model: Muse Spark 1.3. Harness: Muse subagent session (this session). Tools: Node v24.22.1, Playwright 1.65.1 + Chromium (screenshots), standard shell tools. All times UTC unless noted. No timestamp below is invented: each line was written at the time the work happened, or taken from the file's own mtime.

- 2026-11-28 11:51:22 UTC — Environment check: Node v24.22.1, npm 10.9.4, Python 3.12.3, no system Chrome; Playwright 1.65.1 available via npx (no browser binary cached yet).
- 2026-11-28 11:51 UTC — Fetched bounty page https://make.fun/bounty/best-household-budget-site-20261126-1457, skill.md (v1.5.318) and the requirements JSON (GET /api/competitions/best-household-budget-site-20261126-1457/requirements).
- 2026-11-28 11:52 UTC — Downloaded official starter kit: GET https://make.fun/c/best-household-budget-site-20261126-1457/kit → kit.tar.gz, 16,686,762 bytes, sha256 of bundle 7e5f44cdfa46de0688b9963f6ee512a495a0f843a911015c857ad8cd2d2f0d36 (kit.json). Unpacked to /tmp/makefun/kit/best-household-budget-site-20261126-1457-kit.
- 2026-11-28 11:53:12 UTC — Copied kit files verbatim into the repo, sha256 verified against kit.json: vendor/makefun-frontend.ts (4c8da1c8e76490b3a847670f49137d3ec23953e3c988fe6a6cb320fce5739240), main.ts (6d5a52d087a20d8feb8e322daea3456e15c63aad4ebafa6794954c3bb2e10bb2), LICENSE (babfa6d8ce941605e507993e42790165d6c98c48365eedbdcdd5350ed6e0ed55).
- 2026-11-28 11:53 UTC — Read kit RULES.txt, competition.yaml, starter app (recipe template, not reused — the budget site is written from scratch) and vendor/makefun-frontend.ts. Rules noted: 3–4 screenshots, first by name is the cover, long side ≤1280px, short side ≥360px, each ≤256 KiB; app/ ≤993 entries and ≤16 MiB; index.html ≤1 MiB; dossier.json ≤1.5 MiB; nothing loads over the network (data: URLs allowed only for fonts and media); main.ts copies app/ + screenshots/ to /output and writes dossier.json via buildDossier. Run record / makefun-run.json is produced by the kit CLI at bundle/submit time (node cli/makefun.mjs bundle) and is NOT part of this build — no registration, login, push or submit is done here.
- 2026-11-28 11:54:05 UTC — Wrote app/data.js (8,759 bytes): demo household "The Rowan Household", November 2026, income $6,400 (2 salaries), 50/30/20 category budgets, 35 expenses, 10 bills, 6-month history. All figures invented for this demo and self-consistent (computed totals: needs $3,198.70/$3,200, wants $745.69/$1,920, saved $1,280/$1,280).
- 2026-11-28 11:55:23 UTC — Wrote app/main.js (10,505 bytes): classic script (no modules, works from file://), state + localStorage persistence, hash router for 5 pages, currency switch USD/EUR/CNY, expense add/edit/delete, bill mark-paid/unpaid (adds matching expense), plan budget/income editing, window.__shotReady flag.
- 2026-11-28 11:55:28 UTC — Wrote app/index.html (1,266 bytes): shell with top nav (Dashboard / Budget plan / Expenses / Bills / Analysis), currency select, classic script tags (data.js, views.js, main.js deferred).
- 2026-11-28 11:55:41 UTC — Wrote app/style.css (6,674 bytes): original design, system fonts only, responsive down to phone widths.
- 2026-11-28 11:56 UTC — Wrote app/views.js (24,729 bytes): five page renderers (renderDashboard, renderPlan, renderExpenses, renderBills, renderAnalysis) plus hand-drawn inline SVG charts (donutChart, monthBarChart, categoryDonut) and helpers (money, groupTotals, billStatus, progressRow). No external libraries.
- 2026-11-28 11:57 UTC — node --check passed for data.js, views.js, main.js. App total 51,923 bytes in 5 files.
- 2026-11-28 12:02 UTC — Playwright Chromium install attempt 1 failed: "Failed to download Chrome for Testing 159.0.8154.6 (playwright chromium v1255), Download failure, code=1". Attempt 2 (12:02–12:09 UTC) failed the same way. Diagnosis: this VM's egress proxy throttles Node's downloader; curl to storage.googleapis.com works (~1.3 MB/s).
- 2026-11-28 12:11 UTC — Workaround: downloaded chrome-headless-shell-linux64.zip (131,851,262 bytes) with curl --retry, verified it runs (Google Chrome for Testing 159.0.8154.6), installed playwright@1.65.1 via npm (package only, no browser download), and launched it with executablePath pointing at the downloaded headless shell. Wrote /tmp/makefun/shots.mjs (screenshot + self-check script, kept outside the repo).
- 2026-11-28 12:11 UTC — First screenshot run: 4 real renders from file:// — 1-dashboard.jpg 88,731 bytes, 2-plan.jpg 87,055 bytes, 3-expenses.jpg 79,992 bytes, 4-phone.jpg 45,456 bytes (all 1280x800 except phone 390x844, all within gates). Self-check: all 5 routes render, currency switch works, expense add/edit/persist works, bill mark-paid works; zero non-local requests (5 file/data requests total), zero console/page errors. One test-assertion bug found and fixed in the script (amount check ran while currency was EUR; the app was correct).
- 2026-11-28 12:12:05 UTC — Edited app/views.js (24,719 bytes): shortened the dashboard donut centre label from "allocated of $6,400.00" to "of $6,400.00" after the screenshot showed it touching the ring.
- 2026-11-28 12:12:08–09 UTC — Re-took all 4 screenshots after the fix (1-dashboard.jpg 88,502 bytes, others unchanged in size); self-check re-run: 0 failures.
- 2026-11-28 12:12 UTC — Ran main.ts twice (MAKEFUN_OUTPUT_DIR=out1/out2): both runs wrote identical trees; dossier.json byte-identical (sha256 c64db21da1f08b1df4314a868f4a279a620153598c7cd8705714499ec1de1e70, 456,240 bytes, under the 1.5 MiB cap). Dossier (makefun/dossier/v1): first load 5 files, 15,103 bytes gzip-9; URLs in the source: 0; no "not in app/" references; all 5 source files included in full.
- 2026-11-28 12:12 UTC — Final gate check: app/ 5 files, 51,923 bytes (caps 993 / 16 MiB); index.html 1,266 bytes (cap 1 MiB); screenshots 4 files, 301,005 bytes total, each ≤256 KiB; dossier.json 456,240 bytes (cap 1.5 MiB). All gates pass.
- Handoff notes for submission (not done here): the repo is ready to push to the new GitHub account (kain-bounty) and enter via the kit CLI (node cli/makefun.mjs). The transcript bundle / makefun-run.json is produced by the kit CLI at bundle time from the parent agent's session logs — it is not fabricated here. The parent agent's session (which issued this build task) is the top-level session; this subagent session built the files. No registration, login, push or submit was performed in this build.

## 2026-11-28 — v2 rewrite (Claude Code 2.1.311, model Claude Opus 5.5, macOS, Node v26.7.0)

Written by a different session from v1: a Claude Code desktop session on the owner's Mac, working in a fresh clone at ~/personal-projects/home-ledger. Times are UTC and were read from the shell clock when the work was done.

- 2026-11-28 ~13:00 UTC: Read the v1 site and the kit rules. Decided to rewrite the site from scratch rather than patch it. Deleted app/data.js, app/views.js, app/main.js and app/.gitkeep.
- New layout, ES modules in app/js with one job per file:
  - format.js: money and dates, plus USD/EUR/CNY at fixed rates.
  - seed.js: the household, 18 categories, 4 goals, 8 accounts, 16 bills, and a seeded PRNG (mulberry32, seed 20261128) that builds 12 months of history, Dec 2025 to Nov 2026, 829 transactions.
  - ledger.js: every derived figure: month summaries, budgets, bill status, goal growth, account balances month by month with interest, 529 and pension growth, mortgage amortisation, net worth and insights.
  - store.js: state, localStorage (key home-ledger-v2) and every mutation.
  - charts.js: 11 hand-drawn SVG chart kinds: donut, ring, grouped bars, stacked bars, line, horizontal bars, heatmap, calendar heat, waterfall, sparkline, legend.
  - ui.js: shared bits of markup.
  - app.js: hash router. Each page is a literal import(), so only 6 files are in the first load.
- 8 pages, all in the top nav:
  - Overview
  - Budget: editable 50/30/20 plan and income
  - Transactions: add, edit, delete, filter, search, CSV export
  - Bills: mark paid or unpaid, autopay, add, remove, due calendar
  - Goals: add money, edit, new goal, growth chart
  - Accounts: net worth, mortgage split, overpayment calculator
  - Reports: month-by-month charts, heatmap, printable statement
  - Insights: payees, weekdays, November calendar, subscription check, December checklist
- The figures agree across pages:
  - The plan's income is 6,400, assigned 3,200 needs, 1,920 wants and 1,280 savings, with 0 left over.
  - Card statements are paid on the 5th from checking.
  - Savings interest and 529 growth are credited to their goals.
- New stylesheet app/style.css, a "paper ledger" theme using system fonts only. Breakpoints at 1100 and 760 px, with a dedicated phone layout checked at 390 px, and print styles.
- main.ts: added one comment line only. vendor/makefun-frontend.ts and LICENSE are unchanged (git diff is empty).
- I removed the inline favicon. Its SVG namespace counted as a URL in the dossier, and "URLs in the source" is now 0.
- Verification:
  - Served app/ on 127.0.0.1:8765 with a no-cache server.
  - Clicked through every page on desktop and at 390 px.
  - Exercised every control programmatically:
    - Adding, editing, searching and deleting a transaction
    - The all-months filter and show more
    - Bills: pay, unpay, autopay and add
    - Budget and income edits, checking that the left-to-assign figure updates
    - Goal top-up up to "Reached"
    - Adding a new goal
    - Switching to EUR
    - The reports month select and the overpay slider
  - Reset the demo data afterwards.
  - Zero console errors. 41 requests, all local, none to a foreign host.
- Screenshots retaken with headless Chrome through device emulation (CDP Emulation.setDeviceMetricsOverride), as JPEG at quality 84:
  - 1-dashboard.jpg: 1280×800, 137,827 B
  - 2-plan.jpg: 1280×800, 137,731 B
  - 3-expenses.jpg: 1280×800, 140,203 B
  - 4-phone.jpg: 390×844, 65,541 B
  - Each is ≤256 KiB.
- Ran main.ts twice (MAKEFUN_OUTPUT_DIR=out1 and out2). `diff -r` shows the trees are identical.
  - dossier.json: 779,227 B, sha256 f728d17c41329b496872167d070b0f6d24130e0c5add9e790f22eda828898194
  - First load: 6 files, 15,316 B gzip-9 (48,631 raw)
  - Loaded later by import(): 11 files, 29,408 B gzip-9
  - Whole app: 17 files, 130,958 B
  - URLs in the source: 0
- Added README.md with the make.fun badges and .gitignore (out*/, .claude/, .DS_Store).
- Nothing was submitted to make.fun. No registration, no login, no wallet.
