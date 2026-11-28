# Home Ledger

[![make.fun bounty](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/kain-bounty/home-ledger/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/kain-bounty/home-ledger/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)

A household budget site for a demo family, the Rowans. It has eight pages: Overview, Budget, Transactions, Bills, Goals, Accounts, Reports and Insights. Together they cover 12 months of history (829 transactions), a 50/30/20 plan, bills, savings goals, net worth and the mortgage. All charts are hand-drawn SVG.

The site is plain static files in `app/`, written as ES modules with no build step and no network requests. Data stays in the browser (localStorage).

```bash
python3 -m http.server -d app 8000   # then open http://localhost:8000
```

Build the entry: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`. Changes are logged in [BUILD_LOG.md](BUILD_LOG.md).
