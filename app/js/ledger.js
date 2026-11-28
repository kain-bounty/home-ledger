// Ledger arithmetic: every figure the pages show is computed here from the
// transactions in the store, so totals on every page agree with each other.

import { CATEGORIES, ACCOUNTS, TODAY, THIS_MONTH, monthList } from './seed.js';
import { daysBetween, addMonths, round2, money } from './format.js';

export const MONTHS = monthList();
export const catById = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

export function catName(id) {
  return catById[id] ? catById[id].name : 'Other';
}

export function inMonth(state, ym) {
  return state.txns.filter((t) => t.date.startsWith(ym));
}

const sum = (list, f = (t) => t.amount) => round2(list.reduce((s, t) => s + f(t), 0));

/** Income, spending, saving and the split by category for one month. */
export function monthSummary(state, ym) {
  const list = inMonth(state, ym);
  const expenses = list.filter((t) => t.type === 'expense');
  const byCat = {};
  for (const c of CATEGORIES) byCat[c.id] = 0;
  for (const t of expenses) byCat[t.cat] = round2((byCat[t.cat] || 0) + t.amount);
  const income = sum(list.filter((t) => t.type === 'income'));
  const spent = sum(expenses);
  const saved = sum(list.filter((t) => t.type === 'transfer'));
  const needs = round2(CATEGORIES.filter((c) => c.group === 'needs').reduce((s, c) => s + byCat[c.id], 0));
  return { ym, income, spent, saved, needs, wants: round2(spent - needs), left: round2(income - spent - saved), rate: income ? saved / income : 0, byCat, count: list.length };
}

export function yearSummaries(state) {
  return MONTHS.map((ym) => monthSummary(state, ym));
}

export function yearTotals(state) {
  const ys = yearSummaries(state);
  const t = { income: 0, spent: 0, saved: 0, needs: 0, wants: 0 };
  for (const m of ys) for (const k of Object.keys(t)) t[k] += m[k];
  for (const k of Object.keys(t)) t[k] = round2(t[k]);
  t.rate = t.income ? t.saved / t.income : 0;
  return t;
}

export function plannedIncome(state) {
  return round2(state.income.reduce((s, i) => s + Number(i.amount || 0), 0));
}

export function plannedSavings(state) {
  return round2(state.goals.reduce((s, g) => s + Number(g.monthly || 0), 0));
}

/** The plan in 50/30/20 terms: what is budgeted per group and what is unassigned. */
export function planTotals(state) {
  const income = plannedIncome(state);
  const g = { needs: 0, wants: 0 };
  for (const c of CATEGORIES) g[c.group] = round2(g[c.group] + Number(state.budgets[c.id] || 0));
  const savings = plannedSavings(state);
  return { income, needs: g.needs, wants: g.wants, savings, assigned: round2(g.needs + g.wants + savings), unassigned: round2(income - g.needs - g.wants - savings) };
}

/** Budget vs actual for every category, with a 12-month average. */
export function budgetRows(state, ym = THIS_MONTH) {
  const now = monthSummary(state, ym);
  const year = yearSummaries(state);
  return CATEGORIES.map((c) => {
    const budget = Number(state.budgets[c.id] || 0);
    const spent = now.byCat[c.id] || 0;
    const avg = round2(year.reduce((s, m) => s + (m.byCat[c.id] || 0), 0) / year.length);
    return { ...c, budget, spent, left: round2(budget - spent), use: budget ? spent / budget : spent > 0 ? 2 : 0, avg };
  });
}

export const monthDays = (ym) => new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5), 0)).getUTCDate();

/** Day-by-day cumulative spending for a month, for the pace chart. */
export function dailyCumulative(state, ym) {
  const n = monthDays(ym);
  const per = new Array(n).fill(0);
  for (const t of inMonth(state, ym)) if (t.type === 'expense') per[Number(t.date.slice(8)) - 1] += t.amount;
  let run = 0;
  return per.map((v) => (run = round2(run + v)));
}

export function dailySpend(state, ym) {
  const n = monthDays(ym);
  const per = new Array(n).fill(0);
  for (const t of inMonth(state, ym)) if (t.type === 'expense') per[Number(t.date.slice(8)) - 1] += t.amount;
  return per.map(round2);
}

