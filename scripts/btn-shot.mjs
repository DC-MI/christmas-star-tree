import puppeteer from 'file:///D:/workspace/christmas-tree-vue/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js';

const base = 'http://localhost:5179/';
const browser = await puppeteer.connect({
  browserURL: 'http://127.0.0.1:9222',
  defaultViewport: { width: 1440, height: 900, deviceScaleFactor: 2 },
});

const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 });
const logs = [];
page.on('console', (m) => logs.push(`[${m.type()}] ${m.text()}`));
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));

await page.goto(base, { waitUntil: 'domcontentloaded', timeout: 60000 });
await new Promise((r) => setTimeout(r, 6000));

async function shot(sel, out, pad = 46) {
  const box = await page.$eval(sel, (el) => {
    const r = el.getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height };
  });
  const clip = {
    x: Math.max(0, box.x - pad),
    y: Math.max(0, box.y - pad),
    width: Math.min(1440 - Math.max(0, box.x - pad), box.w + pad * 2),
    height: Math.min(900 - Math.max(0, box.y - pad), box.h + pad * 2),
  };
  await page.screenshot({ path: out, clip });
  return box;
}

const g = await shot('#gateEnter', 'preview/btn-gate.png');
console.log('gate box', JSON.stringify(g));

await page.evaluate(() => window.__app.scroll.setProgress(1));
await new Promise((r) => setTimeout(r, 3500));
const r = await shot('#replay', 'preview/btn-replay.png', 56);
console.log('replay box', JSON.stringify(r));

console.log(logs.join('\n') || '(no console output)');
await page.close();
await browser.disconnect();
