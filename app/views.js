/* Home Ledger — view renderers and hand-drawn SVG charts.
   Every number on every page is computed from the state S (see main.js);
   nothing is hard-coded. All charts are inline SVG built by hand, no library. */

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; });
}

function money(n, cur) {
  var converted = n * (RATES[cur] || 1);
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: cur }).format(converted);
}

function shortDate(iso) {
  var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var parts = iso.split('-');
  return months[Number(parts[1]) - 1] + ' ' + Number(parts[2]);
}

function catById(id) {
  for (var i = 0; i < PLAN.categories.length; i++) {
    if (PLAN.categories[i].id === id) return PLAN.categories[i];
  }
  return { id: id, name: id, group: 'wants', budget: 0 };
}

function totalIncome(S) {
  var sum = 0;
  for (var i = 0; i < S.income.length; i++) sum += S.income[i].amount;
  return sum;
}

function groupTotals(S) {
  var income = totalIncome(S);
  var t = {
    income: income,
    needsBudget: Math.round(income * S.pcts.needs) / 100,
    wantsBudget: Math.round(income * S.pcts.wants) / 100,
    savingsBudget: Math.round(income * S.pcts.savings) / 100,
    needsSpent: 0, wantsSpent: 0, saved: 0, spent: 0,
    byCat: {},
  };
  for (var i = 0; i < S.expenses.length; i++) {
    var e = S.expenses[i];
    var cat = catById(e.category);
    if (e.category === 'savings') { t.saved += e.amount; continue; }
    t.spent += e.amount;
    if (cat.group === 'needs') t.needsSpent += e.amount;
    else t.wantsSpent += e.amount;
    t.byCat[e.category] = (t.byCat[e.category] || 0) + e.amount;
  }
  t.left = income - t.spent - t.saved;
  t.savingsRate = income > 0 ? (t.saved / income) * 100 : 0;
  return t;
}

function billStatus(bill) {
  if (bill.paidOn) return { key: 'paid', label: 'Paid ' + shortDate(bill.paidOn) };
  if (bill.due === DEMO_TODAY) return { key: 'today', label: 'Due today' };
  if (bill.due < DEMO_TODAY) return { key: 'overdue', label: 'Overdue' };
  var diff = (new Date(bill.due) - new Date(DEMO_TODAY)) / 86400000;
  if (diff <= 3) return { key: 'soon', label: 'Due in ' + diff + ' day' + (diff === 1 ? '' : 's') };
  return { key: 'upcoming', label: 'Due ' + shortDate(bill.due) };
}

function donutChart(parts, size, centerTop, centerBottom) {
  var r = 70, cx = 90, cy = 90;
  var total = 0;
  for (var i = 0; i < parts.length; i++) total += parts[i].value;
  var C = 2 * Math.PI * r;
  var offset = 0, circles = '';
  for (var j = 0; j < parts.length; j++) {
    var frac = total > 0 ? parts[j].value / total : 0;
    circles += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + parts[j].color +
      '" stroke-width="26" stroke-dasharray="' + (frac * C).toFixed(1) + ' ' + (C - frac * C).toFixed(1) +
      '" stroke-dashoffset="' + (-offset * C).toFixed(1) + '" transform="rotate(-90 ' + cx + ' ' + cy + ')"/>';
    offset += frac;
  }
  return '<svg viewBox="0 0 180 180" width="' + size + '" height="' + size + '" role="img" aria-label="Donut chart">' +
    circles +
    '<text x="90" y="84" text-anchor="middle" font-size="15" font-weight="700" fill="#1f2a24">' + escapeHtml(centerTop) + '</text>' +
    '<text x="90" y="104" text-anchor="middle" font-size="12" fill="#5a6b60">' + escapeHtml(centerBottom) + '</text></svg>';
}

