// The household's state and every change a control can make to it. State is
// kept in this browser's localStorage; "Reset demo data" restores the seed.

import { buildSeed, TODAY, THIS_MONTH, CATEGORIES } from './seed.js';
import { setCurrency, round2 } from './format.js';

const KEY = 'home-ledger-v2';
let state = null;
const listeners = [];

export function getState() {
  return state;
}

export function onChange(fn) {
  listeners.push(fn);
}

function commit() {
  state.rev = (state.rev || 0) + 1;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) {
    /* storage full or blocked: keep working in memory */
  }
  for (const fn of listeners) fn(state);
}

export function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved && saved.v === 2 && Array.isArray(saved.txns)) state = saved;
  } catch (e) {
    state = null;
  }
  if (!state) state = buildSeed();
  setCurrency(state.currency);
  return state;
}

export function resetState() {
  state = buildSeed();
  setCurrency(state.currency);
  commit();
}

export function changeCurrency(code) {
  state.currency = code;
  setCurrency(code);
  commit();
}

function newId() {
  return 't' + state.nextId++;
}

function sortTxns() {
  state.txns.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

/* ---- transactions ---- */

export function saveTxn(fields) {
  const amount = round2(Math.abs(Number(fields.amount)));
  if (!fields.date || !amount || !fields.payee) return false;
  const cat = CATEGORIES.find((c) => c.id === fields.cat);
  const base = {
    date: fields.date,
    type: fields.type || 'expense',
    payee: String(fields.payee).trim().slice(0, 60),
    amount,
    note: String(fields.note || '').trim().slice(0, 80),
  };
  if (base.type === 'expense') {
    base.cat = cat ? cat.id : 'groceries';
    base.acct = fields.acct || (cat ? cat.acct : 'card');
  } else {
    base.acct = 'checking';
  }
  if (fields.id) {
    const t = state.txns.find((x) => x.id === fields.id);
    if (!t) return false;
    Object.assign(t, base);
    if (base.type !== 'expense') delete t.cat;
  } else {
    state.txns.push({ id: newId(), ...base });
  }
  sortTxns();
  commit();
  return true;
}

export function deleteTxn(id) {
  state.txns = state.txns.filter((t) => t.id !== id);
  commit();
}

/* ---- bills ---- */

export function markBillPaid(billId, amount) {
  const b = state.bills.find((x) => x.id === billId);
  if (!b) return;
  if (state.txns.some((t) => t.bill === billId && t.date.startsWith(THIS_MONTH))) return;
  const cat = CATEGORIES.find((c) => c.id === b.cat);
  state.txns.push({ id: newId(), date: TODAY, type: 'expense', payee: b.payee, cat: b.cat, amount: round2(amount ?? b.amount), acct: cat && cat.acct === 'card' ? 'card' : 'checking', bill: b.id, note: b.name });
  sortTxns();
  commit();
}

export function markBillUnpaid(billId) {
  state.txns = state.txns.filter((t) => !(t.bill === billId && t.date.startsWith(THIS_MONTH)));
  commit();
}

export function toggleAutopay(billId) {
  const b = state.bills.find((x) => x.id === billId);
  if (b) b.autopay = !b.autopay;
  commit();
}

export function addBill(fields) {
  const amount = round2(Math.abs(Number(fields.amount)));
  const day = Math.min(31, Math.max(1, Math.round(Number(fields.day))));
  if (!fields.name || !amount || !day) return false;
  state.bills.push({ id: 'b-' + state.nextId++, name: String(fields.name).slice(0, 50), payee: String(fields.payee || fields.name).slice(0, 50), cat: fields.cat || 'utilities', day, amount, autopay: false });
  commit();
  return true;
}

export function removeBill(billId) {
  state.bills = state.bills.filter((b) => b.id !== billId);
  commit();
}

/* ---- plan ---- */

export function setBudget(catId, amount) {
  state.budgets[catId] = Math.max(0, round2(Number(amount) || 0));
  commit();
}

export function setIncome(id, amount) {
  const s = state.income.find((i) => i.id === id);
  if (s) s.amount = Math.max(0, round2(Number(amount) || 0));
  commit();
}

/* ---- goals ---- */

export function contribute(goalId, amount, date = TODAY) {
  const g = state.goals.find((x) => x.id === goalId);
  const v = round2(Math.abs(Number(amount)));
  if (!g || !v) return false;
  state.txns.push({ id: newId(), date, type: 'transfer', payee: 'Extra to ' + g.name, goal: g.id, amount: v, acct: 'checking', note: 'Added from Goals page' });
  sortTxns();
  commit();
  return true;
}

export function updateGoal(goalId, fields) {
  const g = state.goals.find((x) => x.id === goalId);
  if (!g) return;
  if (fields.target != null) g.target = Math.max(1, round2(Number(fields.target) || g.target));
  if (fields.monthly != null) g.monthly = Math.max(0, round2(Number(fields.monthly) || 0));
  commit();
}

export function addGoal(fields) {
  const target = round2(Math.abs(Number(fields.target)));
  if (!fields.name || !target) return false;
  const palette = ['#a4508b', '#8d6e63', '#c8553d', '#4b8fa8'];
  state.goals.push({ id: 'g' + state.nextId++, name: String(fields.name).slice(0, 40), why: String(fields.why || 'A new goal for the household.').slice(0, 120), target, start: 0, monthly: round2(Math.abs(Number(fields.monthly) || 0)), by: fields.by || '', acct: 'savings', color: palette[state.goals.length % palette.length] });
  commit();
  return true;
}
