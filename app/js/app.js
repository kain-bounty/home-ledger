// Boot: loads the household, wires the top bar (currency, reset) and routes
// each #/hash to its page module, which is fetched the first time it opens.

import { loadState, getState, onChange, changeCurrency, resetState } from './store.js';

const ROUTES = {
  '': { title: 'Overview', load: () => import('./pages/overview.js') },
  budget: { title: 'Budget plan', load: () => import('./pages/budget.js') },
  transactions: { title: 'Transactions', load: () => import('./pages/transactions.js') },
  bills: { title: 'Bills', load: () => import('./pages/bills.js') },
  goals: { title: 'Goals', load: () => import('./pages/goals.js') },
  accounts: { title: 'Accounts', load: () => import('./pages/accounts.js') },
  reports: { title: 'Reports', load: () => import('./pages/reports.js') },
  insights: { title: 'Insights', load: () => import('./pages/insights.js') },
};

const main = document.getElementById('app');
let current = null;
let currentKey = null;

function routeKey() {
  const k = location.hash.replace(/^#\/?/, '').split(/[/?]/)[0];
  return ROUTES[k] ? k : '';
}

function paint() {
  if (!current) return;
  main.onclick = null;
  main.innerHTML = current.render(getState());
  if (current.bind) current.bind(main, getState());
}

async function navigate() {
  const key = routeKey();
  const route = ROUTES[key];
  document.querySelectorAll('.nav a').forEach((a) => a.toggleAttribute('aria-current', a.dataset.r === key));
  document.title = route.title + ' · Home Ledger';
  const mod = await route.load();
  current = mod;
  if (currentKey !== key) window.scrollTo(0, 0);
  currentKey = key;
  paint();
  const nav = document.querySelector('.nav');
  const active = nav.querySelector('a[aria-current]');
  if (active && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2;
  document.body.dataset.ready = key || 'overview';
}

loadState();
onChange(() => {
  const y = window.scrollY;
  paint();
  window.scrollTo(0, y);
});

const sel = document.getElementById('currency');
sel.value = getState().currency;
sel.addEventListener('change', () => changeCurrency(sel.value));

document.getElementById('reset').addEventListener('click', (e) => {
  e.preventDefault();
  if (confirm('Reset all demo data? Your edits in this browser will be lost.')) {
    resetState();
    sel.value = getState().currency;
  }
});

window.addEventListener('hashchange', navigate);
navigate();