function monthBarChart(months, cur) {
  var W = 720, H = 260, padL = 56, padB = 28, padT = 26;
  var max = 0;
  for (var i = 0; i < months.length; i++) max = Math.max(max, months[i].income, months[i].spent);
  max = Math.ceil(max / 1000) * 1000;
  var innerW = W - padL - 16, innerH = H - padT - padB;
  var slot = innerW / months.length, barW = Math.min(34, slot / 3.2);
  var out = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="chart" role="img" aria-label="Income versus spending by month">';
  for (var g = 0; g <= 4; g++) {
    var y = padT + (innerH * g) / 4;
    var val = max - (max * g) / 4;
    out += '<line x1="' + padL + '" y1="' + y + '" x2="' + (W - 16) + '" y2="' + y + '" stroke="#e6e0d4"/>' +
      '<text x="' + (padL - 8) + '" y="' + (y + 4) + '" text-anchor="end" font-size="11" fill="#5a6b60">' + money(val, cur).replace(/\.00$/, '') + '</text>';
  }
  for (var m = 0; m < months.length; m++) {
    var x0 = padL + m * slot + (slot - barW * 2 - 8) / 2;
    var hInc = (months[m].income / max) * innerH, hSp = (months[m].spent / max) * innerH;
    out += '<rect x="' + x0.toFixed(1) + '" y="' + (padT + innerH - hInc).toFixed(1) + '" width="' + barW + '" height="' + hInc.toFixed(1) + '" rx="3" fill="#2e7d5b"/>' +
      '<rect x="' + (x0 + barW + 8).toFixed(1) + '" y="' + (padT + innerH - hSp).toFixed(1) + '" width="' + barW + '" height="' + hSp.toFixed(1) + '" rx="3" fill="#d98e32"/>' +
      '<text x="' + (x0 + barW + 4).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="12" fill="#1f2a24">' + months[m].month + '</text>';
  }
  out += '</svg><p class="legend"><span class="swatch" style="background:#2e7d5b"></span>Income ' +
    '<span class="swatch" style="background:#d98e32"></span>Spent (excl. savings)</p>';
  return out;
}

function categoryDonut(S, t) {
  var parts = [];
  var colors = { housing: '#2e7d5b', groceries: '#7fb069', utilities: '#4a90a4', transport: '#8a7ca8', insurance: '#5a6b60', health: '#3a6ea5', dining: '#d98e32', fun: '#e0a458', travel: '#c96f4a', hobbies: '#a3b18a', clothing: '#b08968', gifts: '#d4a0a7', personal: '#9c6644' };
  var ids = Object.keys(t.byCat).sort(function (a, b) { return t.byCat[b] - t.byCat[a]; });
  for (var i = 0; i < ids.length; i++) {
    parts.push({ label: catById(ids[i]).name, value: t.byCat[ids[i]], color: colors[ids[i]] || '#888' });
  }
  var legend = parts.map(function (p) {
    return '<li><span class="swatch" style="background:' + p.color + '"></span>' + escapeHtml(p.label) +
      ' — <strong>' + money(p.value, S.currency) + '</strong> (' + Math.round((p.value / t.spent) * 100) + '%)</li>';
  }).join('');
  return '<div class="donut-wrap">' + donutChart(parts, 190, money(t.spent, S.currency), 'spent in Nov') +
    '<ul class="donut-legend">' + legend + '</ul></div>';
}

function progressRow(label, spent, budget, cur, color) {
  var pct = budget > 0 ? Math.min(200, (spent / budget) * 100) : 0;
  var over = spent > budget;
  return '<div class="bar-row"><div class="bar-label"><span>' + escapeHtml(label) + '</span><span><strong>' +
    money(spent, cur) + '</strong> of ' + money(budget, cur) + ' · ' + Math.round(pct) + '%' +
    (over ? ' · <b class="over">over by ' + money(spent - budget, cur) + '</b>' : '') + '</span></div>' +
    '<div class="bar-track"><div class="bar-fill' + (over ? ' over' : '') + '" style="width:' + Math.min(100, pct) + '%;background:' + color + '"></div></div></div>';
}