/** Bill state for the current month: paid, overdue, due soon or upcoming. */
export function billStatus(state, bill) {
  const days = monthDays(THIS_MONTH);
  const due = THIS_MONTH + '-' + String(Math.min(bill.day, days)).padStart(2, '0');
  const paid = state.txns.find((t) => t.bill === bill.id && t.date.startsWith(THIS_MONTH));
  const until = daysBetween(TODAY, due);
  let status = 'upcoming';
  if (paid) status = 'paid';
  else if (until < 0) status = 'overdue';
  else if (until <= 7) status = 'due';
  return { due, paid, until, status };
}

export function billMonthAmount(bill, ym = THIS_MONTH) {
  const i = MONTHS.indexOf(ym);
  return bill.season && i >= 0 ? bill.season[i] : Number(bill.amount);
}

export function billsThisMonth(state) {
  return state.bills
    .map((b) => ({ bill: b, amount: billMonthAmount(b), ...billStatus(state, b) }))
    .sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : 0));
}

/** What a goal holds now: its start, every transfer into it and, for the
    emergency fund and the college plan, the interest or growth they earn. */
export function goalSaved(state, goal) {
  const growth = goalGrowth(state);
  const transfers = sum(state.txns.filter((t) => t.type === 'transfer' && t.goal === goal.id));
  return round2(Number(goal.start || 0) + transfers + (growth[goal.id] || 0));
}

/** Month-end balance of one goal for each of the 12 months. */
export function goalHistory(state, goal) {
  const gm = accountHistory(state).growthByMonth;
  let run = Number(goal.start || 0);
  return MONTHS.map((ym, i) => {
    run += sum(inMonth(state, ym).filter((t) => t.type === 'transfer' && t.goal === goal.id));
    return round2(run + (gm[i][goal.id] || 0));
  });
}

export function goalProjection(state, goal) {
  const saved = goalSaved(state, goal);
  const need = Math.max(0, goal.target - saved);
  const months = goal.monthly > 0 ? Math.ceil(need / goal.monthly) : Infinity;
  const done = need <= 0;
  const finish = done ? THIS_MONTH : months === Infinity ? null : addMonths(THIS_MONTH, months);
  const onTrack = done || (finish && goal.by && finish <= goal.by);
  return { saved, need, months, finish, done, onTrack, share: Math.min(1, saved / goal.target) };
}

/** Month-end balances of every account across the year. Interest on savings
    goes to the emergency fund; growth in the 529 goes to the college fund. */
export function accountHistory(state) {
  const accts = Object.fromEntries(ACCOUNTS.map((a) => [a.id, a.open]));
  const savingsGoals = new Set(state.goals.filter((g) => g.acct === 'savings').map((g) => g.id));
  const growth = { emergency: 0, college: 0 };
  const series = [];
  const mortgage = [];
  const growthByMonth = [];
  for (const ym of MONTHS) {
    for (const t of inMonth(state, ym)) {
      if (t.type === 'income') accts[t.acct] += t.amount;
      if (t.type === 'expense') accts[t.acct] -= t.amount;
      if (t.type === 'payment') { accts.checking -= t.amount; accts.card += t.amount; }
      if (t.type === 'transfer') {
        accts.checking -= t.amount;
        if (savingsGoals.has(t.goal)) accts.savings += t.amount;
        else accts.college += t.amount;
      }
    }
    const interest = round2((accts.savings * 0.041) / 12);
    accts.savings += interest;
    growth.emergency += interest;
    const g529 = round2(accts.college * 0.005);
    accts.college += g529;
    growth.college += g529;
    accts.pension = round2(accts.pension * 1.005 + 820);
    accts.home = round2(accts.home * 1.0025);
    accts.vehicle = round2(accts.vehicle * 0.99);
    const paid = sum(inMonth(state, ym).filter((t) => t.bill === 'b-mortgage'));
    const interestDue = round2((-accts.mortgage * 0.054) / 12);
    mortgage.push({ ym, interest: paid ? interestDue : 0, principal: paid ? round2(paid - interestDue) : 0 });
    accts.mortgage = round2(accts.mortgage - (paid ? interestDue : 0) + paid);
    for (const k of Object.keys(accts)) accts[k] = round2(accts[k]);
    series.push({ ym, ...accts });
    growthByMonth.push({ ym, emergency: round2(growth.emergency), college: round2(growth.college) });
  }
  return { series, mortgage, growth, growthByMonth, now: series[series.length - 1] };
}

let growthCache = null;
let growthKey = '';
function goalGrowth(state) {
  const key = state.txns.length + ':' + (state.rev || 0);
  if (growthKey !== key) { growthCache = accountHistory(state).growth; growthKey = key; }
  return growthCache;
}

