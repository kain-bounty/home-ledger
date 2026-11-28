/* Home Ledger — demo data for November 2026.
   Every figure is invented for this demo household and adds up: the app
   computes every total from these rows, nothing is hard-coded in the views.
   DEMO_TODAY fixes "today" so bill statuses match the screenshots whenever
   the site is opened. Currency rates are fixed reference rates, shown as such. */

var DEMO_TODAY = '2026-11-28';
var DEMO_MONTH = 'November 2026';

var RATES = { USD: 1, EUR: 0.92, CNY: 7.10 };
var RATE_NOTE = 'Reference rates: $1 = €0.92 = ¥7.10 (fixed for this demo)';

var HOUSEHOLD = {
  name: 'The Rowan Household',
  members: 'Alex & Priya Rowan',
  home: '3-bed house, Maple Street',
  income: [
    { source: 'Alex Rowan — salary (take-home)', amount: 3900 },
    { source: 'Priya Rowan — salary (take-home)', amount: 2500 },
  ],
};

/* 50/30/20 plan. Category budgets sum to the group targets exactly. */
var PLAN = {
  needsPct: 50,
  wantsPct: 30,
  savingsPct: 20,
  categories: [
    { id: 'housing', name: 'Housing', group: 'needs', budget: 1850 },
    { id: 'groceries', name: 'Groceries', group: 'needs', budget: 500 },
    { id: 'utilities', name: 'Utilities', group: 'needs', budget: 320 },
    { id: 'transport', name: 'Transport', group: 'needs', budget: 300 },
    { id: 'insurance', name: 'Insurance', group: 'needs', budget: 150 },
    { id: 'health', name: 'Health', group: 'needs', budget: 80 },
    { id: 'dining', name: 'Dining out', group: 'wants', budget: 360 },
    { id: 'fun', name: 'Fun & streaming', group: 'wants', budget: 200 },
    { id: 'travel', name: 'Travel', group: 'wants', budget: 420 },
    { id: 'hobbies', name: 'Hobbies', group: 'wants', budget: 240 },
    { id: 'clothing', name: 'Clothing', group: 'wants', budget: 220 },
    { id: 'gifts', name: 'Gifts & giving', group: 'wants', budget: 240 },
    { id: 'personal', name: 'Personal care', group: 'wants', budget: 240 },
  ],
  savings: [
    { id: 'emergency', name: 'Emergency fund', target: 640 },
    { id: 'retirement', name: 'Retirement top-up', target: 400 },
    { id: 'holiday', name: 'Holiday fund', target: 240 },
  ],
};

/* November 2026 expenses. id, date, merchant, category, amount (USD), note. */
var EXPENSES = [
  { id: 'e01', date: '2026-11-01', merchant: 'Maple Street Mortgage', category: 'housing', amount: 1850.0, note: 'Monthly mortgage' },
  { id: 'e02', date: '2026-11-01', merchant: 'Emergency fund transfer', category: 'savings', amount: 640.0, note: 'Auto-transfer on payday' },
  { id: 'e03', date: '2026-11-01', merchant: 'Retirement top-up', category: 'savings', amount: 400.0, note: 'Auto-transfer on payday' },
  { id: 'e04', date: '2026-11-01', merchant: 'Holiday fund transfer', category: 'savings', amount: 240.0, note: 'Auto-transfer on payday' },
  { id: 'e05', date: '2026-11-02', merchant: 'Blue Door Bistro', category: 'dining', amount: 68.0, note: 'Dinner with friends' },
  { id: 'e06', date: '2026-11-03', merchant: 'GreenMart', category: 'groceries', amount: 86.4, note: 'Weekly shop' },
  { id: 'e07', date: '2026-11-04', merchant: 'StreamBox', category: 'fun', amount: 15.99, note: 'Monthly subscription' },
  { id: 'e08', date: '2026-11-05', merchant: 'City Power', category: 'utilities', amount: 132.1, note: 'October electricity' },
  { id: 'e09', date: '2026-11-06', merchant: 'GreenMart', category: 'groceries', amount: 74.25, note: 'Weekly shop' },
  { id: 'e10', date: '2026-11-07', merchant: 'Riverside Pharmacy', category: 'health', amount: 28.5, note: 'Cold medicine' },
  { id: 'e11', date: '2026-11-07', merchant: 'Riverside Cinema', category: 'fun', amount: 34.0, note: 'Two tickets' },
  { id: 'e12', date: '2026-11-08', merchant: 'Metro Fuel', category: 'transport', amount: 52.0, note: 'Petrol' },
  { id: 'e13', date: '2026-11-09', merchant: 'Noodle House', category: 'dining', amount: 42.5, note: 'Lunch' },
  { id: 'e14', date: '2026-11-10', merchant: 'GreenMart', category: 'groceries', amount: 91.8, note: 'Weekly shop' },
  { id: 'e15', date: '2026-11-11', merchant: 'Dog-Eared Books', category: 'hobbies', amount: 27.95, note: 'Two paperbacks' },
  { id: 'e16', date: '2026-11-12', merchant: 'NorthLink Fiber', category: 'utilities', amount: 79.0, note: 'Internet, monthly' },
  { id: 'e17', date: '2026-11-13', merchant: 'SkyHop Airlines', category: 'travel', amount: 220.0, note: 'Deposit, spring trip' },
  { id: 'e18', date: '2026-11-14', merchant: 'GreenMart', category: 'groceries', amount: 68.9, note: 'Weekly shop' },
  { id: 'e19', date: '2026-11-15', merchant: 'Metro Fuel', category: 'transport', amount: 47.5, note: 'Petrol' },
  { id: 'e20', date: '2026-11-16', merchant: 'Blue Door Bistro', category: 'dining', amount: 54.3, note: 'Date night' },
  { id: 'e21', date: '2026-11-17', merchant: 'GreenMart', category: 'groceries', amount: 82.3, note: 'Weekly shop' },
  { id: 'e22', date: '2026-11-18', merchant: 'Harbor Mobile', category: 'utilities', amount: 96.0, note: 'Two lines, monthly' },
  { id: 'e23', date: '2026-11-18', merchant: 'TuneWave', category: 'fun', amount: 59.0, note: 'Yearly music plan' },
  { id: 'e24', date: '2026-11-19', merchant: 'City Bus', category: 'transport', amount: 60.0, note: 'Monthly pass top-up' },
  { id: 'e25', date: '2026-11-20', merchant: 'Fern & Soil Garden Centre', category: 'hobbies', amount: 41.2, note: 'Winter bulbs' },
  { id: 'e26', date: '2026-11-21', merchant: 'GreenMart', category: 'groceries', amount: 77.15, note: 'Weekly shop' },
  { id: 'e27', date: '2026-11-21', merchant: 'Corner Cafe', category: 'dining', amount: 23.75, note: 'Coffee and cake' },
  { id: 'e28', date: '2026-11-22', merchant: 'Bright Smile Dental', category: 'health', amount: 45.0, note: 'Check-up' },
  { id: 'e29', date: '2026-11-23', merchant: 'GiftBox', category: 'gifts', amount: 38.0, note: "Birthday gift for Sam" },
  { id: 'e30', date: '2026-11-24', merchant: 'Harbor Home Insurance', category: 'insurance', amount: 150.0, note: 'Monthly premium' },
  { id: 'e31', date: '2026-11-24', merchant: 'GreenMart', category: 'groceries', amount: 69.4, note: 'Weekly shop' },
  { id: 'e32', date: '2026-11-25', merchant: 'RunRight Sports', category: 'clothing', amount: 89.0, note: 'Running shoes' },
  { id: 'e33', date: '2026-11-26', merchant: 'Clip Joint', category: 'personal', amount: 32.0, note: 'Haircut' },
  { id: 'e34', date: '2026-11-26', merchant: 'Metro Fuel', category: 'transport', amount: 49.8, note: 'Petrol' },
  { id: 'e35', date: '2026-11-27', merchant: 'GreenMart', category: 'groceries', amount: 58.6, note: 'Weekly shop' },
];