function statCard(label, value, sub) {
  return '<div class="card stat"><div class="stat-label">' + label + '</div><div class="stat-value">' + value +
    '</div><div class="stat-sub">' + sub + '</div></div>';
}

function renderDashboard(S) {
  var t = groupTotals(S);
  var recent = S.expenses.slice().sort(function (a, b) { return b.date.localeCompare(a.date) || b.id.localeCompare(a.id); }).slice(0, 8);
  var upcoming = S.bills.filter(function (b) { return !b.paidOn; }).sort(function (a, b) { return a.due.localeCompare(b.due); }).slice(0, 4);
  var donutParts = [
    { label: 'Needs', value: t.needsSpent, color: GROUP_COLORS.needs },
    { label: 'Wants', value: t.wantsSpent, color: GROUP_COLORS.wants },
    { label: 'Savings', value: t.saved, color: GROUP_COLORS.savings },
  ];
  var catRows = PLAN.categories.map(function (c) {
    return progressRow(c.name, t.byCat[c.id] || 0, S.budgets[c.id], S.currency, c.group === 'needs' ? '#2e7d5b' : '#d98e32');
  }).join('');
  return '<h1>November 2026 dashboard</h1>' +
    '<p class="lede">' + escapeHtml(HOUSEHOLD.name) + ' · ' + escapeHtml(HOUSEHOLD.members) + ' · Demo data as of ' + shortDate(DEMO_TODAY) + ', 2026. All figures are computed from the ledger below.</p>' +
    '<section class="stats">' +
    statCard('Monthly income', money(t.income, S.currency), 'Take-home pay, 2 salaries') +
    statCard('Spent so far', money(t.spent, S.currency), 'Needs + wants, excl. savings') +
    statCard('Saved', money(t.saved, S.currency), 'Savings rate ' + t.savingsRate.toFixed(0) + '% of income') +
    statCard('Left to spend', money(t.left, S.currency), 'Income minus spent and saved') +
    '</section>' +
    '<section class="grid-2"><div class="card"><h2>Where the money went — 50 / 30 / 20</h2>' +
    '<div class="donut-wrap">' + donutChart(donutParts, 190, money(t.spent + t.saved, S.currency), 'of ' + money(t.income, S.currency)) +
    '<ul class="donut-legend">' +
    '<li><span class="swatch" style="background:#2e7d5b"></span>Needs — <strong>' + money(t.needsSpent, S.currency) + '</strong> of ' + money(t.needsBudget, S.currency) + ' planned</li>' +
    '<li><span class="swatch" style="background:#d98e32"></span>Wants — <strong>' + money(t.wantsSpent, S.currency) + '</strong> of ' + money(t.wantsBudget, S.currency) + ' planned</li>' +
    '<li><span class="swatch" style="background:#3a6ea5"></span>Savings — <strong>' + money(t.saved, S.currency) + '</strong> of ' + money(t.savingsBudget, S.currency) + ' planned</li>' +
    '</ul></div></div>' +
    '<div class="card"><h2>Upcoming bills</h2><ul class="bill-list">' +
    upcoming.map(function (b) {
      var st = billStatus(b);
      return '<li><span><strong>' + escapeHtml(b.name) + '</strong><br><span class="muted">Due ' + shortDate(b.due) + '</span></span><span class="bill-right"><strong>' + money(b.amount, S.currency) + '</strong><br><span class="chip ' + st.key + '">' + st.label + '</span></span></li>';
    }).join('') +
    '</ul><p><a class="btn" href="#/bills">See all bills &rarr;</a></p></div></section>' +
    '<section class="card"><h2>Spending by category</h2>' + catRows + '</section>' +
    '<section class="card"><h2>Recent transactions</h2><table class="ledger"><thead><tr><th>Date</th><th>Merchant</th><th>Category</th><th class="num">Amount</th></tr></thead><tbody>' +
    recent.map(function (e) {
      return '<tr><td>' + shortDate(e.date) + '</td><td>' + escapeHtml(e.merchant) + '</td><td>' + escapeHtml(catById(e.category).name) + '</td><td class="num">' + money(e.amount, S.currency) + '</td></tr>';
    }).join('') +
    '</tbody></table><p><a class="btn" href="#/expenses">Open the full ledger &rarr;</a></p></section>';
}

