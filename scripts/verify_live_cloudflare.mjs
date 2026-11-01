import { chromium } from 'playwright';

async function testLiveUI() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const page = await context.newPage();

  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  page.on('console', msg => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  console.log('Navigating to live Cloudflare URL: https://raybridge-terminal.pages.dev ...');
  await page.goto('https://raybridge-terminal.pages.dev', { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(4000);

  const title = await page.title();
  const blpInput = await page.$('#inp-blp-cmd');
  const goBtn = await page.$('#btn-blp-go');
  const marketActive = await page.$('.tab-btn.active');
  const activeText = marketActive ? await marketActive.innerText() : 'none';

  console.log('Live UI Verification:');
  console.log('- Page Title:', title);
  console.log('- Bloomberg Command Input (#inp-blp-cmd) present:', Boolean(blpInput));
  console.log('- <GO> Button present:', Boolean(goBtn));
  console.log('- Active Tab:', activeText);
  console.log('- Console/Page Errors Count:', errors.length);

  // Take screenshot
  const screenshotPath = 'scripts/live_cloudflare_screenshot.png';
  await page.screenshot({ path: screenshotPath });
  console.log('Screenshot saved to:', screenshotPath);

  await browser.close();
}

testLiveUI().catch(err => console.error('Playwright live test failed:', err));
