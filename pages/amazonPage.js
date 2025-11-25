// pages/AmazonPage.js
const BasePage = require('./basePage');

class AmazonPage extends BasePage {
  constructor(page) {
    super(page);
    this.searchInput = page.locator('input#twotabsearchtextbox');
    this.searchBtn = page.locator('input#nav-search-submit-button');
    this.results = page.locator('[data-component-type="s-search-result"]');
  }

  async search(title) {
    await this.goto('https://www.amazon.in/');
    await this.safeFill(this.searchInput, title);
    await this.safeClick(this.searchBtn);
  }

  async getPriceForTitle(title) {
    let whole='';
    let fraction='';
    await this.results.first().waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
    const count = await this.results.count();
    for (let i = 0; i < count; i++) {
      const card = this.results.nth(i);
      const cardText = (await card.innerText()).toLowerCase();
      // contains the first word of title
      if (cardText.includes(title.toLowerCase().split(' ')[0])) {
        whole = await card.locator('.a-price-whole').first().textContent().catch(() => '');
        // Check if fraction exists — if not, skip it
      if (await card.locator('.a-price-fraction').count() > 0) {
        fraction = await card.locator('.a-price-fraction').first().textContent().catch(() => '');
      }
        const combined = `${whole || ''}${fraction || ''}`.replace(/[^0-9]/g, '');
        if (combined) return Number(combined);
      }
    }
    return null;
  }
}

module.exports = AmazonPage;
