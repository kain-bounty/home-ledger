// Insights: observations drawn from the ledger, the biggest payees, spending
// by weekday and by day of the month, a subscription check and a checklist
// for the month ahead.

import { money, esc, monthLabel } from '../format.js';
import { THIS_MONTH, TODAY } from '../seed.js';
import { insights, topMerchants, weekdaySpend, dailySpend, monthSummary, billMonthAmount, catById, inMonth, MONTHS } from '../ledger.js';
import { hbars, groupedBars, calendarHeat } from '../charts.js';
import { pageHead, card, dot } from '../ui.js';
import { removeBill } from '../store.js';

const W = { whole: true };
const ICON = { warn: '!', good: '✓', info: 'i' };

export function render(state) {
  const tips = insights(state);
  const tipCards = '<div class="tips">' + tips.map((t) => '<article class="tip ' + t.tone + '"><span class="tip-i" aria-hidden="true">' + ICON[t.tone] + '</span><div><h3>' + esc(t.title) + '</h3><p>' + esc(t.text) + '</p></div></article>').join('') + '</div>';

  const merchants = topMerchants(state, MONTHS, 10, 'housing');
  const mCard = card('Where the money goes — top 10 payees', hbars(merchants.map((m) => ({ label: m.payee, value: m.total, color: catById[m.cat].color })), { w: 560, labelW: 200, row: 27 }) +
    '<p class="hint">12 months, mortgage left out. ' + esc(merchants[1].payee) + ': ' + merchants[1].count + ' visits, ' + money(merchants[1].total / merchants[1].count) + ' each on average.</p>', { cls: 'span-7' });

  const wd = weekdaySpend(state);
  const order = [1, 2, 3, 4, 5, 6, 0];
  const top = order.reduce((a, b) => (wd[b] > wd[a] ? b : a), 1);
  const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const wCard = card('Everyday spending by weekday', groupedBars(order.map((i) => names[i].slice(0, 3)), [{ name: 'Average per week', color: '#1f4e5f', values: order.map((i) => wd[i]) }], { w: 420, h: 220, highlight: order.indexOf(top) }) +
    '<p class="hint">' + names[top] + 's cost the most: ' + money(wd[top]) + ' on an average week (bills left out).</p>', { cls: 'span-5' });

  const days = dailySpend(state, THIS_MONTH);
  const first = new Date(THIS_MONTH + '-01T12:00:00Z').getUTCDay();
  const today = Number(TODAY.slice(8));
  const busiest = days.indexOf(Math.max(...days));
  const cCard = card('November, day by day', calendarHeat(first, days, { w: 320, today }) +
    '<p class="hint">Darker = more spent. Biggest day: Nov ' + (busiest + 1) + ', ' + money(days[busiest]) + '.</p>', { cls: 'span-4' });

  const subs = state.bills.filter((b) => b.cat === 'subs' || b.cat === 'hobbies');
  const sCard = card('Subscription check', '<ul class="subs">' + subs.map((b) => '<li><span>' + dot(catById[b.cat].color) + '<b>' + esc(b.name) + '</b><small>' + esc(b.payee) + ' · ' + money(b.amount) + '/mo</small></span><b>' + money(b.amount * 12, W) + '/yr</b><button class="ib del" data-cancel="' + b.id + '">Cancel</button></li>').join('') +
    '</ul><p class="total-line"><span>All subscriptions</span><b>' + money(subs.reduce((s, b) => s + b.amount * 12, 0), W) + ' a year</b></p>', { cls: 'span-4' });

  const lastDec = monthSummary(state, MONTHS[0]);
  const now = monthSummary(state, THIS_MONTH);
  const cardDue = inMonth(state, THIS_MONTH).filter((t) => t.acct === 'card' && t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const heating = state.bills.filter((b) => b.season).reduce((s, b) => s + billMonthAmount(b, MONTHS[0]), 0);
  const ahead = card('Checklist for December', '<ul class="check">' +
    '<li><input type="checkbox" id="c1"><label for="c1"><b>1 Dec — mortgage ' + money(1850, W) + '</b> leaves checking automatically.</label></li>' +
    '<li><input type="checkbox" id="c2"><label for="c2"><b>5 Dec — card statement ≈ ' + money(cardDue, W) + '</b>. Pay in full to avoid interest.</label></li>' +
    '<li><input type="checkbox" id="c3"><label for="c3"><b>Gifts: last December cost ' + money(lastDec.byCat.gifts, W) + '</b> against a ' + money(state.budgets.gifts || 0, W) + ' budget — set a gift list now.</label></li>' +
    '<li><input type="checkbox" id="c4"><label for="c4"><b>Heating & power ≈ ' + money(heating, W) + '</b>, up from ' + money(now.byCat.utilities, W) + ' in November.</label></li>' +
    '<li><input type="checkbox" id="c5"><label for="c5"><b>Groceries ran ' + money(lastDec.byCat.groceries, W) + '</b> last December (holiday cooking).</label></li>' +
    '</ul>', { cls: 'span-4' });

  return pageHead('Insights', 'What the last 12 months say about the Rowans\' money — and what to do about it in ' + monthLabel('2026-12', true) + '.') +
    tipCards + '<div class="grid">' + mCard + wCard + cCard + sCard + ahead + '</div>';
}

export function bind(root) {
  root.onclick = (e) => {
    const el = e.target.closest('[data-cancel]');
    if (el && confirm('Cancel this subscription? It will be removed from your recurring bills.')) removeBill(el.dataset.cancel);
  };
}