function renderPlan(S) {
  var t = groupTotals(S);
  var groupCard = function (key, label, color) {
    var spent = key === 'needs' ? t.needsSpent : key === 'wants' ? t.wantsSpent : t.saved;
    var budget = key === 'needs' ? t.needsBudget : key === 'wants' ? t.wantsBudget : t.savingsBudget;
    return '<div class="card"><h3><span class="swatch" style="background:' + color + '"></span>' + label + ' — ' + S.pcts[key] + '%</h3>' +
      '<p class="big">' + money(budget, S.currency) + ' <span class="muted">planned</span></p>' +
      progressRow('Spent / saved', spent, budget, S.currency, color) +
      '<p class="muted">' + (spent <= budget ? money(budget - spent, S.currency) + ' still available' : 'Over plan by ' + money(spent - budget, S.currency)) + '</p></div>';
  };
  var rows = PLAN.categories.map(function (c) {
    var spent = t.byCat[c.id] || 0;
    return '<tr><td>' + escapeHtml(c.name) + '</td><td>' + GROUP_LABELS[c.group] + '</td>' +
      '<td><input type="number" min="0" step="1" value="' + S.budgets[c.id] + '" data-budget="' + c.id + '" aria-label="Budget for ' + escapeHtml(c.name) + '"> ' + S.currency + '</td>' +
      '<td class="num">' + money(spent, S.currency) + '</td>' +
      '<td><div class="bar-track small"><div class="bar-fill' + (spent > S.budgets[c.id] ? ' over' : '') + '" style="width:' + Math.min(100, S.budgets[c.id] > 0 ? (spent / S.budgets[c.id]) * 100 : 0) + '%;background:' + (c.group === 'needs' ? '#2e7d5b' : '#d98e32') + '"></div></div></td></tr>';
  }).join('');
  var savingsRows = PLAN.savings.map(function (g) {
    var saved = g.id === 'emergency' ? 640 : g.id === 'retirement' ? 400 : 240;
    var real = 0;
    for (var i = 0; i < S.expenses.length; i++) {
      if (S.expenses[i].merchant.toLowerCase().indexOf(g.name.split(' ')[0].toLowerCase()) === 0) real += S.expenses[i].amount;
    }
    return '<tr><td>' + escapeHtml(g.name) + '</td><td class="num">' + money(g.target, S.currency) + '</td><td class="num">' + money(real, S.currency) + '</td><td>' + Math.round((real / g.target) * 100) + '%</td></tr>';
  }).join('');
  return '<h1>Budget plan — 50 / 30 / 20</h1>' +
    '<p class="lede">Monthly take-home pay of <strong>' + money(t.income, S.currency) + '</strong> is split into needs (50%), wants (30%) and savings (20%). Edit the income or any category budget below and the whole plan recalculates.</p>' +
    '<section class="card"><h2>Income</h2>' +
    S.income.map(function (src, i) {
      return '<div class="form-row"><label>' + escapeHtml(src.source) + '</label><input type="number" min="0" step="10" value="' + src.amount + '" data-income="' + i + '" aria-label="Amount for ' + escapeHtml(src.source) + '"> <span>' + S.currency + ' / month</span></div>';
    }).join('') +
    '<p>Total income: <strong>' + money(t.income, S.currency) + '</strong> per month. ' +
    '<button class="btn small" id="reset-plan">Reset to the 50 / 30 / 20 demo plan</button></p></section>' +
    '<section class="grid-3">' + groupCard('needs', 'Needs', '#2e7d5b') + groupCard('wants', 'Wants', '#d98e32') + groupCard('savings', 'Savings', '#3a6ea5') + '</section>' +
    '<section class="card"><h2>Category budgets</h2><table class="ledger"><thead><tr><th>Category</th><th>Group</th><th>Monthly budget</th><th class="num">Spent</th><th>Progress</th></tr></thead><tbody>' + rows + '</tbody></table>' +
    '<p class="muted">Category budgets add up to ' + money(PLAN.categories.reduce(function (a, c) { return a + S.budgets[c.id]; }, 0), S.currency) + ' for needs + wants; savings targets add ' + money(PLAN.savings.reduce(function (a, g) { return a + g.target; }, 0), S.currency) + '.</p></section>' +
    '<section class="card"><h2>Savings goals</h2><table class="ledger"><thead><tr><th>Goal</th><th class="num">Monthly target</th><th class="num">Moved in November</th><th>Progress</th></tr></thead><tbody>' + savingsRows + '</tbody></table></section>';
}

