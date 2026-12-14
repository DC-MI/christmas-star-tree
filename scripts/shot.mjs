import puppeteer from 'file:///D:/workspace/christmas-tree-vue/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js';

const url = process.argv[2] || 'http://localhost:4178/?auto&static';
const w = parseInt(process.argv[3] || '1440', 10);
const h = parseInt(process.argv[4] || '900', 10);
const out = process.argv[5] || 'preview/desktop.png';

const browser = await puppeteer.connect({
  browserURL: 'http://127.0.0.1:9222',
  defaultViewport: { width: w, height: h, deviceScaleFactor: 1 },
});

const page = await browser.newPage();
await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
const logs = [];
page.on('console', (m) => logs.push(`[${m.type()}] ${m.text()}`));
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}\n${e.stack}`));
page.on('requestfailed', (r) => logs.push(`[reqfail] ${r.url()} ${r.failure()?.errorText}`));

await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
await new Promise((r) => setTimeout(r, 4000));
const clip = process.argv[6];
if (clip) {
  const [x, y, cw, ch] = clip.split(',').map(Number);
  await page.screenshot({ path: out, clip: { x, y, width: cw, height: ch }, captureBeyondViewport: false });
} else {
  await page.screenshot({ path: out });
}
console.log(logs.join('\n') || '(no console output)');
await page.close();
await browser.disconnect();
