/* LAB-M 通关后：下一关进 30；再回第五章，教学卡应收起 */
const puppeteer = require('puppeteer-core');
const http = require('http'); const fs = require('fs'); const path = require('path');
const ROOT = path.join(__dirname, '..', 'site');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/index.html';
  fs.readFile(path.join(ROOT, p), (e, b) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); res.end(b); });
});
(async () => {
  await new Promise(r => server.listen(7372, '127.0.0.1', r));
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--no-sandbox'] });
  const page = await b.newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.setViewport({ width: 390, height: 900 });
  const boot = async () => {
    await page.goto('http://127.0.0.1:7372/index.html?debug=1', { waitUntil: 'load' });
    await sleep(800);
    if (await page.evaluate(() => { const x = document.getElementById('boot'); return !!x && getComputedStyle(x).display !== 'none'; })) { await page.evaluate(() => document.getElementById('boot').click()); await sleep(400); }
    if (await page.evaluate(() => { const o = document.getElementById('ovl'); return o && o.classList.contains('on'); })) { await page.evaluate(() => document.getElementById('howOk').click()); await sleep(250); }
  };
  await boot();
  await page.evaluate(() => document.querySelector('.chapcard[data-chap="C3"]').click());
  await sleep(450);
  await page.evaluate(() => document.querySelector('#chapLvGrid .lv[data-id="16B"]').click());
  await sleep(650);
  await page.evaluate(() => { [...document.querySelectorAll('#board .tile')].forEach(el => { const a = el.getAttribute('aria-label') || ''; if (a.indexOf('开关') >= 0 && a.indexOf('断开') >= 0) el.click(); }); });
  await sleep(250);
  await page.evaluate(() => window.__c1024.solve(400));
  await sleep(600);

  await boot();
  await page.waitForFunction(() => !!document.querySelector('.chapcard[data-chap="C5"]'), { timeout: 8000 });
  await page.evaluate(() => document.querySelector('.chapcard[data-chap="C5"]').click());
  await sleep(650);
  await page.evaluate(() => document.querySelector('#labRow .lv[data-id="LAB-M"]').click());
  await sleep(800);
  await page.evaluate(() => window.__c1024.solve(400));
  await sleep(900);
  const nextExists = await page.evaluate(() => !!document.getElementById('gwNext'));
  await page.evaluate(() => document.getElementById('gwNext').click());
  await sleep(900);
  const at30 = await page.evaluate(() => document.getElementById('hLv').textContent.trim());
  await boot();
  await page.waitForFunction(() => !!document.querySelector('.chapcard[data-chap="C5"]'), { timeout: 8000 });
  await page.evaluate(() => document.querySelector('.chapcard[data-chap="C5"]').click());
  await sleep(700);
  const afterClear = await page.evaluate(() => ({
    labCards: document.querySelectorAll('#labRow .lv').length,
    rulesInline: !!document.querySelector('.chap .labsteps'),
    details: !!document.querySelector('.chaprules')
  }));
  console.log(JSON.stringify({ nextExists, at30, afterClear, errs }, null, 1));
  await b.close(); server.close();
})();
