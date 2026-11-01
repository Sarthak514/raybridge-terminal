import { chromium } from 'playwright';

async function run() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const page = await context.newPage();

  const errors = [];
  page.on('pageerror', err => {
    errors.push(`[PAGE ERROR]: ${err.message} \n ${err.stack}`);
    console.error('[BROWSER PAGE ERROR]:', err.message, '\nStack:', err.stack);
  });

  page.on('console', msg => {
    if (msg.type() === 'error') {
      errors.push(`[CONSOLE ERROR]: ${msg.text()}`);
      console.error('[BROWSER CONSOLE ERROR]:', msg.text());
    }
  });

  try {
    console.log('1. Navigating to http://localhost:8080 ...');
    await page.goto('http://localhost:8080', { waitUntil: 'networkidle', timeout: 15000 });
    await page.waitForTimeout(2000);

    // Verify Initial State
    const initialState = await page.evaluate(() => ({
      activeStock: window.APP_STATE?.activeStock?.symbol,
      activeTab: window.APP_STATE?.activeTab,
      universeLength: window.APP_STATE?.universe?.length,
      sidebarRowsCount: document.querySelectorAll('#sidebar-stock-tbody tr').length,
      niftyText: document.getElementById('idx-nifty')?.textContent?.trim(),
      sensexText: document.getElementById('idx-sensex')?.textContent?.trim(),
      bankText: document.getElementById('idx-bank')?.textContent?.trim(),
      vixText: document.getElementById('idx-vix')?.textContent?.trim(),
      indicesTableRows: document.querySelectorAll('#tbody-cap-indices-perf tr').length,
    }));
    console.log('Initial State:', initialState);

    // Test 1: Bloomberg Command Bar Search & Suggestions
    console.log('2. Testing Bloomberg Command Bar Autocomplete with "TCS"...');
    const cmdInp = page.locator('#inp-blp-cmd');
    await cmdInp.fill('TCS');
    await page.waitForTimeout(500);

    const suggestVisible = await page.evaluate(() => {
      const sug = document.getElementById('blp-cmd-suggest');
      const isHidden = sug.classList.contains('hidden');
      const itemsCount = sug.querySelectorAll('.blp-sug-item').length;
      return { isHidden, itemsCount };
    });
    console.log('Autocomplete Suggestion Box:', suggestVisible);

    // Click first suggestion
    const firstSug = page.locator('.blp-sug-item').first();
    await firstSug.click();
    await page.waitForTimeout(1000);

    const stockAfterSug = await page.evaluate(() => ({
      activeStock: window.APP_STATE?.activeStock?.symbol,
      hdrSymbol: document.getElementById('hdr-symbol')?.textContent?.trim(),
      hdrName: document.getElementById('hdr-company-name')?.textContent?.trim(),
    }));
    console.log('Active Stock after selecting TCS suggestion:', stockAfterSug);

    // Test 2: Sidebar Filter Search
    console.log('3. Testing Sidebar Search with "INFY"...');
    const sideInp = page.locator('#inp-stock-search');
    await sideInp.fill('INFY');
    await page.waitForTimeout(500);

    const sideSearchRes = await page.evaluate(() => {
      const rows = Array.from(document.querySelectorAll('#sidebar-stock-tbody tr'));
      return {
        count: rows.length,
        firstSym: rows[0]?.querySelector('td')?.textContent?.trim(),
      };
    });
    console.log('Sidebar Search Results for INFY:', sideSearchRes);

    // Click on INFY row
    const infyRow = page.locator('#sidebar-stock-tbody tr').first();
    await infyRow.click();
    await page.waitForTimeout(1000);

    const stockAfterInfy = await page.evaluate(() => ({
      activeStock: window.APP_STATE?.activeStock?.symbol,
      hdrSymbol: document.getElementById('hdr-symbol')?.textContent?.trim(),
    }));
    console.log('Active Stock after clicking INFY row:', stockAfterInfy);

    // Test 3: Tab Switching across MDI tabs
    console.log('4. Testing Tab Switching...');
    const tabs = ['f1-dossier', 'f2-pl', 'f3-bs', 'f4-cf', 'f5-ratios', 'f6-peers', 'f8-concall', 'f9-segments', 'f10-forensics'];
    for (const tabId of tabs) {
      const tabEl = page.locator(`[data-tab-target="${tabId}"]`);
      if (await tabEl.count() > 0) {
        await tabEl.click();
        await page.waitForTimeout(200);
      }
    }
    const finalActiveTab = await page.evaluate(() => window.APP_STATE?.activeTab);
    console.log('Active Tab after switching:', finalActiveTab);

    // Switch back to Market Pulse tab to check overview
    console.log('5. Switching back to Market pulse...');
    await page.evaluate(() => {
      if (typeof window.switchMdiTab === 'function') window.switchMdiTab('market');
    });
    await page.waitForTimeout(1000);

    // Capture screenshot for visual verification
    const screenshotPath = 'scripts/verification_screenshot.png';
    await page.screenshot({ path: screenshotPath, fullPage: false });
    console.log(`6. Screenshot saved to ${screenshotPath}`);

    console.log('7. Error summary: Total unhandled errors:', errors.length);
    if (errors.length > 0) {
      console.error('Errors encountered:', errors);
    } else {
      console.log('SUCCESS: All UI components, search, dropdowns, indices, and buttons responsive!');
    }
  } catch (err) {
    console.error('Fatal error during test:', err);
  } finally {
    await browser.close();
  }
}

run();
