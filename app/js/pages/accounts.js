// Accounts: every balance the household holds or owes, net worth over the
// year, the mortgage's interest vs principal, and an overpayment calculator.

import { money, pct, esc, monthLabel, addMonths, fromDisplay, toDisplay } from '../format.js';
import { ACCOUNTS, THIS_MONTH } from '../seed.js';
import { accountHistory, netWorth, assetsAndDebts, MONTHS, inMonth } from '../ledger.js';
import { lineChart, stackedBars, sparkline, legend } from '../charts.js';
import { pageHead, card, stat } from '../ui.js';

const W = { whole: true };
const KIND = { cash: 'Cash', credit: 'Credit card', invest: 'Investments', property: 'Property', loan: 'Loan' };
let extra = 200;

function payoff(balance, payment, rate = 0.054) {
  const r = rate / 12;
  if (payment <= balance * r) return { months: Infinity, interest: Infinity };
  const n = Math.ceil(-Math.log(1 - (r * balance) / payment) / Math.log(1 + r));
  let b = balance;
  let interest = 0;
  for (let i = 0; i < n; i++) {
    const int = b * r;
    interest += int;
    b = b + int - payment;
  }
  return { months: n, interest };
}

function calc(balance) {
  const base = payoff(balance, 1850);
  const fast = payoff(balance, 1850 + extra);
  const saved = base.interest - fast.interest;
  return '<div class="calc-out"><div><span>Mortgage-free</span><b>' + monthLabel(addMonths(THIS_MONTH, fast.months), true) + '</b><small>instead of ' + monthLabel(addMonths(THIS_MONTH, base.months), true) + '</small></div>' +
    '<div><span>Years sooner</span><b>' + ((base.months - fast.months) / 12).toFixed(1) + '</b><small>' + (base.months - fast.months) + ' fewer payments</small></div>' +
    '<div><span>Interest saved</span><b class="pos">' + money(saved, W) + '</b><small>of ' + money(base.interest, W) + ' still to pay</small></div></div>';
}