/* Recurring bills. paidOn null means not paid yet; status is computed from DEMO_TODAY. */
var BILLS = [
  { id: 'b01', name: 'Maple Street Mortgage', amount: 1850.0, due: '2026-11-01', paidOn: '2026-11-01', category: 'housing', note: 'Direct debit' },
  { id: 'b02', name: 'City Power — electricity', amount: 132.1, due: '2026-11-05', paidOn: '2026-11-05', category: 'utilities', note: 'October usage' },
  { id: 'b03', name: 'NorthLink Fiber — internet', amount: 79.0, due: '2026-11-12', paidOn: '2026-11-12', category: 'utilities', note: 'Monthly' },
  { id: 'b04', name: 'Harbor Mobile — 2 lines', amount: 96.0, due: '2026-11-18', paidOn: '2026-11-18', category: 'utilities', note: 'Monthly' },
  { id: 'b05', name: 'City Water', amount: 54.0, due: '2026-11-20', paidOn: '2026-11-20', category: 'utilities', note: 'Quarterly estimate' },
  { id: 'b06', name: 'Harbor Home Insurance', amount: 150.0, due: '2026-11-25', paidOn: '2026-11-24', category: 'insurance', note: 'Monthly premium' },
  { id: 'b07', name: 'Riverside Fitness — gym', amount: 45.0, due: '2026-11-28', paidOn: null, category: 'health', note: 'Due today' },
  { id: 'b08', name: 'StreamBox', amount: 15.99, due: '2026-11-30', paidOn: null, category: 'fun', note: 'Monthly subscription' },
  { id: 'b09', name: 'CloudVault storage', amount: 9.99, due: '2026-12-02', paidOn: null, category: 'utilities', note: '200 GB plan' },
  { id: 'b10', name: 'AutoCare — car service', amount: 210.0, due: '2026-12-05', paidOn: null, category: 'transport', note: 'Annual service' },
];

/* June–November 2026, for the analysis page. "spent" excludes savings transfers. */
var MONTHS = [
  { month: 'Jun 2026', income: 6400, spent: 5230, saved: 1170 },
  { month: 'Jul 2026', income: 6400, spent: 5480, saved: 920 },
  { month: 'Aug 2026', income: 6650, spent: 5710, saved: 940 },
  { month: 'Sep 2026', income: 6400, spent: 5090, saved: 1310 },
  { month: 'Oct 2026', income: 6400, spent: 5340, saved: 1060 },
  { month: 'Nov 2026', income: 6400, spent: 3944.39, saved: 1280 },
];

var GROUP_LABELS = { needs: 'Needs', wants: 'Wants', savings: 'Savings' };
var GROUP_COLORS = { needs: '#2e7d5b', wants: '#d98e32', savings: '#3a6ea5' };
