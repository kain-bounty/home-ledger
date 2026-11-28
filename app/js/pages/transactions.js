// Transactions: every income, expense, transfer and card payment of the year.
// Filter by month, category, type or text; add, edit, delete; export as CSV.

import { money, esc, shortDate, monthLabel, fromDisplay, toDisplay, getCurrency } from '../format.js';
import { TODAY, THIS_MONTH } from '../seed.js';
import { MONTHS, catById } from '../ledger.js';
import { hbars } from '../charts.js';
import { pageHead, card, categoryOptions, signed, dot, formData, flash } from '../ui.js';
import { saveTxn, deleteTxn } from '../store.js';

const f = { month: THIS_MONTH, cat: 'all', type: 'all', q: '', limit: 40, edit: null };
const TYPE = { expense: 'Expense', income: 'Income', transfer: 'To savings', payment: 'Card payment' };
const ACCT = { checking: 'Checking', card: 'Lumen card' };

function filtered(state) {
  const q = f.q.trim().toLowerCase();
  return state.txns.filter((t) =>
    (f.month === 'all' || t.date.startsWith(f.month)) &&
    (f.cat === 'all' || t.cat === f.cat) &&
    (f.type === 'all' || t.type === f.type) &&
    (!q || (t.payee + ' ' + (t.note || '') + ' ' + (t.cat ? catById[t.cat].name : '')).toLowerCase().includes(q))
  ).slice().reverse();
}

