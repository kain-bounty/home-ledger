// Reports: the twelve months side by side — income vs spending, cash flow for
// any month, savings rate, the 50/30/20 split per month, a category heatmap
// and a printable monthly statement.

import { money, pct, monthLabel, esc } from '../format.js';
import { CATEGORIES, THIS_MONTH } from '../seed.js';
import { yearSummaries, yearTotals, plannedIncome, MONTHS } from '../ledger.js';
import { groupedBars, waterfall, lineChart, stackedBars, heatmap, legend } from '../charts.js';
import { pageHead, card, stat } from '../ui.js';

const W = { whole: true };
let flowMonth = THIS_MONTH;

export function render(state) {
  const ys = yearSummaries(state);
  const yt = yearTotals(state);
  const labels = MONTHS.map((m) => monthLabel(m));
  const fm = ys.find((m) => m.ym === flowMonth) || ys[ys.length - 1];
  const best = ys.slice().sort((a, b) => b.rate - a.rate)[0];
  const priciest = ys.slice().sort((a, b) => b.spent - a.spent)[0];

  const stats = '<div class="stats">' +
    stat('Income, 12 months', money(yt.income, W), 'Avg ' + money(yt.income / 12, W) + ' a month', 'tone-in') +
    stat('Spending, 12 months', money(yt.spent, W), 'Avg ' + money(yt.spent / 12, W) + ' · peak ' + monthLabel(priciest.ym) + ' ' + money(priciest.spent, W), 'tone-out') +
    stat('Saved into goals', money(yt.saved, W), pct(yt.rate, 1) + ' savings rate · best ' + monthLabel(best.ym) + ' ' + pct(best.rate), 'tone-save') +
    stat('Kept in checking', money(yt.income - yt.spent - yt.saved, W), 'Income not spent or moved to goals') +
    '</div>';

  const bars = card('Income vs spending by month', groupedBars(labels, [
    { name: 'Income', color: '#2f7d5b', values: ys.map((m) => m.income) },
    { name: 'Spending', color: '#c8553d', values: ys.map((m) => m.spent) },
    { name: 'Saved', color: '#e0a422', values: ys.map((m) => m.saved) },
  ], { h: 250, highlight: MONTHS.indexOf(flowMonth) }) + legend([{ label: 'Income', color: '#2f7d5b' }, { label: 'Spending', color: '#c8553d' }, { label: 'Saved', color: '#e0a422' }]), { cls: 'span-7' });

  const flow = card('Cash flow — ' + monthLabel(fm.ym, true), waterfall([
    { label: 'Income', value: fm.income, color: '#2f7d5b' },
    { label: 'Needs', value: fm.needs, color: '#1f4e5f' },
    { label: 'Wants', value: fm.wants, color: '#c8553d' },
    { label: 'Saved', value: fm.saved, color: '#e0a422' },
  ], { w: 440, h: 250 }), { cls: 'span-5', action: '<select id="flow-month" aria-label="Month for cash flow">' + MONTHS.slice().reverse().map((m) => '<option value="' + m + '"' + (m === fm.ym ? ' selected' : '') + '>' + monthLabel(m, true) + '</option>').join('') + '</select>' });

  const rate = card('Savings rate', lineChart(labels, [{ name: 'Savings rate', color: '#e0a422', values: ys.map((m) => m.rate * 100), area: true }], { h: 200, fmt: (v) => Math.round(v) + '%', min: 0, max: 30, ref: { value: 20, label: '20% target' } }), { cls: 'span-6' });

  const split = card('Needs, wants and savings each month', stackedBars(labels, [
    { name: 'Needs', color: '#1f4e5f', values: ys.map((m) => m.needs) },
    { name: 'Wants', color: '#c8553d', values: ys.map((m) => m.wants) },
    { name: 'Saved', color: '#e0a422', values: ys.map((m) => m.saved) },
  ], { h: 200, line: { value: plannedIncome(state), label: 'Planned income ' + money(plannedIncome(state), W) } }), { cls: 'span-6' });

  const cats = CATEGORIES.filter((c) => c.id !== 'housing');
  const heat = card('Category heatmap — spend vs budget', heatmap(cats.map((c) => c.name), labels, cats.map((c) => ys.map((m) => m.byCat[c.id] || 0)), { budgets: cats.map((c) => state.budgets[c.id] || 1), cell: 21, labelW: 160 }) +
    '<p class="legend-line heat-key"><i class="h1"></i>under 60% <i class="h2"></i>60–90% <i class="h3"></i>on budget <i class="h4"></i>up to 50% over <i class="h5"></i>more than 50% over</p>', { cls: 'span-12', note: 'Mortgage left out: it never changes' });

  const rows = ys.map((m) => '<tr><td>' + monthLabel(m.ym, true) + '</td><td class="r">' + money(m.income, W) + '</td><td class="r">' + money(m.needs, W) + '</td><td class="r">' + money(m.wants, W) + '</td><td class="r">' + money(m.saved, W) + '</td><td class="r ' + (m.left < 0 ? 'neg' : 'pos') + '">' + money(m.left, W) + '</td><td class="r">' + pct(m.rate) + '</td></tr>').join('');
  const statement = card('Monthly statement', '<div class="scroll"><table class="tbl"><thead><tr><th>Month</th><th class="r">Income</th><th class="r">Needs</th><th class="r">Wants</th><th class="r">Saved</th><th class="r">Kept</th><th class="r">Rate</th></tr></thead><tbody>' + rows +
    '<tr class="sum"><td>12 months</td><td class="r">' + money(yt.income, W) + '</td><td class="r">' + money(yt.needs, W) + '</td><td class="r">' + money(yt.wants, W) + '</td><td class="r">' + money(yt.saved, W) + '</td><td class="r">' + money(yt.income - yt.spent - yt.saved, W) + '</td><td class="r">' + pct(yt.rate, 1) + '</td></tr></tbody></table></div>',
    { cls: 'span-12', action: '<button class="btn ghost sm" id="print">Print report</button>' });

  return pageHead('Reports', 'Twelve months of the Rowan household, December 2025 to November 2026 — ' + esc(String(state.txns.length)) + ' transactions summed.') +
    stats + '<div class="grid">' + bars + flow + rate + split + heat + statement + '</div>';
}

export function bind(root, state) {
  root.querySelector('#flow-month').addEventListener('change', (e) => {
    flowMonth = e.target.value;
    root.innerHTML = render(state);
    bind(root, state);
  });
  root.querySelector('#print').addEventListener('click', () => window.print());
}
