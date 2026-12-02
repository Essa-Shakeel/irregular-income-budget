import { test } from 'node:test';
import assert from 'node:assert/strict';
import { baseline, suggestedSalary, bufferTarget, fundExpenses, plan } from '../js/calc.js';

const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `expected ${b}, got ${a}`);

// Hand-worked: the lowest of 3000, 5000, 4000 is 3000
test('baseline is the lowest month: [3000, 5000, 4000] gives 3000', () => {
  assert.equal(baseline([3000, 5000, 4000]), 3000);
});

// Hand-worked: sorted 3000, 4000, 5000. Position (3 - 1) x 0.2 = 0.4.
// 3000 + 0.4 x (4000 - 3000) = 3400
test('20th percentile of [3000, 5000, 4000] is 3400', () => {
  near(baseline([3000, 5000, 4000], 'p20'), 3400);
});

// Hand-worked: average 12000 / 3 = 4000; x 0.9 = 3600
test('suggested salary is the average x 0.9: [3000, 5000, 4000] gives 3600', () => {
  near(suggestedSalary([3000, 5000, 4000], 0.9), 3600);
});

// Hand-worked: shortfall 3600 - 3000 = 600; buffer 2 x 600 = 1200
test('buffer holds two months of the shortfall: 1200', () => {
  near(bufferTarget(3000, 3600), 1200);
});

// Hand-worked, budget 3000: Rent 1800 (left 1200), Car 900 (left 300),
// Phone 300 (left 0), Gym 50 gets nothing and is unfunded.
test('funding stops when the money runs out: Gym is unfunded at 3000', () => {
  const r = fundExpenses([
    { name: 'Rent', amount: 1800 },
    { name: 'Car', amount: 900 },
    { name: 'Phone', amount: 300 },
    { name: 'Gym', amount: 50 },
  ], 3000);
  assert.deepEqual(r.rows.map((x) => x.status), ['full', 'full', 'full', 'unfunded']);
  near(r.unfunded, 50);
  near(r.leftover, 0);
});

// Hand-worked, budget 2000: Rent 1800 (left 200), Car gets 200 of 900 (short 700),
// Phone and Gym get nothing.
test('a partly funded row shows what is still short', () => {
  const r = fundExpenses([
    { name: 'Rent', amount: 1800 },
    { name: 'Car', amount: 900 },
    { name: 'Phone', amount: 300 },
  ], 2000);
  assert.deepEqual(r.rows.map((x) => x.status), ['full', 'partial', 'unfunded']);
  near(r.rows[1].short, 700);
  near(r.unfunded, 1000);
});

// Hand-worked for [3000, 5000, 4000], Rent 1800 and Car 900, safety 0.9:
// baseline 3000, salary 3600, buffer 1200, one month (3000) below salary, both rows full, 300 left.
test('plan ties the parts together on a small case', () => {
  const p = plan([3000, 5000, 4000], [{ name: 'Rent', amount: 1800 }, { name: 'Car', amount: 900 }], { safety: 0.9 });
  near(p.baseline, 3000);
  near(p.salary, 3600);
  near(p.buffer, 1200);
  assert.equal(p.monthsBelow, 1);
  near(p.leftover, 300);
  near(p.unfunded, 0);
});

// Realistic case, the app default. Income sum 47,468.65; average 3,955.72; x 0.9 = 3,560.15.
// Lowest month 2,210.75. Expenses total 2,356.23. Rent, Hydro, gas, phone, car insurance
// take 1,792.25; Groceries gets 418.50 of 420 (short 1.50); transit and streaming get nothing.
// Unfunded = 2,356.23 - 2,210.75 = 145.48. Buffer = 2 x (3,560.15 - 2,210.75) = 2,698.80.
// Months below 3,560.15: 2,890.00, 2,210.75, 3,305.40, 2,475.60, 3,120.25 = 5.
test('default household: baseline, salary, buffer and unfunded amount', () => {
  const incomes = [4120.50, 2890.00, 5375.25, 3650.00, 2210.75, 6040.00, 3305.40, 2475.60, 4890.00, 3120.25, 5610.80, 3780.10];
  const expenses = [
    { name: 'Rent', amount: 1350 },
    { name: 'Hydro', amount: 118.40 },
    { name: 'Enbridge gas', amount: 96.25 },
    { name: 'Phone', amount: 85 },
    { name: 'Car insurance', amount: 142.60 },
    { name: 'Groceries', amount: 420 },
    { name: 'Transit pass', amount: 112 },
    { name: 'Streaming', amount: 31.98 },
  ];
  const p = plan(incomes, expenses);
  near(p.months, 12, 0);
  near(p.baseline, 2210.75);
  near(p.salary, 3560.15);
  near(p.buffer, 2698.80);
  assert.equal(p.monthsBelow, 5);
  near(p.totalExpenses, 2356.23);
  near(p.unfunded, 145.48);
  assert.equal(p.rows[5].status, 'partial');
  near(p.rows[5].funded, 418.50);
});

// 20th percentile of the same 12 months: sorted position 2.2 falls between 2,890.00 and 3,120.25,
// so 2,890.00 + 0.2 x 230.25 = 2,936.05
test('20th percentile on the default 12 months is 2,936.05', () => {
  near(baseline([4120.50, 2890.00, 5375.25, 3650.00, 2210.75, 6040.00, 3305.40, 2475.60, 4890.00, 3120.25, 5610.80, 3780.10], 'p20'), 2936.05);
});

test('empty inputs and negative amounts give zeros, never NaN', () => {
  const p = plan([], []);
  for (const v of [p.average, p.baseline, p.salary, p.buffer, p.totalExpenses, p.unfunded, p.leftover]) assert.equal(v, 0);
  assert.deepEqual(p.rows, []);
  const r = fundExpenses([{ name: 'Odd', amount: -5 }], 100);
  assert.equal(r.rows[0].funded, 0);
  assert.equal(r.rows[0].status, 'full');
});
