const BasePage = require('./basePage');

class BuyBooksPage extends BasePage {
  constructor(page) {
    super(page);
    this.defaultHost = 'https://www.buybooksindia.com/';
  }

  async search(title) {
    try {
      await this.goto(this.defaultHost);
    } catch (err) {
      // try fallback - direct query param
      await this.goto(`${this.defaultHost}?s=${encodeURIComponent(title)}`);
    }

    // Try to find a search input and use it; if not, assume we're on query results page
    this.searchInput = this.page.locator('input[name="keyword"], input[type="text"]').first();
    if ((await this.searchInput.count()) > 0) {
      await this.safeFill(this.searchInput, title);
      await this.page.keyboard.press('Enter');
    }

    // recreate results locator after navigation
    this.resultItems = this.page.locator('.product-container');
  }

  async getPriceForTitle(title) {
    await this.resultItems.first().waitFor({ state: 'visible', timeout: 8000 }).catch(() => {});
    const count = await this.resultItems.count();
    const titleWords = title.toLowerCase().split(/\s+/).filter(Boolean);
    for (let i = 0; i < count; i++) {
      const item = this.resultItems.nth(i);
      const text = (await item.innerText()).toLowerCase();
      // require some match
      const matches = titleWords.filter(w => w.length > 3 && text.includes(w));
      if (matches.length === 0) continue;
      // find price by regex (₹ or Rs or numbers with commas)
      const priceMatch = text.match(/(₹|Rs\.?)\s*[\d,]+(\.\d+)?/i);
      if (priceMatch) {
        const raw = priceMatch[0];
        const digits = raw.replace(/[^\d]/g, '');
        if (digits) return Number(digits);
      }
      // fallback to common price selectors
      const priceSel = await item.locator('.price, .product-price').first().textContent().catch(() => '');
      if (priceSel) {
        const digits = (priceSel || '').replace(/[^\d]/g, '');
        if (digits) return Number(digits);
      }
    }
    return null;
  }
}

module.exports = BuyBooksPage;

