// Goals: what the household is saving for, how far along each goal is, when
// it will be reached at today's pace, and controls to top up or re-plan it.

import { money, pct, esc, monthLabel, fromDisplay, toDisplay } from '../format.js';
import { THIS_MONTH } from '../seed.js';
import { goalProjection, goalHistory, planTotals, MONTHS, monthSummary } from '../ledger.js';
import { ring, stackedBars, legend } from '../charts.js';
import { pageHead, card, stat, formData, flash } from '../ui.js';
import { contribute, updateGoal, addGoal } from '../store.js';

const W = { whole: true };

function monthsBetween(a, b) {
  return (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + (+b.slice(5) - +a.slice(5));
}

function goalCard(state, g) {
  const p = goalProjection(state, g);
  const left = g.by ? monthsBetween(THIS_MONTH, g.by) : 0;
  const needed = left > 0 ? p.need / left : p.need;
  let verdict;
  if (p.done) verdict = '<span class="chip paid">Reached 🎉</span>';
  else if (!p.finish) verdict = '<span class="chip overdue">No monthly amount set</span>';
  else if (p.onTrack) verdict = '<span class="chip paid">On track — ' + monthLabel(p.finish, true) + '</span>';
  else verdict = '<span class="chip due">Behind — needs ' + money(needed, W) + '/mo for ' + monthLabel(g.by, true) + '</span>';
  return '<article class="goal">' +
    '<div class="goal-top">' + ring(p.share, g.color, 92, g.name + ' ' + pct(p.share)) +
    '<div><h3>' + esc(g.name) + '</h3><p class="why">' + esc(g.why) + '</p>' + verdict + '</div></div>' +
    '<dl class="goal-nums"><div><dt>Saved</dt><dd>' + money(p.saved, W) + '</dd></div><div><dt>Target</dt><dd>' + money(g.target, W) + '</dd></div><div><dt>To go</dt><dd>' + money(p.need, W) + '</dd></div><div><dt>Target date</dt><dd>' + (g.by ? monthLabel(g.by, true) : '—') + '</dd></div></dl>' +
    '<form class="goal-ctl" data-goal="' + g.id + '">' +
    '<label class="fld"><span>Add money now</span><span class="inl"><input name="add" type="number" min="0.01" step="0.01" inputmode="decimal" placeholder="' + toDisplay(100).toFixed(0) + '"><button class="btn sm" type="submit">Add</button></span></label>' +
    '<label class="fld"><span>Monthly</span><input name="monthly" type="number" min="0" step="1" value="' + toDisplay(g.monthly).toFixed(0) + '" data-edit="monthly"></label>' +
    '<label class="fld"><span>Target</span><input name="target" type="number" min="1" step="1" value="' + toDisplay(g.target).toFixed(0) + '" data-edit="target"></label>' +
    '</form></article>';
}

export function render(state) {
  const plan = planTotals(state);
  const projections = state.goals.map((g) => goalProjection(state, g));
  const saved = projections.reduce((s, p) => s + p.saved, 0);
  const target = state.goals.reduce((s, g) => s + g.target, 0);
  const onTrack = projections.filter((p) => p.onTrack).length;
  const ef = state.goals.find((g) => g.id === 'emergency');
  const essentials = monthSummary(state, MONTHS[MONTHS.length - 2]).needs;
  const efMonths = ef ? goalProjection(state, ef).saved / essentials : 0;

  const stats = '<div class="stats">' +
    stat('Saved toward goals', money(saved, W), pct(saved / target) + ' of ' + money(target, W) + ' across ' + state.goals.length + ' goals', 'tone-save') +
    stat('Paid in each month', money(plan.savings, W), pct(plan.savings / plan.income) + ' of take-home · on the 2nd') +
    stat('Goals on track', onTrack + ' of ' + state.goals.length, 'At today\'s monthly amounts') +
    stat('Emergency cover', efMonths.toFixed(1) + ' months', 'of essential spending (' + money(essentials, W) + '/mo) · aim for 6') +
    '</div>';

  const hist = state.goals.map((g) => goalHistory(state, g));
  const chart = card('Savings growth, Dec 2025 – Nov 2026', stackedBars(MONTHS.map((m) => monthLabel(m)), state.goals.map((g, i) => ({ name: g.name, color: g.color, values: hist[i] })), { h: 250 }) +
    legend(state.goals.map((g) => ({ label: g.name, color: g.color }))), { cls: 'span-8', note: money(hist.reduce((s, h) => s + h[h.length - 1] - h[0], 0), W) + ' added this year' });

  const order = card('Which goal comes first', '<ol class="steps">' +
    '<li><b>One month\'s buffer in checking.</b> Bills clear without stress; the Rowans keep about ' + money(plan.income, W) + '.</li>' +
    '<li><b>Emergency fund: 3, then 6 months of essentials.</b> Kept in high-yield savings, never invested.</li>' +
    '<li><b>Clear card balances in full each month.</b> 20%+ interest beats any return; the Lumen card is paid on the 5th.</li>' +
    '<li><b>Sinking funds for known costs.</b> Holidays and the next car, so they never land on a card.</li>' +
    '<li><b>Long-term: pensions and college.</b> Invested; time does the heavy lifting.</li></ol>', { cls: 'span-4' });

  const add = card('Start a new goal', '<form id="new-goal" class="stack">' +
    '<label class="fld"><span>Goal</span><input name="name" required maxlength="40" placeholder="e.g. New sofa"></label>' +
    '<label class="fld"><span>Why it matters</span><input name="why" maxlength="120" placeholder="One line to keep you going"></label>' +
    '<div class="row2"><label class="fld"><span>Target</span><input name="target" type="number" min="1" step="1" required></label>' +
    '<label class="fld"><span>Monthly</span><input name="monthly" type="number" min="0" step="1" value="0"></label></div>' +
    '<label class="fld"><span>Reach by</span><input name="by" type="month" min="2026-12" value="2027-12"></label>' +
    '<button class="btn" type="submit">+ Add goal</button></form>', { cls: 'span-4' });

  return pageHead('Goals', 'Saving with a purpose: ' + state.goals.length + ' goals, paid first on the 2nd of every month.') +
    stats + '<div class="goals">' + state.goals.map((g) => goalCard(state, g)).join('') + '</div>' +
    '<div class="grid">' + chart + order + '</div><div class="grid">' + add.replace('span-4', 'span-12 narrow') + '</div>';
}

export function bind(root) {
  root.querySelectorAll('form.goal-ctl').forEach((fm) => {
    const id = fm.dataset.goal;
    fm.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = Number(fm.add.value);
      if (!(v > 0)) return flash(root, 'Enter an amount to add.');
      contribute(id, fromDisplay(v));
    });
    fm.querySelectorAll('[data-edit]').forEach((el) => el.addEventListener('change', () => updateGoal(id, { [el.dataset.edit]: fromDisplay(el.value) })));
  });
  const ng = root.querySelector('#new-goal');
  ng.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = formData(ng);
    d.target = fromDisplay(d.target);
    d.monthly = fromDisplay(d.monthly || 0);
    if (!addGoal(d)) flash(root, 'Give the goal a name and a target.');
  });
}
