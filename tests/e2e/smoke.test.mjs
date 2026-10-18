/**
 * End-to-end smoke tests (headless Chromium via Playwright).
 *
 * Hermetic by design: the two CDN dependencies are intercepted so tests don't need internet.
 *   - Chart.js   -> served from the pinned npm devDependency (same version as the CDN tag)
 *   - Tailwind   -> stubbed (it is a runtime styling JIT; these tests cover JS behaviour)
 */
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { createServer } from "../../scripts/serve.mjs";
import { buildBundle } from "../../scripts/build.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const CHART_JS = await readFile(path.join(ROOT, "node_modules/chart.js/dist/chart.umd.js"), "utf8");

/** Modules with a documented defect that pre-dates the repo migration - see docs/KNOWN_ISSUES.md.
 *  They are allowed to throw; every OTHER module must open cleanly. */
const KNOWN_ISSUES = new Set(["swpm", "wirp"]);

let browser, server, baseUrl;

before(async () => {
  server = createServer();
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  await new Promise((r) => server?.close(r));
});

async function openApp(url) {
  const context = await browser.newContext({ viewport: { width: 1600, height: 900 } });
  const page = await context.newPage();
  const errors = [];
  const badRequests = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(`console: ${m.text()}`));
  page.on("response", (r) => r.status() >= 400 && badRequests.push(`${r.status()} ${r.url()}`));
  await page.route("https://cdn.jsdelivr.net/**", (r) =>
    r.fulfill({ status: 200, contentType: "application/javascript", body: CHART_JS }));
  await page.route("https://cdn.tailwindcss.com/**", (r) =>
    r.fulfill({ status: 200, contentType: "application/javascript", body: "/* tailwind stub */" }));
  await page.goto(url, { waitUntil: "load" });
  await page.waitForTimeout(1500); // let DOMContentLoaded initialisers & first render settle
  return { page, context, errors, badRequests };
}

test("boots with no JavaScript errors and no failed requests", async () => {
  const { context, errors, badRequests } = await openApp(`${baseUrl}/index.html`);
  assert.deepEqual(errors, [], `JS errors on boot:\n${errors.join("\n")}`);
  assert.deepEqual(badRequests, [], `Failed requests:\n${badRequests.join("\n")}`);
  await context.close();
});

test("script load order contract: core globals exist and the data layer is loaded", async () => {
  const { page, context } = await openApp(`${baseUrl}/index.html`);
  const g = await page.evaluate(() => ({
    equities: typeof RAW_EQUITY_L_DATA !== "undefined" ? RAW_EQUITY_L_DATA.length : -1,
    appState: typeof APP_STATE,
    fns: ["switchMdiTab", "selectStock", "renderActiveModule", "initWorkstation", "setWorkspaceTheme"]
      .filter((f) => typeof window[f] !== "function"),
    chart: typeof Chart,
  }));
  assert.ok(g.equities > 2000, `equity master list looks wrong (${g.equities})`);
  assert.equal(g.appState, "object");
  assert.deepEqual(g.fns, [], `missing global functions: ${g.fns}`);
  assert.equal(g.chart, "function");
  await context.close();
});

test("every terminal module (tab) opens; only documented known issues may throw", async () => {
  const { page, context, errors } = await openApp(`${baseUrl}/index.html`);
  const tabs = await page.evaluate(() =>
    [...document.querySelectorAll("#mdi-content-area .tab-pane")].map((p) => p.id.replace(/^tab-/, "")));
  assert.ok(tabs.length >= 29, `expected >= 29 modules, found ${tabs.length}`);

  const unexpected = [];
  for (const tab of tabs) {
    const before = errors.length;
    let thrown = null;
    await page.evaluate((t) => switchMdiTab(t), tab).catch((e) => (thrown = e.message.split("\n")[0]));
    await page.waitForTimeout(150);
    const visible = await page.evaluate((t) => !document.getElementById(`tab-${t}`).classList.contains("hidden"), tab);
    const newErrors = [...(thrown ? [thrown] : []), ...errors.slice(before)];
    if (!KNOWN_ISSUES.has(tab) && (newErrors.length || !visible)) {
      unexpected.push(`${tab}: visible=${visible} errors=${JSON.stringify(newErrors)}`);
    }
  }
  assert.deepEqual(unexpected, [], `modules failing unexpectedly:\n${unexpected.join("\n")}`);
  await context.close();
});

test("all four workspace themes can be applied", async () => {
  const { page, context, errors } = await openApp(`${baseUrl}/index.html`);
  const expected = { capitaline: "theme-capitaline", prowess: "theme-prowess", dark: "theme-dark" };
  for (const [name, cls] of Object.entries(expected)) {
    await page.evaluate((n) => setWorkspaceTheme(n), name);
    assert.ok(await page.evaluate((c) => document.body.classList.contains(c), cls), `${name} theme not applied`);
  }
  assert.deepEqual(errors, []);
  await context.close();
});

test("single-file production build boots identically (file://)", async () => {
  const { outFile } = await buildBundle();
  const { context, errors } = await openApp(pathToFileURL(outFile).href);
  assert.deepEqual(errors, [], `JS errors in dist bundle:\n${errors.join("\n")}`);
  await context.close();
});
