import puppeteer from 'file:///D:/workspace/christmas-tree-vue/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js';

// 用法: node scripts/probe.mjs <url> <out.png> [执行前运行的 JS 表达式] [等待秒数]
const url = process.argv[2] || 'http://localhost:5173/?p=0.72';
const out = process.argv[3] || 'preview/probe.png';
const script = process.argv[4] || '';
const wait = parseFloat(process.argv[5] || '4');
const W = parseInt(process.env.SHOT_W || '1440', 10);
const H = parseInt(process.env.SHOT_H || '900', 10);

const browser = await puppeteer.connect({
  browserURL: 'http://127.0.0.1:9222',
  defaultViewport: { width: W, height: H, deviceScaleFactor: 1 },
});

const page = await browser.newPage();
await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
const logs = [];
page.on('console', (m) => { if (m.type() === 'error') logs.push(`[error] ${m.text()}`); });
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));

await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
await new Promise((r) => setTimeout(r, wait * 1000));

if (script) {
  const res = await page.evaluate((code) => {
    try {
      // eslint-disable-next-line no-eval
      return String(eval(code));
    } catch (e) {
      return `EVAL_ERROR: ${e.message}`;
    }
  }, script);
  console.log('eval =>', res);
  await new Promise((r) => setTimeout(r, 1200));
}

await page.screenshot({ path: out, ...(process.argv[6] ? (() => {
  const [x, y, cw, ch] = process.argv[6].split(',').map(Number);
  return { clip: { x, y, width: cw, height: ch }, captureBeyondViewport: false };
})() : {}) });
console.log(logs.join('\n') || '(no errors)');
await page.close();
await browser.disconnect();