function form(state) {
  const t = f.edit ? state.txns.find((x) => x.id === f.edit) : null;
  const v = t || { date: TODAY, type: 'expense', payee: '', cat: 'groceries', amount: '', acct: 'card', note: '' };
  return '<form id="txn-form" class="txn-form' + (t ? ' editing' : '') + '">' +
    '<input type="hidden" name="id" value="' + (t ? t.id : '') + '">' +
    '<label class="fld"><span>Date</span><input type="date" name="date" required min="2025-12-01" max="2026-12-31" value="' + v.date + '"></label>' +
    '<label class="fld"><span>Type</span><select name="type">' + Object.entries(TYPE).filter(([k]) => k === 'expense' || k === 'income').map(([k, n]) => '<option value="' + k + '"' + (v.type === k ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label>' +
    '<label class="fld grow"><span>Payee</span><input name="payee" required maxlength="60" placeholder="e.g. Greenleaf Market" value="' + esc(v.payee) + '"></label>' +
    '<label class="fld"><span>Category</span><select name="cat">' + categoryOptions(v.cat) + '</select></label>' +
    '<label class="fld"><span>Amount (' + getCurrency() + ')</span><input type="number" name="amount" required min="0.01" step="0.01" inputmode="decimal" value="' + (v.amount ? toDisplay(v.amount).toFixed(2) : '') + '"></label>' +
    '<label class="fld"><span>Paid from</span><select name="acct"><option value="card"' + (v.acct === 'card' ? ' selected' : '') + '>Lumen card</option><option value="checking"' + (v.acct === 'checking' ? ' selected' : '') + '>Checking</option></select></label>' +
    '<label class="fld grow"><span>Note</span><input name="note" maxlength="80" placeholder="optional" value="' + esc(v.note || '') + '"></label>' +
    '<div class="fld btns"><button class="btn" type="submit">' + (t ? 'Save changes' : '+ Add') + '</button>' + (t ? '<button class="btn ghost" type="button" data-cancel>Cancel</button>' : '') + '</div>' +
    '</form>';
}

export function render(state) {
  const list = filtered(state);
  const out = list.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const inc = list.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const moved = list.filter((t) => t.type === 'transfer').reduce((s, t) => s + t.amount, 0);
  const byCat = {};
  for (const t of list) if (t.type === 'expense') byCat[t.cat] = (byCat[t.cat] || 0) + t.amount;
  const catRows = Object.entries(byCat).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([id, v]) => ({ label: catById[id].name, value: v, color: catById[id].color }));

  const filters = '<div class="filters" role="search">' +
    '<label class="fld"><span>Month</span><select id="f-month"><option value="all">All 12 months</option>' + MONTHS.slice().reverse().map((ym) => '<option value="' + ym + '"' + (f.month === ym ? ' selected' : '') + '>' + monthLabel(ym, true) + '</option>').join('') + '</select></label>' +
    '<label class="fld"><span>Category</span><select id="f-cat">' + categoryOptions(f.cat, true).replace('value="' + f.cat + '"', 'value="' + f.cat + '" selected') + '</select></label>' +
    '<label class="fld"><span>Type</span><select id="f-type"><option value="all">All types</option>' + Object.entries(TYPE).map(([k, n]) => '<option value="' + k + '"' + (f.type === k ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label>' +
    '<label class="fld grow"><span>Search</span><input id="f-q" type="search" placeholder="Payee, note or category" value="' + esc(f.q) + '"></label>' +
    '<div class="fld btns"><button class="btn ghost" type="button" id="export">Export CSV</button></div></div>';

  const rows = list.slice(0, f.limit).map((t) =>
    '<tr' + (t.id === f.edit ? ' class="sel"' : '') + '><td class="d">' + shortDate(t.date) + '</td>' +
    '<td><b class="payee">' + esc(t.payee) + '</b>' + (t.note ? '<small>' + esc(t.note) + '</small>' : '') + '</td>' +
    '<td>' + (t.cat ? dot(catById[t.cat].color) + esc(catById[t.cat].name) : '<span class="muted">' + TYPE[t.type] + '</span>') + '</td>' +
    '<td class="muted">' + (ACCT[t.acct] || t.acct) + (t.bill ? ' · bill' : '') + '</td>' +
    '<td class="r">' + signed(t.amount, t.type) + '</td>' +
    '<td class="act">' + (t.type === 'expense' || t.type === 'income' ? '<button class="ib" data-edit="' + t.id + '" aria-label="Edit ' + esc(t.payee) + '">Edit</button><button class="ib del" data-del="' + t.id + '" aria-label="Delete ' + esc(t.payee) + '">Delete</button>' : '<span class="muted small">auto</span>') + '</td></tr>').join('');

  const table = card(list.length + ' transactions', '<div class="scroll"><table class="tbl txns"><thead><tr><th>Date</th><th>Payee</th><th>Category</th><th>Account</th><th class="r">Amount</th><th></th></tr></thead><tbody>' +
    (rows || '<tr><td colspan="6" class="empty">No transactions match these filters. <button class="ib" data-clear>Clear filters</button></td></tr>') + '</tbody></table></div>' +
    (list.length > f.limit ? '<button class="btn ghost wide" data-more>Show ' + Math.min(40, list.length - f.limit) + ' more of ' + (list.length - f.limit) + ' remaining</button>' : ''),
    { cls: 'span-8', note: (f.month === 'all' ? 'Dec 2025 – Nov 2026' : monthLabel(f.month, true)) });

  const side = card('In this view',
    '<dl class="totals"><div><dt>Spent</dt><dd class="neg">' + money(out) + '</dd></div><div><dt>Income</dt><dd class="pos">' + money(inc) + '</dd></div><div><dt>To savings</dt><dd>' + money(moved) + '</dd></div><div><dt>Net</dt><dd>' + money(inc - out - moved) + '</dd></div></dl>' +
    (catRows.length ? '<h3 class="mini-h">Where it went</h3>' + hbars(catRows, { w: 360, labelW: 130, row: 26 }) : '<p class="hint">No spending in this view.</p>'),
    { cls: 'span-4' });

  return pageHead('Transactions', 'Every payment in and out — ' + state.txns.length + ' entries over 12 months. Edits update budgets, bills, goals and reports at once.') +
    card(f.edit ? 'Edit transaction' : 'Add a transaction', form(state), { cls: 'form-card' }) + filters + '<div class="grid">' + table + side + '</div>';
}

function csv(list) {
  const cell = (s) => '"' + String(s).replace(/"/g, '""') + '"';
  const head = ['Date', 'Type', 'Payee', 'Category', 'Account', 'Amount ' + getCurrency(), 'Note'];
  const lines = list.map((t) => [t.date, TYPE[t.type], t.payee, t.cat ? catById[t.cat].name : '', ACCT[t.acct] || t.acct, (t.type === 'income' ? 1 : -1) * toDisplay(t.amount).toFixed(2), t.note || ''].map(cell).join(','));
  return [head.map(cell).join(',')].concat(lines).join('\n');
}

export function bind(root, state) {
  const rerender = () => { root.innerHTML = render(state); bind(root, state); };
  const fm = root.querySelector('#txn-form');
  if (location.hash.includes('?add')) { fm.querySelector('[name=payee]').focus(); history.replaceState(null, '', '#/transactions'); }
  fm.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = formData(fm);
    const editing = !!d.id;
    if (!d.payee.trim() || !(Number(d.amount) > 0)) return flash(root, 'Enter a payee and an amount above zero.');
    d.amount = fromDisplay(d.amount);
    if (!saveTxn(d)) return flash(root, 'That transaction could not be saved.');
    f.edit = null;
    if (!editing && f.month !== 'all' && !d.date.startsWith(f.month)) f.month = d.date.slice(0, 7);
    flash(root, editing ? 'Saved.' : 'Added ' + d.payee + '.');
  });
  fm.querySelector('[name=type]').addEventListener('change', (e) => { fm.querySelector('[name=cat]').disabled = e.target.value === 'income'; });
  const cancel = fm.querySelector('[data-cancel]');
  if (cancel) cancel.addEventListener('click', () => { f.edit = null; rerender(); });

  root.querySelector('#f-month').addEventListener('change', (e) => { f.month = e.target.value; f.limit = 40; rerender(); });
  root.querySelector('#f-cat').addEventListener('change', (e) => { f.cat = e.target.value; f.limit = 40; rerender(); });
  root.querySelector('#f-type').addEventListener('change', (e) => { f.type = e.target.value; f.limit = 40; rerender(); });
  const q = root.querySelector('#f-q');
  q.addEventListener('input', () => {
    f.q = q.value;
    const pos = q.selectionStart;
    rerender();
    const nq = root.querySelector('#f-q');
    nq.focus();
    nq.setSelectionRange(pos, pos);
  });
  root.querySelector('#export').addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([csv(filtered(state))], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'home-ledger-' + (f.month === 'all' ? 'year' : f.month) + '.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  root.onclick = (e) => {
    const el = e.target.closest('button');
    if (!el) return;
    if (el.dataset.edit) { f.edit = el.dataset.edit; rerender(); root.querySelector('#txn-form [name=payee]').focus(); window.scrollTo(0, 0); }
    if (el.dataset.del) {
      const t = state.txns.find((x) => x.id === el.dataset.del);
      if (t && confirm('Delete ' + t.payee + ' (' + money(t.amount) + ') on ' + shortDate(t.date) + '?')) { if (f.edit === t.id) f.edit = null; deleteTxn(t.id); }
    }
    if ('more' in el.dataset) { f.limit += 40; rerender(); }
    if ('clear' in el.dataset) { f.month = 'all'; f.cat = 'all'; f.type = 'all'; f.q = ''; rerender(); }
  };
}
