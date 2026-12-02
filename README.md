# Irregular Income Budget

Budget on your worst month, not your best. Built for freelancers and commission earners.

**Live demo: [essa-shakeel.github.io/irregular-income-budget/](https://essa-shakeel.github.io/irregular-income-budget/)**

[![Irregular Income Budget screenshot](assets/preview.png)](https://essa-shakeel.github.io/irregular-income-budget/)

[![tests](https://github.com/Essa-Shakeel/irregular-income-budget/actions/workflows/test.yml/badge.svg)](https://github.com/Essa-Shakeel/irregular-income-budget/actions/workflows/test.yml) ![license: MIT](https://img.shields.io/badge/license-MIT-blue) ![dependencies: 0](https://img.shields.io/badge/dependencies-0-brightgreen)

Tool #10 of **[Finance 100](https://github.com/Essa-Shakeel/finance-100)**: 100 free, open-source money tools by [Essa Shakeel](https://www.essashakeel.com). Category: Budgeting & Cash Flow.

## Features

- Takes the last 12 months of income and finds the lowest month, or the 20th percentile
- Pays expenses in priority order from that baseline and marks each row full, partial or unfunded
- Suggests a steady monthly pay from the 12-month average
- Sizes a buffer of two months of the gap between suggested pay and the baseline
- Line chart of monthly income against the baseline

## How it works

Baseline is the lowest month (or the 20th percentile). Suggested pay is `average x 0.9`. Buffer is `2 x (suggested pay - baseline)`. Each expense is funded from the baseline in list order, with `funded = min(amount, money left)`.

The full method, assumptions and limits are on the page under **How it works**.

## Run it locally

No build step and no dependencies. It is plain HTML, CSS and JavaScript modules.

```bash
git clone https://github.com/Essa-Shakeel/irregular-income-budget.git
cd irregular-income-budget
npx serve .            # or: python -m http.server 8000
```

Then open the URL it prints. Browsers block JavaScript modules on `file://`, so you need a local server rather than double-clicking `index.html`.

## Tests

```bash
node --test "test/*.test.mjs"
```

All the math lives in `js/calc.js` as pure functions with unit tests in `test/`. `js/app.js` connects them to the page, and GitHub Actions runs the tests on every push.

```
index.html        page and inputs
js/calc.js        the finance math (pure, tested)
js/app.js         UI wiring
js/fin.js         shared finance helpers (PMT, NPV, IRR, ...)
js/ui.js          formatting, forms, CSV, local storage
js/chart.js       tiny canvas charts, no libraries
test/             node:test unit tests
```

## Privacy

Everything runs in your browser. No accounts, no tracking, no server: nothing you type leaves your device.

## Disclaimer

This is an educational tool, not financial, tax, legal or investment advice. Check the results against official sources or a qualified professional before you make decisions.

## Contributing

Issues and pull requests are welcome. Keep the zero-dependency approach and add a test for any change to `js/calc.js`.

## License

[MIT](LICENSE) © 2026 [Essa Shakeel](https://www.essashakeel.com)
