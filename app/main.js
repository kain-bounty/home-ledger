/* Home Ledger — state, routing and controls.
   Classic script (no modules) so the page works from file:// as well as from
   a local server. State persists in localStorage; "Reset demo data" restores
   the seed figures from data.js. window.__shotReady is false while a page
   renders and true once it is on screen, so a screenshot script knows when
   to capture. */

var STORE_KEY = 'home-ledger-v1';

var S = {
  currency: 'USD',
  income: [],
  budgets: {},
  pcts: { needs: 50, wants: 30, savings: 20 },
  expenses: [],
  bills: [],
  filterCat: 'all',
  filterText: '',
  editingId: null,
  editing: null,
};

function seedState() {
  S.income = HOUSEHOLD.income.map(function (s) { return { source: s.source, amount: s.amount }; });
  S.budgets = {};
  for (var i = 0; i < PLAN.categories.length; i++) S.budgets[PLAN.categories[i].id] = PLAN.categories[i].budget;
  S.pcts = { needs: PLAN.needsPct, wants: PLAN.wantsPct, savings: PLAN.savingsPct };
  S.expenses = EXPENSES.map(function (e) { return { id: e.id, date: e.date, merchant: e.merchant, category: e.category, amount: e.amount, note: e.note || '' }; });
  S.bills = BILLS.map(function (b) { return { id: b.id, name: b.name, amount: b.amount, due: b.due, paidOn: b.paidOn, category: b.category, note: b.note || '' }; });
  S.filterCat = 'all';
  S.filterText = '';
  S.editingId = null;
  S.editing = null;
}

function saveState() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({
      currency: S.currency, income: S.income, budgets: S.budgets, pcts: S.pcts,
      expenses: S.expenses, bills: S.bills,
    }));
  } catch (err) { /* storage unavailable (private mode): keep in-memory state */ }
}

function loadState() {
  seedState();
  try {
    var raw = localStorage.getItem(STORE_KEY);
    if (!raw) return;
    var saved = JSON.parse(raw);
    if (saved.currency) S.currency = saved.currency;
    if (saved.income && saved.income.length) S.income = saved.income;
    if (saved.budgets) S.budgets = saved.budgets;
    if (saved.pcts) S.pcts = saved.pcts;
    if (saved.expenses && saved.expenses.length) S.expenses = saved.expenses;
    if (saved.bills && saved.bills.length) S.bills = saved.bills;
  } catch (err) { /* corrupted storage: fall back to the seed figures */ }
}

function nextExpenseId() {
  var n = 0;
  for (var i = 0; i < S.expenses.length; i++) {
    var m = /^e(\d+)$/.exec(S.expenses[i].id || '');
    if (m) n = Math.max(n, Number(m[1]));
  }
  return 'e' + String(n + 1).padStart(2, '0');
}

function nextBillId() {
  var n = 0;
  for (var i = 0; i < S.bills.length; i++) {
    var m = /^b(\d+)$/.exec(S.bills[i].id || '');
    if (m) n = Math.max(n, Number(m[1]));
  }
  return 'b' + String(n + 1).padStart(2, '0');
}

function route() {
  var hash = location.hash || '#/';
  if (hash === '#/' || hash === '#') return 'dashboard';
  if (hash === '#/plan') return 'plan';
  if (hash === '#/expenses') return 'expenses';
  if (hash === '#/bills') return 'bills';
  if (hash === '#/analysis') return 'analysis';
  return 'missing';
}

