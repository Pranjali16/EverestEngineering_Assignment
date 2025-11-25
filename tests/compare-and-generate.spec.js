// tests/compare_and_generate.spec.js
const { test, expect } = require('@playwright/test');
const AmazonPage = require('../pages/amazonPage');
const FlipkartPage = require('../pages/flipkartPage');
const BuyBooksPage = require('../pages/buyBooksPage');
const { readBookList } = require('../utils/csvReader');
const { generateISBN, summarizeTotals } = require('../utils/priceUtils');
const fs = require('fs');
const path = require('path');

const CSV_PATH = 'bookList.csv';
const OUTPUT_JSON = path.resolve('output', 'book_price_report.json');

test('Compare book prices and generate JSON report', async ({ page }) => {
  // read input CSV
  const books = readBookList(CSV_PATH); // [{title, qty}]

  const amazon = new AmazonPage(page);
  const flipkart = new FlipkartPage(page);
  const buybooks = new BuyBooksPage(page);

  const entries = [];

  for (const b of books) {
    const title = b.title;
    const qty = b.qty || 1;

    // Amazon
    await amazon.search(title);
    const aPrice = await amazon.getPriceForTitle(title);

    // Flipkart
    await flipkart.search(title);
    const fPrice = await flipkart.getPriceForTitle(title);

    // BuyBooksIndia
    await buybooks.search(title);
    const bbPrice = await buybooks.getPriceForTitle(title);

    entries.push({
      title,
      qty,
      prices: {
        Amazon: aPrice,
        Flipkart: fPrice,
        BooksIndia: bbPrice
      }
    });
  }

  // Build output JSON structure
  const output = {};
  const summaryEntries = [];

  for (const e of entries) {
    const isbn = generateISBN(e.title);
    output[isbn] = {
      'Book Name': e.title,
      Publisher: null,
      Author: null,
      Qty: e.qty,
      Amazon: { Price: e.prices.Amazon, 'Is available': e.prices.Amazon != null },
      Flipkart: { Price: e.prices.Flipkart, 'Is available': e.prices.Flipkart != null },
      BooksIndia: { Price: e.prices.BooksIndia, 'Is available': e.prices.BooksIndia != null }
    };
    summaryEntries.push({ title: e.title, qty: e.qty, prices: { Amazon: e.prices.Amazon, Flipkart: e.prices.Flipkart, BooksIndia: e.prices.BooksIndia } });
  }

  const { totals, availability } = summarizeTotals(summaryEntries);

  // Determine chosen platform per problem rules:
  // a) all books available on all sites -> pick min total
  // b) if a book unavailable on one site, choose platform where all books are available
  // c) ignore scenario where no platform has all books
  const platforms = ['Amazon', 'Flipkart', 'BooksIndia'];
  const platformsWithAllAvailable = platforms.filter(p => availability[p]);

  let conclusion = {
    chosenPlatform: null,
    totals,
    availability,
    note: ''
  };

  if (platformsWithAllAvailable.length === 3) {
    // all available on all, pick cheapest total
    const sorted = platforms.slice().sort((a, b) => totals[a] - totals[b]);
    conclusion.chosenPlatform = sorted[0];
    conclusion.note = 'All books available on all platforms; picked platform with lowest total cost.';
  } else if (platformsWithAllAvailable.length >= 1) {
    // choose any platform where all books are available (choose cheapest among them)
    const sorted = platformsWithAllAvailable.sort((a, b) => totals[a] - totals[b]);
    conclusion.chosenPlatform = sorted[0];
    conclusion.note = 'Some platforms missing books; selected platform(s) with all books available.';
  } else {
    conclusion.note = 'No platform has all books available — per assumption this scenario is ignored.';
  }

  // Prepare final json object
  const final = {
    generatedAt: new Date().toISOString(),
    books: output,
    totals,
    availability,
    conclusion
  };

  // ensure output dir
  const outDir = path.dirname(OUTPUT_JSON);
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

  fs.writeFileSync(OUTPUT_JSON, JSON.stringify(final, null, 2), 'utf-8');

  // basic assertions so test fails if nothing produced
  expect(fs.existsSync(OUTPUT_JSON)).toBeTruthy();

  // log short summary
  console.log('Report written to:', OUTPUT_JSON);
  console.log('Totals:', totals);
  console.log('Chosen platform:', conclusion.chosenPlatform, '-', conclusion.note);
});