export function render(state) {
  const h = accountHistory(state);
  const now = h.now;
  const openAD = assetsAndDebts(Object.fromEntries(ACCOUNTS.map((a) => [a.id, a.open])));
  const worth = h.series.map(netWorth);
  const ad = assetsAndDebts(now);
  const cash = now.checking + now.savings;
  const cardSpend = inMonth(state, THIS_MONTH).filter((t) => t.acct === 'card' && t.type === 'expense').reduce((s, t) => s + t.amount, 0);

  const stats = '<div class="stats">' +
    stat('Net worth', money(worth[worth.length - 1], W), money(worth[worth.length - 1] - worth[0], { whole: true, plus: true }) + ' since Dec 2025', 'tone-worth') +
    stat('Assets', money(ad.assets, W), 'Home, pensions, savings, car, cash') +
    stat('Debts', money(ad.debts, W), 'Mortgage + this month\'s card balance', 'tone-out') +
    stat('Cash you can reach', money(cash, W), (cash / (state.income.reduce((s, i) => s + i.amount, 0) || 1)).toFixed(1) + ' months of take-home') +
    '</div>';

  const rows = ACCOUNTS.map((a) => {
    const vals = h.series.map((s) => s[a.id]);
    const change = now[a.id] - (a.open);
    return '<tr><td><b>' + esc(a.name) + '</b><small>' + esc(a.inst) + '</small></td><td class="muted">' + KIND[a.kind] + '</td>' +
      '<td>' + sparkline(vals.map(Math.abs), now[a.id] < 0 ? '#c8553d' : '#2f7d5b', { w: 96, h: 26 }) + '</td>' +
      '<td class="r ' + (change >= 0 ? 'pos' : 'neg') + '">' + money(change, { whole: true, plus: true }) + '</td>' +
      '<td class="r"><b class="' + (now[a.id] < 0 ? 'neg' : '') + '">' + money(now[a.id], W) + '</b></td></tr>';
  }).join('');
  const table = card('All accounts', '<div class="scroll"><table class="tbl"><thead><tr><th>Account</th><th>Type</th><th>12 months</th><th class="r">Change</th><th class="r">Balance</th></tr></thead><tbody>' + rows +
    '<tr class="sum"><td>Net worth</td><td></td><td></td><td class="r">' + money(worth[worth.length - 1] - worth[0], { whole: true, plus: true }) + '</td><td class="r">' + money(worth[worth.length - 1], W) + '</td></tr></tbody></table></div>' +
    '<p class="hint">Lumen card: ' + money(cardSpend) + ' spent in November, paid in full from checking on 5 Dec. Home and car are estimates; pensions grow ~6% a year plus ' + money(820, W) + '/mo from payroll.</p>', { cls: 'span-7' });

  const trend = card('Net worth over the year', lineChart(MONTHS.map((m) => monthLabel(m)), [{ name: 'Net worth', color: '#2f7d5b', values: worth, area: true }], { w: 460, h: 250, min: Math.floor(worth[0] / 10000) * 10000 - 10000, max: Math.ceil(worth[worth.length - 1] / 10000) * 10000 + 10000 }) +
    '<p class="hint">Assets grew ' + money(ad.assets - openAD.assets, { whole: true, plus: true }) + ' since 1 Dec 2025; debts fell by ' + money(openAD.debts - ad.debts, W) + '.</p>', { cls: 'span-5' });

  const paid = h.mortgage.reduce((s, m) => ({ i: s.i + m.interest, p: s.p + m.principal }), { i: 0, p: 0 });
  const mort = card('Mortgage: where each payment goes', stackedBars(MONTHS.map((m) => monthLabel(m)), [
    { name: 'Principal', color: '#1f4e5f', values: h.mortgage.map((m) => m.principal) },
    { name: 'Interest', color: '#e0a422', values: h.mortgage.map((m) => m.interest) },
  ], { h: 200 }) + legend([{ label: 'Principal ' + money(paid.p, W), color: '#1f4e5f' }, { label: 'Interest ' + money(paid.i, W), color: '#e0a422' }]) +
    '<p class="hint">' + pct(paid.i / (paid.i + paid.p)) + ' of this year\'s ' + money(paid.i + paid.p, W) + ' in payments was interest. Balance now ' + money(-now.mortgage, W) + ' at 5.4% fixed.</p>', { cls: 'span-7' });

  const tool = card('Overpay the mortgage?', '<form id="overpay" class="stack"><label class="fld"><span>Extra each month</span><input type="range" name="x" min="0" max="1000" step="25" value="' + extra + '"><output>' + money(extra, W) + '</output></label>' +
    '<label class="fld"><span>Or type an amount (' + money(0).replace(/[0-9.,]/g, '') + ')</span><input type="number" name="n" min="0" step="25" value="' + Math.round(toDisplay(extra)) + '"></label></form>' +
    '<div id="calc">' + calc(-now.mortgage) + '</div><p class="hint">Uses the current balance, 5.4% interest and the ' + money(1850, W) + ' monthly payment. Check your lender\'s overpayment limit first.</p>', { cls: 'span-5' });

  return pageHead('Accounts & net worth', 'Everything the Rowans own and owe — ' + ACCOUNTS.length + ' accounts, updated from every transaction.') +
    stats + '<div class="grid">' + table + trend + mort + tool + '</div>';
}

export function bind(root, state) {
  const fm = root.querySelector('#overpay');
  const update = (usd) => {
    extra = Math.max(0, Math.min(5000, usd));
    const bal = -accountHistory(state).now.mortgage;
    root.querySelector('#calc').innerHTML = calc(bal);
    fm.querySelector('output').textContent = money(extra, W);
  };
  fm.x.addEventListener('input', () => { update(Number(fm.x.value)); fm.n.value = Math.round(toDisplay(extra)); });
  fm.n.addEventListener('input', () => { update(fromDisplay(fm.n.value || 0)); fm.x.value = Math.min(1000, extra); });
  fm.addEventListener('submit', (e) => e.preventDefault());
}