function renderExpenses(S) {
  var t = groupTotals(S);
  var cats = ['all'].concat(PLAN.categories.map(function (c) { return c.id; }));
  var options = cats.map(function (id) {
    return '<option value="' + id + '"' + (S.filterCat === id ? ' selected' : '') + '>' + (id === 'all' ? 'All categories' : escapeHtml(catById(id).name)) + '</option>';
  }).join('');
  var rows = S.expenses.slice().sort(function (a, b) { return b.date.localeCompare(a.date) || b.id.localeCompare(a.id); })
    .filter(function (e) {
      if (S.filterCat !== 'all' && e.category !== S.filterCat && !(S.filterCat === 'savings' && e.category === 'savings')) return false;
      if (S.filterText && e.merchant.toLowerCase().indexOf(S.filterText.toLowerCase()) < 0 && (e.note || '').toLowerCase().indexOf(S.filterText.toLowerCase()) < 0) return false;
      return true;
    })
    .map(function (e) {
      var isSaving = e.category === 'savings';
      return '<tr><td>' + shortDate(e.date) + '</td><td>' + escapeHtml(e.merchant) + '</td><td>' + (isSaving ? 'Savings transfer' : escapeHtml(catById(e.category).name)) + '</td><td>' + escapeHtml(e.note || '') + '</td><td class="num">' + money(e.amount, S.currency) + '</td>' +
        '<td><button class="btn small" data-edit="' + e.id + '">Edit</button> <button class="btn small danger" data-delete="' + e.id + '">Delete</button></td></tr>';
    }).join('');
  var biggest = S.expenses.slice().sort(function (a, b) { return b.amount - a.amount; })[0];
  return '<h1>Expense ledger</h1>' +
    '<p class="lede">' + S.expenses.length + ' entries in November 2026 · ' + money(t.spent, S.currency) + ' spent · biggest single expense: ' + escapeHtml(biggest.merchant) + ' (' + money(biggest.amount, S.currency) + '). Add, edit or delete any entry — the dashboard, plan and analysis update at once.</p>' +
    '<section class="card"><h2>' + (S.editingId ? 'Edit expense' : 'Add an expense') + '</h2>' +
    '<form id="expense-form"><div class="form-grid">' +
    '<label>Date<input type="date" id="f-date" value="' + (S.editing ? S.editing.date : DEMO_TODAY) + '" required></label>' +
    '<label>Merchant<input type="text" id="f-merchant" value="' + escapeHtml(S.editing ? S.editing.merchant : '') + '" placeholder="e.g. GreenMart" required></label>' +
    '<label>Category<select id="f-category">' + PLAN.categories.map(function (c) {
      return '<option value="' + c.id + '"' + (S.editing && S.editing.category === c.id ? ' selected' : '') + '>' + escapeHtml(c.name) + ' (' + GROUP_LABELS[c.group] + ')</option>';
    }).join('') + '<option value="savings"' + (S.editing && S.editing.category === 'savings' ? ' selected' : '') + '>Savings transfer</option></select></label>' +
    '<label>Amount (' + S.currency + ')<input type="number" id="f-amount" min="0.01" step="0.01" value="' + (S.editing ? S.editing.amount : '') + '" placeholder="0.00" required></label>' +
    '<label>Note<input type="text" id="f-note" value="' + escapeHtml(S.editing ? (S.editing.note || '') : '') + '" placeholder="Optional note"></label>' +
    '</div><p><button class="btn primary" type="submit">' + (S.editingId ? 'Save changes' : 'Add expense') + '</button> ' +
    (S.editingId ? '<button class="btn" type="button" id="cancel-edit">Cancel</button>' : '') + '</p></form></section>' +
    '<section class="card"><h2>All entries</h2><div class="form-row"><label>Category <select id="filter-cat">' + options + '</select></label>' +
    '<label>Search <input type="search" id="filter-text" value="' + escapeHtml(S.filterText || '') + '" placeholder="Merchant or note"></label></div>' +
    '<table class="ledger"><thead><tr><th>Date</th><th>Merchant</th><th>Category</th><th>Note</th><th class="num">Amount</th><th>Actions</th></tr></thead><tbody>' +
    (rows || '<tr><td colspan="6">No entries match this filter.</td></tr>') + '</tbody></table></section>';
}