export function netWorth(balances) {
  return round2(ACCOUNTS.reduce((s, a) => s + (balances[a.id] || 0), 0));
}

export function assetsAndDebts(balances) {
  let assets = 0;
  let debts = 0;
  for (const a of ACCOUNTS) {
    const v = balances[a.id] || 0;
    if (v >= 0) assets += v;
    else debts += -v;
  }
  return { assets: round2(assets), debts: round2(debts) };
}

/** Biggest payees over a set of months. */
export function topMerchants(state, months = MONTHS, n = 8, skipCat = '') {
  const set = new Set(months);
  const by = {};
  for (const t of state.txns) {
    if (t.type !== 'expense' || t.cat === skipCat || !set.has(t.date.slice(0, 7))) continue;
    const k = t.payee;
    by[k] = by[k] || { payee: k, cat: t.cat, total: 0, count: 0 };
    by[k].total += t.amount;
    by[k].count += 1;
  }
  return Object.values(by).map((m) => ({ ...m, total: round2(m.total) })).sort((a, b) => b.total - a.total).slice(0, n);
}

/** Average spend per weekday across the year (everyday spending only). */
export function weekdaySpend(state) {
  const tot = new Array(7).fill(0);
  for (const t of state.txns) {
    if (t.type !== 'expense' || t.bill) continue;
    tot[new Date(t.date + 'T12:00:00Z').getUTCDay()] += t.amount;
  }
  return tot.map((v) => round2(v / 52));
}

const W = { whole: true };

/** Plain-language observations a household can act on. */
export function insights(state) {
  const ys = yearSummaries(state);
  const now = ys[ys.length - 1];
  const prev = ys[ys.length - 2];
  const rows = budgetRows(state);
  const out = [];
  const over = rows.filter((r) => r.spent > r.budget).sort((a, b) => b.spent - b.budget - (a.spent - a.budget));
  for (const r of over.slice(0, 2)) {
    out.push({ tone: 'warn', title: r.name + ' is over budget', text: 'Spent ' + money(r.spent, W) + ' of a ' + money(r.budget, W) + ' budget this month. Your 12-month average is ' + money(r.avg, W) + ' — either trim next month or raise the budget to match real life.', cat: r.id, amount: r.spent - r.budget });
  }
  const subs = state.bills.filter((b) => b.cat === 'subs').reduce((s, b) => s + Number(b.amount), 0);
  out.push({ tone: 'info', title: 'Subscriptions cost ' + money((subs * 12), W) + ' a year', text: state.bills.filter((b) => b.cat === 'subs').length + ' services renew automatically. Review each one in the Bills page; cancelling one ' + money(16, W) + ' plan saves ' + money(192, W) + ' a year.', amount: subs * 12 });
  const yt = yearTotals(state);
  out.push({ tone: yt.rate >= 0.2 ? 'good' : 'warn', title: 'Saving ' + (yt.rate * 100).toFixed(1) + '% of take-home pay', text: 'Over 12 months you moved ' + money(yt.saved, W) + ' into goals out of ' + money(yt.income, W) + ' earned. The 50/30/20 target is 20%.', amount: yt.saved });
  const dDiff = now.byCat.dining - prev.byCat.dining;
  if (Math.abs(dDiff) > 15) out.push({ tone: dDiff > 0 ? 'warn' : 'good', title: 'Dining ' + (dDiff > 0 ? 'up' : 'down') + ' ' + money(Math.abs(dDiff), W) + ' on last month', text: 'Takeaway and cafés are the easiest place to save: two home-cooked Fridays a month is about ' + money(70, W) + '.', amount: dDiff });
  const hist = accountHistory(state).now;
  const buffer = hist.checking - plannedIncome(state);
  if (buffer > 1000) out.push({ tone: 'info', title: money(buffer, W) + ' sits idle in checking', text: 'Checking holds more than a month of take-home pay. Moving the extra to the emergency fund earns 4.1% instead of nothing.', amount: buffer });
  const util = ys.map((m) => m.byCat.utilities);
  const peak = Math.max(...util);
  out.push({ tone: 'info', title: 'Winter energy peaks at ' + money(peak, W) + '/month', text: 'Heating and power ran ' + ((peak / Math.min(...util) - 1) * 100).toFixed(0) + '% higher in the coldest month than the mildest. Budget ' + money(Math.ceil(peak / 10) * 10, W) + ' for Dec–Feb.', amount: peak });
  return out;
}
