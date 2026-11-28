// Bills: the 16 recurring bills, their status this month (paid, overdue, due
// soon, upcoming), a due-date calendar, yearly cost and a form to add one.

import { money, esc, shortDate, fromDisplay } from '../format.js';
import { TODAY, THIS_MONTH } from '../seed.js';
import { billsThisMonth, billMonthAmount, catById, monthDays, MONTHS } from '../ledger.js';
import { hbars } from '../charts.js';
import { pageHead, card, stat, chip, dot, categoryOptions, formData, flash } from '../ui.js';
import { markBillPaid, markBillUnpaid, toggleAutopay, addBill, removeBill } from '../store.js';

const W = { whole: true };

function yearly(bill) {
  return bill.season ? bill.season.reduce((s, v) => s + v, 0) : bill.amount * 12;
}

function calendar(items) {
  const first = new Date(THIS_MONTH + '-01T12:00:00Z').getUTCDay();
  const n = monthDays(THIS_MONTH);
  const today = Number(TODAY.slice(8));
  let cells = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => '<div class="cal-h">' + d + '</div>').join('');
  for (let i = 0; i < first; i++) cells += '<div class="cal-c off"></div>';
  for (let d = 1; d <= n; d++) {
    const due = items.filter((b) => Number(b.due.slice(8)) === d);
    cells += '<div class="cal-c' + (d === today ? ' now' : '') + '"><span class="cal-d">' + d + '</span>' +
      due.map((b) => '<span class="cal-b ' + b.status + '" title="' + esc(b.bill.name + ' · ' + money(b.amount)) + '">' + esc(b.bill.payee) + '</span>').join('') + '</div>';
  }
  return '<div class="calendar">' + cells + '</div>';
}

export function render(state) {
  const items = billsThisMonth(state);
  const total = items.reduce((s, b) => s + b.amount, 0);
  const paid = items.filter((b) => b.status === 'paid');
  const open = items.filter((b) => b.status !== 'paid');
  const overdue = items.filter((b) => b.status === 'overdue');
  const auto = state.bills.filter((b) => b.autopay).length;
  const year = state.bills.reduce((s, b) => s + yearly(b), 0);

  const stats = '<div class="stats">' +
    stat('Bills this month', money(total), items.length + ' bills · ' + auto + ' on autopay') +
    stat('Paid', money(paid.reduce((s, b) => s + b.paid.amount, 0)), paid.length + ' of ' + items.length + ' paid', 'tone-save') +
    stat('Still to pay', money(open.reduce((s, b) => s + b.amount, 0)), overdue.length ? '<b class="neg">' + overdue.length + ' overdue</b> · ' + (open.length - overdue.length) + ' due soon' : 'Nothing overdue ✓', overdue.length ? 'tone-out' : '') +
    stat('Bills per year', money(year, W), money(year / 12, W) + ' a month on average') +
    '</div>';

  const list = card('November bills', '<ul class="bills">' + items.map((b) => {
    const cat = catById[b.bill.cat];
    return '<li class="bill ' + b.status + '"><div class="when"><b>' + Number(b.due.slice(8)) + '</b><small>Nov</small></div>' +
      '<div class="what"><b>' + esc(b.bill.name) + '</b><small>' + dot(cat.color) + esc(b.bill.payee) + ' · ' + esc(cat.name) + '</small></div>' +
      '<div class="st">' + chip(b.status, b.status === 'paid' ? 'Paid ' + shortDate(b.paid.date) : b.status === 'overdue' ? Math.abs(b.until) + ' days overdue' : b.status === 'due' ? 'Due in ' + b.until + (b.until === 1 ? ' day' : ' days') : undefined) +
      '<label class="tog"><input type="checkbox" data-auto="' + b.bill.id + '"' + (b.bill.autopay ? ' checked' : '') + '> Autopay</label></div>' +
      '<div class="amt-c"><b>' + money(b.paid ? b.paid.amount : b.amount) + '</b>' + (b.bill.season ? '<small>varies by season</small>' : '<small>fixed</small>') + '</div>' +
      '<div class="act">' + (b.status === 'paid' ? '<button class="btn ghost sm" data-unpay="' + b.bill.id + '">Mark unpaid</button>' : '<button class="btn sm" data-pay="' + b.bill.id + '" data-amt="' + b.amount + '">Mark paid</button>') +
      '<button class="ib del" data-rm="' + b.bill.id + '" aria-label="Remove ' + esc(b.bill.name) + '">Remove</button></div></li>';
  }).join('') + '</ul>', { cls: 'span-8', note: 'Marking a bill paid records it as an expense today' });

  const cal = card('Due dates', calendar(items) + '<p class="legend-line">' + chip('paid') + chip('overdue') + chip('due') + chip('upcoming') + '</p>', { cls: 'span-4' });

  const costs = card('What each bill costs a year', hbars(state.bills.map((b) => ({ label: b.name, value: yearly(b), color: catById[b.cat].color })).sort((a, b) => b.value - a.value).slice(0, 10), { w: 360, labelW: 150, row: 24 }), { cls: 'span-4' });

  const add = card('Add a recurring bill', '<form id="bill-form" class="stack">' +
    '<label class="fld"><span>Bill</span><input name="name" required maxlength="50" placeholder="e.g. Window cleaning"></label>' +
    '<label class="fld"><span>Payee</span><input name="payee" maxlength="50" placeholder="Who you pay"></label>' +
    '<div class="row2"><label class="fld"><span>Amount</span><input name="amount" type="number" step="0.01" min="0.01" required inputmode="decimal"></label>' +
    '<label class="fld"><span>Due day</span><input name="day" type="number" min="1" max="31" required value="28"></label></div>' +
    '<label class="fld"><span>Category</span><select name="cat">' + categoryOptions('home') + '</select></label>' +
    '<button class="btn" type="submit">+ Add bill</button></form>', { cls: 'span-4' });

  const last = MONTHS[MONTHS.length - 2];
  const changed = state.bills.filter((b) => b.season && billMonthAmount(b, THIS_MONTH) !== billMonthAmount(b, last));
  const tip = changed.length ? '<p class="hint">' + changed.map((b) => esc(b.name) + ' ' + money(billMonthAmount(b, last)) + ' → ' + money(billMonthAmount(b, THIS_MONTH))).join(' · ') + ' as the heating season starts.</p>' : '';

  return pageHead('Bills', 'Never miss a due date: ' + open.length + ' left to pay in November, ' + money(open.reduce((s, b) => s + b.amount, 0)) + ' in total.') +
    stats + '<div class="grid">' + list.replace('</ul>', '</ul>' + tip) + '<div class="span-4 col">' + cal + costs + add + '</div></div>';
}

export function bind(root) {
  root.onclick = (e) => {
    const el = e.target.closest('button');
    if (!el) return;
    if (el.dataset.pay) markBillPaid(el.dataset.pay, Number(el.dataset.amt));
    if (el.dataset.unpay) markBillUnpaid(el.dataset.unpay);
    if (el.dataset.rm && confirm('Remove this recurring bill? Past payments stay in Transactions.')) removeBill(el.dataset.rm);
  };
  root.querySelectorAll('[data-auto]').forEach((el) => el.addEventListener('change', () => toggleAutopay(el.dataset.auto)));
  const fm = root.querySelector('#bill-form');
  fm.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = formData(fm);
    d.amount = fromDisplay(d.amount);
    if (!addBill(d)) flash(root, 'Enter a bill name, an amount and a due day.');
  });
}
