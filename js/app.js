// UI wiring for Irregular Income Budget.
import { $, readForm, onInput, money, kpis, table, rowEditor, seg, ready } from './ui.js';
import { lineChart } from './chart.js';
import { plan } from './calc.js';

const INCOME = [
  ['Dec 2025', 4120.50], ['Jan 2026', 2890.00], ['Feb 2026', 5375.25], ['Mar 2026', 3650.00],
  ['Apr 2026', 2210.75], ['May 2026', 6040.00], ['Jun 2026', 3305.40], ['Jul 2026', 2475.60],
  ['Aug 2026', 4890.00], ['Sep 2026', 3120.25], ['Oct 2026', 5610.80], ['Nov 2026', 3780.10],
].map(([month, amount]) => ({ month, amount }));

const EXPENSES = [
  { name: 'Rent', amount: 1350 },
  { name: 'Hydro', amount: 118.40 },
  { name: 'Enbridge gas', amount: 96.25 },
  { name: 'Phone', amount: 85 },
  { name: 'Car insurance', amount: 142.60 },
  { name: 'Groceries', amount: 420 },
  { name: 'Transit pass', amount: 112 },
  { name: 'Streaming', amount: 31.98 },
];

const STATUS = { full: 'Full', partial: 'Partial', unfunded: 'Unfunded' };
let method = 'lowest';

const incomeEd = rowEditor($('#income'), {
  columns: [
    { key: 'month', label: 'Month', type: 'text', placeholder: 'e.g. Jan 2027' },
    { key: 'amount', label: 'Income ($)', type: 'number', min: 0 },
  ],
  rows: INCOME,
  blank: { month: '', amount: 0 },
  addLabel: '+ Add month',
  onChange: () => render(),
});

const expenseEd = rowEditor($('#expenses'), {
  columns: [
    { key: 'name', label: 'Expense', type: 'text', placeholder: 'e.g. Rent' },
    { key: 'amount', label: 'Per month ($)', type: 'number', min: 0 },
  ],
  rows: EXPENSES,
  blank: { name: '', amount: 0 },
  addLabel: '+ Add expense',
  onChange: () => render(),
});

seg($('#method'), [['lowest', 'Lowest month'], ['p20', '20th percentile']], method, (v) => {
  method = v;
  render();
});

function render() {
  const f = readForm($('#inputs'));
  const income = incomeEd.get();
  const p = plan(income.map((r) => r.amount), expenseEd.get(), { method, safety: f.safety / 100 });

  kpis($('#kpis'), [
    { label: 'Baseline month', value: money(p.baseline, 0), tone: 'main' },
    { label: 'Suggested monthly pay', value: money(p.salary, 0) },
    { label: 'Buffer to hold', value: money(p.buffer, 0), tone: p.buffer > 0 ? 'warn' : 'good' },
    { label: 'Unfunded at baseline', value: money(p.unfunded, 0), tone: p.unfunded > 0 ? 'bad' : 'good' },
  ]);

  const gaps = `${p.monthsBelow} of your ${p.months} months fell below the suggested pay.`;
  $('#verdict').textContent = p.months === 0
    ? 'Add your monthly income to see a baseline.'
    : p.unfunded > 0
      ? `In a baseline month, ${money(p.unfunded, 0)} of expenses go unpaid. Move or cut the bottom rows, or build the buffer first. ${gaps}`
      : `Your baseline month covers every expense. Hold ${money(p.buffer, 0)} for the gap months. ${gaps}`;

  table($('#table'), ['Expense', 'Amount', 'Funded', 'Short', 'Status'],
    p.rows.map((r) => [r.name, money(r.amount), money(r.funded), money(r.short), STATUS[r.status]]),
    { num: [1, 2, 3] });

  lineChart($('#chart'), {
    labels: income.map((r, i) => r.month || String(i + 1)),
    series: [
      { name: 'Income', data: income.map((r) => r.amount), color: 'var(--accent)' },
      { name: 'Baseline', data: income.map(() => p.baseline), color: '#f59e0b', dash: true },
    ],
    y: (v) => money(v, 0),
  });
}

onInput($('#inputs'), render);
render();
ready();
