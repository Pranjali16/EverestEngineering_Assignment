class BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    this.page = page;
  }

  async goto(url) {
    await this.page.goto(url, { waitUntil: 'domcontentloaded' });
  }

  async safeFill(locator, text) {
    await locator.waitFor({ state: 'visible', timeout: 8000 }).catch(() => {});
    await locator.fill(text).catch(() => {});
  }

  async safeClick(locator) {
    await locator.waitFor({ state: 'visible', timeout: 8000 }).catch(() => {});
    await locator.click().catch(() => {});
  }
}

module.exports = BasePage;