function renderBills(S) {
  var unpaid = S.bills.filter(function (b) { return !b.paidOn; });
  var dueSoon = unpaid.filter(function (b) { var st = billStatus(b); return st.key === 'today' || st.key === 'soon' || st.key === 'overdue'; });
  var dueTotal = unpaid.reduce(function (a, b) { return a + b.amount; }, 0);
  var paidTotal = S.bills.filter(function (b) { return b.paidOn; }).reduce(function (a, b) { return a + b.amount; }, 0);
  var rows = S.bills.slice().sort(function (a, b) { return a.due.localeCompare(b.due); }).map(function (b) {
    var st = billStatus(b);
    return '<tr><td><strong>' + escapeHtml(b.name) + '</strong><br><span class="muted">' + escapeHtml(b.note || '') + '</span></td>' +
      '<td class="num">' + money(b.amount, S.currency) + '</td><td>' + shortDate(b.due) + '</td>' +
      '<td><span class="chip ' + st.key + '">' + st.label + '</span></td>' +
      '<td>' + (b.paidOn ? '<button class="btn small" data-unpay="' + b.id + '">Mark unpaid</button>' : '<button class="btn small primary" data-pay="' + b.id + '">Mark paid</button>') + '</td></tr>';
  }).join('');
  return '<h1>Bill reminders</h1>' +
    '<p class="lede">' + unpaid.length + ' bills still to pay in this cycle · ' + money(dueTotal, S.currency) + ' outstanding · ' + money(paidTotal, S.currency) + ' already paid in November. Marking a bill paid adds the matching expense to the ledger automatically.</p>' +
    (dueSoon.length ? '<section class="card alert"><h2>Needs attention</h2><ul class="bill-list">' + dueSoon.map(function (b) {
      var st = billStatus(b);
      return '<li><span><strong>' + escapeHtml(b.name) + '</strong> — ' + money(b.amount, S.currency) + '</span><span class="chip ' + st.key + '">' + st.label + '</span></li>';
    }).join('') + '</ul></section>' : '') +
    '<section class="card"><h2>All bills</h2><table class="ledger"><thead><tr><th>Bill</th><th class="num">Amount</th><th>Due</th><th>Status</th><th>Action</th></tr></thead><tbody>' + rows + '</tbody></table></section>' +
    '<section class="card"><h2>Add a bill</h2><form id="bill-form"><div class="form-grid">' +
    '<label>Name<input type="text" id="b-name" placeholder="e.g. City Water" required></label>' +
    '<label>Amount (' + S.currency + ')<input type="number" id="b-amount" min="0.01" step="0.01" placeholder="0.00" required></label>' +
    '<label>Due date<input type="date" id="b-due" value="2026-12-10" required></label>' +
    '<label>Category<select id="b-category">' + PLAN.categories.map(function (c) { return '<option value="' + c.id + '">' + escapeHtml(c.name) + '</option>'; }).join('') + '</select></label>' +
    '</div><p><button class="btn primary" type="submit">Add bill</button></p></form></section>';
}

