const { chromium } = require('@playwright/test');

const CDP_HTTP = 'http://localhost:9222';
const PUBLIC_DIR = '/Users/sasha/www/gisto-website/public';

const SNIPPETS = [
  { id: 9,  snippet: '185ab8f49dd4fc1eb3449f0916a665ac' },
  { id: 10, snippet: '556ba19f2d42c63af4e4e1c8d45da6eb' },
  { id: 11, snippet: '0b425d9f62662df9a8d0cf9070c08770' },
  { id: 12, snippet: '036e5f8ae37ea03a8ac370a48dd50031' },
];

async function getWsEndpoint() {
  const res = await fetch(`${CDP_HTTP}/json/version`);
  const data = await res.json();
  return data.webSocketDebuggerUrl;
}

(async () => {
  const wsEndpoint = await getWsEndpoint();
  const browser = await chromium.connectOverCDP(wsEndpoint);
  const contexts = browser.contexts();
  const context = contexts.length > 0 ? contexts[0] : await browser.newContext();
  const page = await context.newPage();
  await page.setViewportSize({ width: 1280, height: 800 });

  for (const { id, snippet } of SNIPPETS) {
    for (const scheme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(`/snippets/${snippet}`);
      await page.waitForTimeout(2000);
      await page.screenshot({
        path: `${PUBLIC_DIR}/app${id}-${scheme}.png`,
        fullPage: false,
      });
      console.log(`Saved app${id}-${scheme}.png`);
    }
  }

  await browser.close();
  console.log('Done');
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
