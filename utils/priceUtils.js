function generateISBN(title) {
  let hash = 0;
  for (let i = 0; i < title.length; i++) {
    hash = (hash * 31 + title.charCodeAt(i)) >>> 0;
  }
  const num = (BigInt(hash) * 1000003n + 9780000000000n) % 9999999999999n;
  return String(num).padStart(13, '0');
}

/**
 * entries: [{ title, qty, prices: { Amazon, Flipkart, BooksIndia } }, ...]
 * returns: { totals: {Amazon,Flipkart,BooksIndia}, availability: {Amazon:boolean,...} }
 */
function summarizeTotals(entries) {
  const platforms = ['Amazon', 'Flipkart', 'BooksIndia'];
  const totals = { Amazon: 0, Flipkart: 0, BooksIndia: 0 };
  const availability = { Amazon: true, Flipkart: true, BooksIndia: true };

  for (const e of entries) {
    const qty = Number(e.qty) || 1;
    for (const p of platforms) {
      const price = e.prices[p];
      if (price == null) {
        availability[p] = false;
      } else {
        totals[p] += price * qty;
      }
    }
  }

  // If any price was missing for a platform, set total to null (not valid for choosing)
  for (const p of platforms) {
    if (!availability[p]) totals[p] = null;
    else totals[p] = Math.round(totals[p]); // round to integer INR
  }

  return { totals, availability };
}

module.exports = { generateISBN, summarizeTotals };