function render() {
  window.__shotReady = false;
  var app = document.getElementById('app');
  var page = route();
  var titles = {
    dashboard: 'Dashboard', plan: 'Budget plan', expenses: 'Expense ledger',
    bills: 'Bill reminders', analysis: 'Analysis', missing: 'Not found',
  };
  document.title = 'Home Ledger — ' + titles[page];
  if (page === 'dashboard') app.innerHTML = renderDashboard(S);
  else if (page === 'plan') app.innerHTML = renderPlan(S);
  else if (page === 'expenses') app.innerHTML = renderExpenses(S);
  else if (page === 'bills') app.innerHTML = renderBills(S);
  else if (page === 'analysis') app.innerHTML = renderAnalysis(S);
  else app.innerHTML = renderMissing();
  var links = document.querySelectorAll('nav a');
  for (var i = 0; i < links.length; i++) {
    var href = links[i].getAttribute('href');
    var target = href === '#/' ? 'dashboard' : href.slice(2);
    if (target === page) links[i].setAttribute('aria-current', 'page');
    else links[i].removeAttribute('aria-current');
  }
  wirePage(page);
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

function expenseRowsHtml() {
  var rows = S.expenses.slice().sort(function (a, b) { return b.date.localeCompare(a.date) || b.id.localeCompare(a.id); })
    .filter(function (e) {
      if (S.filterCat !== 'all' && e.category !== S.filterCat) return false;
      if (S.filterText && e.merchant.toLowerCase().indexOf(S.filterText.toLowerCase()) < 0 && (e.note || '').toLowerCase().indexOf(S.filterText.toLowerCase()) < 0) return false;
      return true;
    })
    .map(function (e) {
      var isSaving = e.category === 'savings';
      return '<tr><td>' + shortDate(e.date) + '</td><td>' + escapeHtml(e.merchant) + '</td><td>' + (isSaving ? 'Savings transfer' : escapeHtml(catById(e.category).name)) + '</td><td>' + escapeHtml(e.note || '') + '</td><td class="num">' + money(e.amount, S.currency) + '</td>' +
        '<td><button class="btn small" data-edit="' + e.id + '">Edit</button> <button class="btn small danger" data-delete="' + e.id + '">Delete</button></td></tr>';
    }).join('');
  return rows || '<tr><td colspan="6">No entries match this filter.</td></tr>';
}

function wirePage(page) {
  var app = document.getElementById('app');
  app.onclick = function (ev) {
    var t = ev.target;
    if (!t || !t.getAttribute) return;
    var editId = t.getAttribute('data-edit');
    var delId = t.getAttribute('data-delete');
    var payId = t.getAttribute('data-pay');
    var unpayId = t.getAttribute('data-unpay');
    if (editId) {
      var found = null;
      for (var i = 0; i < S.expenses.length; i++) if (S.expenses[i].id === editId) found = S.expenses[i];
      if (found) { S.editingId = editId; S.editing = { date: found.date, merchant: found.merchant, category: found.category, amount: found.amount, note: found.note || '' }; render(); }
    } else if (delId) {
      S.expenses = S.expenses.filter(function (e) { return e.id !== delId; });
      if (S.editingId === delId) { S.editingId = null; S.editing = null; }
      saveState(); render();
    } else if (payId) {
      for (var j = 0; j < S.bills.length; j++) {
        if (S.bills[j].id === payId) {
          S.bills[j].paidOn = DEMO_TODAY;
          S.expenses.push({ id: nextExpenseId(), date: DEMO_TODAY, merchant: S.bills[j].name, category: S.bills[j].category, amount: S.bills[j].amount, note: 'Bill paid', billId: payId });
        }
      }
      saveState(); render();
    } else if (unpayId) {
      for (var k = 0; k < S.bills.length; k++) if (S.bills[k].id === unpayId) S.bills[k].paidOn = null;
      S.expenses = S.expenses.filter(function (e) { return e.billId !== unpayId; });
      saveState(); render();
    } else if (t.id === 'cancel-edit') {
      S.editingId = null; S.editing = null; render();
    } else if (t.id === 'reset-plan') {
      seedState(); saveState(); render();
    }
  };
  var form = document.getElementById('expense-form');
  if (form) {
    form.onsubmit = function (ev) {
      ev.preventDefault();
      var entry = {
        date: document.getElementById('f-date').value,
        merchant: document.getElementById('f-merchant').value.trim(),
        category: document.getElementById('f-category').value,
        amount: Math.round(Number(document.getElementById('f-amount').value) * 100) / 100,
        note: document.getElementById('f-note').value.trim(),
      };
      if (!entry.merchant || !(entry.amount > 0) || !entry.date) return;
      if (S.editingId) {
        for (var i = 0; i < S.expenses.length; i++) {
          if (S.expenses[i].id === S.editingId) {
            S.expenses[i].date = entry.date; S.expenses[i].merchant = entry.merchant;
            S.expenses[i].category = entry.category; S.expenses[i].amount = entry.amount; S.expenses[i].note = entry.note;
          }
        }
        S.editingId = null; S.editing = null;
      } else {
        entry.id = nextExpenseId();
        S.expenses.push(entry);
      }
      saveState(); render();
    };
  }
  var billForm = document.getElementById('bill-form');
  if (billForm) {
    billForm.onsubmit = function (ev) {
      ev.preventDefault();
      var name = document.getElementById('b-name').value.trim();
      var amount = Math.round(Number(document.getElementById('b-amount').value) * 100) / 100;
      var due = document.getElementById('b-due').value;
      if (!name || !(amount > 0) || !due) return;
      S.bills.push({ id: nextBillId(), name: name, amount: amount, due: due, paidOn: null, category: document.getElementById('b-category').value, note: 'Added by hand' });
      saveState(); render();
    };
  }
  var filterCat = document.getElementById('filter-cat');
  if (filterCat) {
    filterCat.onchange = function () {
      S.filterCat = filterCat.value;
      var body = document.querySelector('#app table.ledger tbody');
      if (body) body.innerHTML = expenseRowsHtml();
    };
  }
  var filterText = document.getElementById('filter-text');
  if (filterText) {
    filterText.oninput = function () {
      S.filterText = filterText.value;
      var body = document.querySelector('#app table.ledger tbody');
      if (body) body.innerHTML = expenseRowsHtml();
    };
  }
  var budgetInputs = document.querySelectorAll('[data-budget]');
  for (var b = 0; b < budgetInputs.length; b++) {
    budgetInputs[b].onchange = function (ev) {
      var input = ev.target;
      var v = Math.max(0, Math.round(Number(input.value) || 0));
      S.budgets[input.getAttribute('data-budget')] = v;
      saveState(); render();
    };
  }
  var incomeInputs = document.querySelectorAll('[data-income]');
  for (var c = 0; c < incomeInputs.length; c++) {
    incomeInputs[c].onchange = function (ev) {
      var input = ev.target;
      var v = Math.max(0, Math.round(Number(input.value) || 0));
      S.income[Number(input.getAttribute('data-income'))].amount = v;
      saveState(); render();
    };
  }
}

function wireChrome() {
  var sel = document.getElementById('currency');
  if (sel) {
    sel.value = S.currency;
    sel.onchange = function () { S.currency = sel.value; saveState(); render(); };
  }
  var reset = document.getElementById('reset-demo');
  if (reset) {
    reset.onclick = function (ev) {
      ev.preventDefault();
      try { localStorage.removeItem(STORE_KEY); } catch (err) { /* ignore */ }
      seedState(); saveState(); render();
    };
  }
}

loadState();
wireChrome();
window.addEventListener('hashchange', render);
render();