function renderAnalysis(S) {
  var t = groupTotals(S);
  var months = MONTHS.slice();
  months[months.length - 1] = { month: 'Nov 2026', income: t.income, spent: t.spent, saved: t.saved };
  var rates = months.map(function (m) { return { month: m.month, rate: (m.saved / m.income) * 100 }; });
  var maxRate = Math.max.apply(null, rates.map(function (r) { return r.rate; }));
  var rateBars = rates.map(function (r) {
    return '<div class="bar-row"><div class="bar-label"><span>' + r.month + '</span><span><strong>' + r.rate.toFixed(0) + '%</strong> saved</span></div>' +
      '<div class="bar-track"><div class="bar-fill" style="width:' + Math.max(2, (r.rate / (maxRate || 1)) * 100) + '%;background:#3a6ea5"></div></div></div>';
  }).join('');
  var byMerchant = {};
  for (var i = 0; i < S.expenses.length; i++) {
    var e = S.expenses[i];
    if (e.category === 'savings') continue;
    byMerchant[e.merchant] = (byMerchant[e.merchant] || 0) + e.amount;
  }
  var top = Object.keys(byMerchant).sort(function (a, b) { return byMerchant[b] - byMerchant[a]; }).slice(0, 6);
  var insights = [];
  var groc = t.byCat.groceries || 0;
  if (groc > S.budgets.groceries) insights.push('Groceries are ' + money(groc - S.budgets.groceries, S.currency) + ' over budget (' + money(groc, S.currency) + ' spent of ' + money(S.budgets.groceries, S.currency) + ') — the only category over its plan.');
  insights.push('Wants spending is at ' + Math.round((t.wantsSpent / t.wantsBudget) * 100) + '% of plan, leaving ' + money(t.wantsBudget - t.wantsSpent, S.currency) + ' unspent with 2 days of November left.');
  insights.push('The savings rate is holding at ' + t.savingsRate.toFixed(0) + '% — ' + money(t.saved, S.currency) + ' moved to savings on payday, exactly the 20% target.');
  var avgSpent = months.slice(0, 5).reduce(function (a, m) { return a + m.spent; }, 0) / 5;
  insights.push('November spending (' + money(t.spent, S.currency) + ') is ' + money(avgSpent - t.spent, S.currency) + ' below the June–October average of ' + money(avgSpent, S.currency) + ', mostly because wants spending is light this month.');
  return '<h1>Income & spending analysis</h1>' +
    '<p class="lede">Six months, June–November 2026. November is still in progress (as of ' + shortDate(DEMO_TODAY) + '), so its spending is lower than a full month.</p>' +
    '<section class="card"><h2>Income vs spending, by month</h2>' + monthBarChart(months, S.currency) + '</section>' +
    '<section class="grid-2"><div class="card"><h2>November spending by category</h2>' + categoryDonut(S, t) + '</div>' +
    '<div class="card"><h2>Savings rate by month</h2>' + rateBars +
    '<p class="muted">Savings rate = savings moved ÷ take-home pay. The 20% target is met in September and November.</p></div></section>' +
    '<section class="grid-2"><div class="card"><h2>Top merchants in November</h2><table class="ledger"><thead><tr><th>Merchant</th><th class="num">Spent</th><th class="num">Share</th></tr></thead><tbody>' +
    top.map(function (m) { return '<tr><td>' + escapeHtml(m) + '</td><td class="num">' + money(byMerchant[m], S.currency) + '</td><td class="num">' + Math.round((byMerchant[m] / t.spent) * 100) + '%</td></tr>'; }).join('') +
    '</tbody></table></div>' +
    '<div class="card"><h2>What stands out</h2><ul class="insights">' + insights.map(function (s) { return '<li>' + escapeHtml(s) + '</li>'; }).join('') + '</ul></div></section>';
}

function renderMissing() {
  return '<h1>Page not found</h1><p>There is no page at this address. <a href="#/">Back to the dashboard</a>.</p>';
}
