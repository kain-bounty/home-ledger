// Small HTML builders shared by the pages: cards, stat tiles, progress bars,
// status chips and form fields. Pages compose these into their markup.

import { esc, money, toDisplay } from './format.js';
import { CATEGORIES } from './seed.js';

export function pageHead(title, sub, extra = '') {
  return '<div class="page-head"><div><h1>' + esc(title) + '</h1><p class="sub">' + sub + '</p></div>' + extra + '</div>';
}

export function card(title, body, { cls = '', note = '', action = '' } = {}) {
  return '<section class="card ' + cls + '"><header class="card-h"><h2>' + esc(title) + '</h2>' + (action || (note ? '<span class="note">' + note + '</span>' : '')) + '</header>' + body + '</section>';
}

export function stat(label, value, sub = '', tone = '') {
  return '<div class="stat ' + tone + '"><span class="stat-l">' + esc(label) + '</span><strong class="stat-v">' + value + '</strong><span class="stat-s">' + sub + '</span></div>';
}

export function bar(share, color, over = false) {
  const w = Math.max(0, Math.min(100, share * 100));
  return '<span class="bar' + (over ? ' over' : '') + '"><i style="width:' + w.toFixed(1) + '%;background:' + color + '"></i></span>';
}

const CHIP = { paid: 'Paid', overdue: 'Overdue', due: 'Due soon', upcoming: 'Upcoming' };
export function chip(status, text) {
  return '<span class="chip ' + status + '">' + esc(text || CHIP[status] || status) + '</span>';
}

export function dot(color) {
  return '<i class="dot" style="background:' + color + '"></i>';
}

export function categoryOptions(selected, withAll = false) {
  let s = withAll ? '<option value="all">All categories</option>' : '';
  for (const g of ['needs', 'wants']) {
    s += '<optgroup label="' + (g === 'needs' ? 'Needs' : 'Wants') + '">';
    for (const c of CATEGORIES.filter((x) => x.group === g)) s += '<option value="' + c.id + '"' + (c.id === selected ? ' selected' : '') + '>' + esc(c.name) + '</option>';
    s += '</optgroup>';
  }
  return s;
}

/** A number input showing a stored USD amount in the display currency. */
export function moneyInput(name, usd, attrs = '') {
  return '<input type="number" inputmode="decimal" step="0.01" min="0" name="' + name + '" value="' + toDisplay(Number(usd) || 0).toFixed(2) + '" ' + attrs + '>';
}

export function signed(usd, type) {
  const out = type === 'income';
  return '<span class="amt ' + (out ? 'in' : type === 'expense' ? 'out' : 'mv') + '">' + (out ? '+' : type === 'expense' ? '−' : '') + money(Math.abs(usd)) + '</span>';
}

export function flash(root, text) {
  const el = root.querySelector('.flash') || document.createElement('p');
  el.className = 'flash';
  el.textContent = text;
  root.prepend(el);
  setTimeout(() => el.remove(), 2600);
}

export function formData(form) {
  return Object.fromEntries(new FormData(form).entries());
}
