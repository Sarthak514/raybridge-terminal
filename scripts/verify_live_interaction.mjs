import { chromium } from 'playwright';

async function testInteraction() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const page = await context.newPage();

  const errors = [];
  page.on('pageerror', err => errors.push(err.message));

  console.log('Testing interaction on live site: https://raybridge-terminal.pages.dev ...');
  await page.goto('https://raybridge-terminal.pages.dev', { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(3000);

  // Type RELIANCE into #inp-blp-cmd
  console.log('Typing RELIANCE into Bloomberg command input...');
  await page.fill('#inp-blp-cmd', 'RELIANCE');
  await page.waitForTimeout(1000);

  // Check if suggest dropdown appears
  const suggestVisible = await page.$eval('#blp-cmd-suggest', el => !el.classList.contains('hidden'));
  console.log('Suggestion dropdown visible on typing:', suggestVisible);

  // Click <GO>
  console.log('Clicking <GO> button...');
  await page.click('#btn-blp-go');
  await page.waitForTimeout(3000);

  // Check active stock in terminal header
  const footerStatus = await page.$eval('#terminal-footer-status', el => el.innerText).catch(() => 'unknown');
  console.log('Footer status text:', footerStatus);

  // Click Dossier tab <F1>
  console.log('Clicking <F1> DOSSIER tab...');
  const f1Btn = await page.$('button[data-fkey="F1"], #tab-btn-dossier, .fkey-btn:has-text("<F1>")');
  if (f1Btn) {
    await f1Btn.click();
    await page.waitForTimeout(3000);
    console.log('Clicked F1 Dossier tab');
  }

  // Take screenshot of company view
  const companyScreenshot = 'scripts/live_company_dossier.png';
  await page.screenshot({ path: companyScreenshot });
  console.log('Saved company view screenshot to:', companyScreenshot);

  console.log('Interaction test completed with', errors.length, 'page errors.');
  await browser.close();
}

testInteraction().catch(err => console.error('Interaction test failed:', err));
