import { chromium } from 'playwright';

async function run() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  page.on('pageerror', err => {
    console.error('[BROWSER PAGE ERROR]:', err.message, '\nStack:', err.stack);
  });

  page.on('console', msg => {
    if (msg.type() === 'error') {
      console.error('[BROWSER CONSOLE ERROR]:', msg.text());
    } else {
      console.log('[BROWSER LOG]:', msg.text());
    }
  });

  try {
    console.log('Navigating to http://localhost:8080 ...');
    await page.goto('http://localhost:8080', { waitUntil: 'load', timeout: 10000 });
    await page.waitForTimeout(2000);

    const appStateExists = await page.evaluate(() => typeof window.APP_STATE !== 'undefined');
    console.log('window.APP_STATE exists:', appStateExists);

    if (appStateExists) {
      const stateSummary = await page.evaluate(() => ({
        universeLength: window.APP_STATE?.universe?.length,
        activeStock: window.APP_STATE?.activeStock?.symbol,
        activeTab: window.APP_STATE?.activeTab,
      }));
      console.log('APP_STATE Summary:', stateSummary);
    }
  } catch (err) {
    console.error('Error during run:', err);
  } finally {
    await browser.close();
  }
}

run();
