// Budget on the worst months of irregular income. Pure math, no DOM: unit-tested in Node.
import { mean, percentile, round2, sum } from './fin.js';

const nonNeg = (x) => Math.max(0, Number(x) || 0);

/**
 * Budget baseline: the lowest month, or the 20th percentile when method is 'p20'.
 * Income below the baseline is what the budget must survive without help.
 */
export function baseline(incomes, method = 'lowest') {
  const xs = (incomes || []).map(nonNeg);
  if (!xs.length) return 0;
  return method === 'p20' ? percentile(xs, 0.2) : Math.min(...xs);
}

/** Steady monthly pay to pay yourself: the 12-month average times the safety share (0.9 = 90%). */
export function suggestedSalary(incomes, safety = 0.9) {
  const xs = (incomes || []).map(nonNeg);
  return xs.length ? mean(xs) * nonNeg(safety) : 0;
}

/** Cash to hold back: two months of the gap between the suggested salary and the baseline. */
export function bufferTarget(baseValue, salary) {
  return 2 * Math.max(0, nonNeg(salary) - nonNeg(baseValue));
}

/**
 * Pay expenses in priority order from one month's budget. Each row gets what is left
 * after the rows above it, so the last rows are the first to go unfunded.
 * expenses: [{ name, amount }], first row first.
 */
export function fundExpenses(expenses, budget) {
  let left = nonNeg(budget);
  const rows = (expenses || [])
    .filter((e) => (e.name && String(e.name).trim()) || nonNeg(e.amount) > 0)
    .map((e) => {
      const amount = nonNeg(e.amount);
      const funded = round2(Math.min(amount, left));
      left = round2(left - funded);
      const short = round2(amount - funded);
      const status = short <= 0 ? 'full' : funded > 0 ? 'partial' : 'unfunded';
      return { name: (e.name || '').trim() || 'Untitled', amount, funded, short, status };
    });
  const totalExpenses = sum(rows.map((r) => r.amount));
  return {
    rows,
    leftover: left,
    totalExpenses,
    unfunded: round2(totalExpenses - sum(rows.map((r) => r.funded))),
  };
}

/**
 * Full plan from the last 12 months of income and a priority list of monthly expenses.
 * opts: { method: 'lowest' | 'p20', safety: fraction, default 0.9 }.
 */
export function plan(incomes, expenses, opts = {}) {
  const xs = (incomes || []).map(nonNeg);
  const base = baseline(xs, opts.method);
  const salary = suggestedSalary(xs, opts.safety ?? 0.9);
  return {
    months: xs.length,
    average: xs.length ? mean(xs) : 0,
    baseline: base,
    salary,
    shortfall: Math.max(0, salary - base),
    buffer: bufferTarget(base, salary),
    monthsBelow: xs.filter((x) => x < salary).length,
    ...fundExpenses(expenses, base),
  };
}
