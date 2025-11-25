Files included:
- playwright.config.ts
- pages/*.js (POM)
- tests/compare-and-generate.spec.ts
- utils/*.js
- bookList.csv

To run locally:
1. npm init playwright@latest
2. npx playwright test --project=headless

Output JSON will be written to `output/book_price_report.json`.

To run locally (example steps):
1. npm install
2. npm run install:playwright
3. npm run test:headless   # or npm run test:headed
4. HTML report at playwright-report/