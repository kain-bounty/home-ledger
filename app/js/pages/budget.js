// Budget plan: take-home income, the 50/30/20 targets and an editable budget
// for each of the 18 categories, compared with this month and the 12-month average.

import { money, pct, esc, fromDisplay } from '../format.js';
import { THIS_MONTH } from '../seed.js';
import { budgetRows, planTotals, monthSummary } from '../ledger.js';
import { hbars } from '../charts.js';
import { pageHead, card, stat, bar, dot, moneyInput } from '../ui.js';
import { setBudget, setIncome } from '../store.js';

const W = { whole: true };

function groupStat(label, amount, income, target, color) {
  const share = income ? amount / income : 0;
  const off = Math.round((share - target) * 100);
  return stat(label, money(amount, W), bar(share / target / 1.25, color) + pct(share) + ' of income · target ' + pct(target) + (off ? ' (' + (off > 0 ? '+' : '') + off + ' pts)' : ' ✓'));
}

function tableRows(rows, group) {
  const list = rows.filter((r) => r.group === group);
  const tb = list.reduce((s, r) => s + r.budget, 0);
  const ts = list.reduce((s, r) => s + r.spent, 0);
  return '<tr class="grp"><th colspan="6">' + (group === 'needs' ? 'Needs — the essentials' : 'Wants — the good life') + '</th></tr>' +
    list.map((r) => {
      const over = r.spent > r.budget;
      return '<tr><td>' + dot(r.color) + esc(r.name) + '</td><td class="r in">' + moneyInput('b-' + r.id, r.budget, 'aria-label="Budget for ' + esc(r.name) + '" data-cat="' + r.id + '"') + '</td>' +
        '<td class="r">' + money(r.spent) + '</td><td class="r ' + (over ? 'neg' : 'pos') + '">' + (over ? '−' + money(r.spent - r.budget) : money(r.left)) + '</td>' +
        '<td class="w">' + bar(r.use, over ? '#c8553d' : r.color, over) + '</td><td class="r muted">' + money(r.avg, W) + '</td></tr>';
    }).join('') +
    '<tr class="sum"><td>Total ' + group + '</td><td class="r">' + money(tb) + '</td><td class="r">' + money(ts) + '</td><td class="r ' + (ts > tb ? 'neg' : 'pos') + '">' + money(tb - ts) + '</td><td class="w">' + bar(tb ? ts / tb : 0, '#173b35') + '</td><td></td></tr>';
}

export function render(state) {
  const plan = planTotals(state);
  const rows = budgetRows(state);
  const m = monthSummary(state, THIS_MONTH);
  const unassigned = plan.unassigned;

  const stats = '<div class="stats five">' +
    stat('Planned take-home', money(plan.income, W), state.income.length + ' income sources · per month') +
    groupStat('Needs budget', plan.needs, plan.income, 0.5, '#1f4e5f') +
    groupStat('Wants budget', plan.wants, plan.income, 0.3, '#c8553d') +
    groupStat('Savings plan', plan.savings, plan.income, 0.2, '#e0a422') +
    stat('Left to assign', money(unassigned, W), Math.abs(unassigned) < 1 ? 'Every dollar has a job ✓' : unassigned > 0 ? 'Give it a job: a goal or a category' : 'Plan is over income — trim a category', Math.abs(unassigned) < 1 ? 'tone-save' : 'tone-out') +
    '</div>';

  const table = card('Category budgets — November', '<div class="scroll"><table class="tbl budget"><thead><tr><th>Category</th><th class="r">Budget</th><th class="r">Spent</th><th class="r">Left</th><th>Used</th><th class="r">12-mo avg</th></tr></thead><tbody>' +
    tableRows(rows, 'needs') + tableRows(rows, 'wants') + '</tbody></table></div><p class="hint">Type a new budget and press Tab or Enter — totals, the split and every page update at once.</p>',
    { cls: 'span-8', note: money(m.spent) + ' spent of ' + money(plan.needs + plan.wants) });

  const income = card('Monthly income', '<form class="stack" id="income-form">' + state.income.map((s) =>
    '<label class="fld"><span>' + esc(s.name) + '</span>' + moneyInput('i-' + s.id, s.amount, 'data-src="' + s.id + '"') + '</label>').join('') +
    '<p class="total-line"><span>Planned take-home</span><b>' + money(plan.income) + '</b></p></form>', { cls: 'span-4' });

  const savings = card('Savings — paid first', '<ul class="rows">' + state.goals.map((g) =>
    '<li><span class="rl">' + dot(g.color) + esc(g.name) + '</span><span class="rv">' + money(g.monthly) + '/mo</span></li>').join('') +
    '</ul><p class="total-line"><span>Moved on the 2nd of each month</span><b>' + money(plan.savings) + '</b></p><a class="more" href="#/goals">Change on the Goals page →</a>', { cls: 'span-4' });

  const real = card('Is each budget realistic?', hbars(rows.slice().sort((a, b) => b.avg - a.avg).map((r) => ({ label: r.name, value: r.avg, mark: r.budget, color: r.avg > r.budget * 1.05 ? '#c8553d' : r.color })), { row: 26 }) +
    '<p class="hint">Bars show the 12-month average; the tick is this month\'s budget. Red bars average more than their budget.</p>', { cls: 'span-12' });

  return pageHead('Budget plan', 'Give every dollar of take-home pay a job, using the 50 / 30 / 20 rule: needs, wants, savings.') +
    stats + '<div class="grid">' + table + '<div class="span-4 col">' + income + savings + '</div>' + real + '</div>';
}

export function bind(root) {
  root.querySelectorAll('input[data-cat]').forEach((el) => el.addEventListener('change', () => setBudget(el.dataset.cat, fromDisplay(el.value))));
  root.querySelectorAll('input[data-src]').forEach((el) => el.addEventListener('change', () => setIncome(el.dataset.src, fromDisplay(el.value))));
  root.querySelectorAll('form').forEach((f) => f.addEventListener('submit', (e) => e.preventDefault()));
}
