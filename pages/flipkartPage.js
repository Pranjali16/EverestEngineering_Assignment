// // pages/FlipkartPage.js
// const BasePage = require('./basePage');

// class FlipkartPage extends BasePage {
//   constructor(page) {
//     super(page);
//     this.searchInput = page.locator('input[name="q"]');
//     this.resultCard = page.locator('div._1AtVbE'); // generic container
//   }

//   async search(title) {
//     await this.goto('https://www.flipkart.com/');
//     // close login popup if visible
//     const closeBtn = this.page.locator('button._2KpZ6l._2doB4z').first();
//     if (await closeBtn.count() > 0) await closeBtn.click().catch(() => {});
//     await this.safeFill(this.searchInput, title);
//     await this.page.keyboard.press('Enter');
//     await this.page.waitForLoadState('networkidle');
//   }

//   async getPriceForTitle(title) {
//     await this.resultCard.first().waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
//     const count = await this.resultCard.count();
//     for (let i = 0; i < count; i++) {
//       const card = this.resultCard.nth(i);
//       const txt = (await card.innerText()).toLowerCase();
//       if (txt.includes(title.toLowerCase().split(' ')[0])) {
//         const priceText = await card.locator('div._30jeq3').first().textContent().catch(() => '');
//         if (priceText) return Number(priceText.replace(/[^0-9]/g, ''));
//       }
//     }
//     return null;
//   }
// }

// module.exports = FlipkartPage;


// pages/FlipkartPage.js
const BasePage = require('./basePage');

class FlipkartPage extends BasePage {
  constructor(page) {
    super(page);
    // do NOT store result-specific locators here across navigations
    this.searchSelector = 'input[name="q"]';
  }

  async search(title) {
    await this.goto('https://www.flipkart.com/');
    // close login popup if present
    const closeBtn = this.page.locator('button._2KpZ6l._2doB4z').first();
    if (await closeBtn.count() > 0) await closeBtn.click().catch(() => {});
    const input = this.page.locator(this.searchSelector);
    await this.safeFill(input, title);
    await this.page.keyboard.press('Enter');
    this.resultCards = this.page.locator('div.slAVV4');
  }

  /**
   * - pick the first that has reasonable title match
   * - extract price by regex for INR formats (₹ or Rs or digits with commas)
   */
  async getPriceForTitle(title) {
    // wait briefly for results
    await this.resultCards.first().waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
    const count = await this.resultCards.count();
    const titleWords = title.toLowerCase().split(/\s+/).filter(Boolean);
    for (let i = 0; i < count; i++) {
      const card = this.resultCards.nth(i);
      const text = (await card.innerText()).toLowerCase();
      // require at least one meaningful word match (preferably two words intersecting)
      const matches = titleWords.filter(w => w.length > 3 && text.includes(w));
      if (matches.length === 0) continue;
      // find INR price in the card text
      const priceMatch = text.match(/(₹|Rs\.?)\s*[\d,]+(\.\d+)?/i);
      if (priceMatch) {
        const raw = priceMatch[0];
        const digits = raw.replace(/[^\d]/g, '');
        if (digits) return Number(digits);
      } else {
        // fallback: check for common price selector inside card
        const selPrice = await card.locator('div.Nx9bqj').first().textContent().catch(() => '');
        if (selPrice) {
          const digits = (selPrice || '').replace(/[^\d]/g, '');
          if (digits) return Number(digits);
        }
      }
    }
    return null;
  }
}

module.exports = FlipkartPage;
