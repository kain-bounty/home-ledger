// Overview: this month at a glance — income, spending, saving, net worth,
// spending pace, the 50/30/20 split, budget health, bills and recent activity.

import { money, pct, shortDate, monthLabel, esc } from '../format.js';
import { TODAY, THIS_MONTH, HOUSEHOLD } from '../seed.js';
import { monthSummary, yearSummaries, budgetRows, planTotals, dailyCumulative, monthDays, billsThisMonth, accountHistory, netWorth, goalProjection, catById, MONTHS } from '../ledger.js';
import { donut, lineChart, sparkline, legend } from '../charts.js';
import { pageHead, card, stat, bar, chip, dot, signed } from '../ui.js';

export function render(state) {
  const m = monthSummary(state, THIS_MONTH);
  const plan = planTotals(state);
  const budgetTotal = plan.needs + plan.wants;
  const day = Number(TODAY.slice(8));
  const days = monthDays(THIS_MONTH);
  const hist = accountHistory(state);
  const worth = hist.series.map(netWorth);
  const ys = yearSummaries(state);
  const prev = ys[ys.length - 2];

  const stats =
    '<div class="stats">' +
    stat('Take-home this month', money(m.income), 'Plan ' + money(plan.income, { whole: true }) + ' · 2 salaries + freelance', 'tone-in') +
    stat('Spent so far', money(m.spent), bar(m.spent / budgetTotal, m.spent > budgetTotal ? '#c8553d' : '#173b35') + pct(m.spent / budgetTotal) + ' of ' + money(budgetTotal, { whole: true }) + ' budget · ' + (days - day) + ' days left', 'tone-out') +
    stat('Saved into goals', money(m.saved), pct(m.rate, 1) + ' of income · target 20%', 'tone-save') +
    stat('Net worth', money(worth[worth.length - 1], { whole: true }), sparkline(worth, '#2f7d5b') + '<span>' + money(worth[worth.length - 1] - worth[0], { whole: true, plus: true }) + ' in 12 months</span>', 'tone-worth') +
    '</div>';

  const cum = dailyCumulative(state, THIS_MONTH);
  const prevCum = dailyCumulative(state, MONTHS[MONTHS.length - 2]);
  const labels = cum.map((_, i) => String(i + 1));
  const pace = cum.map((_, i) => (budgetTotal * (i + 1)) / days);
  const paceChart = lineChart(labels, [
    { name: 'Budget pace', color: '#9aa79f', values: pace, dash: true },
    { name: monthLabel(MONTHS[MONTHS.length - 2]) + ' spending', color: '#d9b77a', values: prevCum.slice(0, days), dash: true },
    { name: 'November spending', color: '#173b35', values: cum.map((v, i) => (i < day ? v : null)), area: true },
  ], { h: 205, every: 3, dots: false });
  const paceNote = cum[day - 1] <= pace[day - 1] ? money(pace[day - 1] - cum[day - 1], { whole: true }) + ' under pace' : money(cum[day - 1] - pace[day - 1], { whole: true }) + ' over pace';

  const split = [
    { label: 'Needs ' + money(m.needs, { whole: true }), value: m.needs, color: '#1f4e5f' },
    { label: 'Wants ' + money(m.wants, { whole: true }), value: m.wants, color: '#c8553d' },
    { label: 'Savings ' + money(m.saved, { whole: true }), value: m.saved, color: '#e0a422' },
    { label: 'Not yet used ' + money(Math.max(0, m.income - m.spent - m.saved), { whole: true }), value: Math.max(0, m.income - m.spent - m.saved), color: '#d8d2c4' },
  ];
  const share = (v) => (m.income ? Math.round((v / m.income) * 100) : 0);
  const splitCard = card('50 / 30 / 20 split',
    '<div class="split">' + donut(split, { size: 172, top: share(m.needs + m.wants + m.saved) + '%', bottom: 'of income used' }) + legend(split) + '</div>' +
    '<p class="hint">This month: <b>' + share(m.needs) + ' / ' + share(m.wants) + ' / ' + share(m.saved) + '</b> needs / wants / saved. Target is 50 / 30 / 20.</p>', { cls: 'span-4' });

  const rows = budgetRows(state).sort((a, b) => b.use - a.use).slice(0, 7);
  const health = card('Budget health', '<ul class="rows">' + rows.map((r) =>
    '<li><span class="rl">' + dot(r.color) + esc(r.name) + '</span>' + bar(r.use, r.use > 1 ? '#c8553d' : r.color, r.use > 1) + '<span class="rv">' + money(r.spent, { whole: true }) + ' <em>/ ' + money(r.budget, { whole: true }) + '</em></span></li>').join('') + '</ul>',
    { cls: 'span-4', action: '<a class="more" href="#/budget">All 18 →</a>' });

  const bills = billsThisMonth(state).filter((b) => b.status !== 'paid').slice(0, 3);
  const paidCount = billsThisMonth(state).filter((b) => b.status === 'paid').length;
  const goals = state.goals.slice(0, 3).map((g) => ({ g, p: goalProjection(state, g) }));
  const billsCard = card('Bills & goals',
    '<ul class="mini">' + bills.map((b) => '<li><span>' + chip(b.status) + ' ' + esc(b.bill.name) + '<small>' + shortDate(b.due) + '</small></span><b>' + money(b.amount) + '</b></li>').join('') +
    '<li class="ok"><span>' + chip('paid') + ' ' + paidCount + ' bills paid this month</span><a href="#/bills">Bills →</a></li></ul>' +
    '<ul class="rows goals-mini">' + goals.map(({ g, p }) => '<li><span class="rl">' + dot(g.color) + esc(g.name) + '</span>' + bar(p.share, g.color) + '<span class="rv">' + pct(p.share) + '</span></li>').join('') + '</ul>',
    { cls: 'span-4' });

  const recent = state.txns.filter((t) => t.date <= TODAY).slice(-7).reverse();
  const recentCard = card('Recent activity', '<table class="tbl compact"><tbody>' + recent.map((t) =>
    '<tr><td class="d">' + shortDate(t.date) + '</td><td>' + esc(t.payee) + '<small>' + esc(t.type === 'expense' ? catById[t.cat].name : t.type === 'income' ? 'Income' : t.type === 'payment' ? 'Card payment' : 'Savings transfer') + '</small></td><td class="r">' + signed(t.amount, t.type) + '</td></tr>').join('') + '</tbody></table>',
    { cls: 'span-4', action: '<a class="more" href="#/transactions">All ' + state.txns.length + ' →</a>' });

  const vsPrev = m.spent - prev.spent;
  return (
    pageHead('November 2026', esc(HOUSEHOLD.members) + ' · as of Saturday 28 Nov · spending is ' + money(Math.abs(vsPrev), { whole: true }) + (vsPrev > 0 ? ' above' : ' below') + ' all of October',
      '<a class="btn" href="#/transactions?add">+ Add expense</a>') +
    stats +
    '<div class="grid">' +
    card('Spending pace', paceChart + legend([{ label: 'November', color: '#173b35' }, { label: 'October', color: '#d9b77a' }, { label: 'Even pace to budget', color: '#9aa79f' }]), { cls: 'span-8', note: paceNote }) +
    splitCard + health + billsCard + recentCard +
    '</div>'
  );
}
