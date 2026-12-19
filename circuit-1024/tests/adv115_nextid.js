/* 1.1.5 门禁单测：nextId 在未解锁时跳过 30–40；通关 16B 后放行 */
const puppeteer = require('puppeteer-core');
const http = require('http'); const fs = require('fs'); const path = require('path');
const ROOT = path.join(__dirname, '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/index.html';
  fs.readFile(path.join(ROOT, p), (e, b) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); res.end(b); });
});
(async () => {
  await new Promise(r => server.listen(7369, '127.0.0.1', r));
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--no-sandbox'] });
  const page = await b.newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.setViewport({ width: 390, height: 900 });
  const boot = async () => {
    await page.goto('http://127.0.0.1:7369/index.html?debug=1', { waitUntil: 'load' });
    await sleep(800);
    if (await page.evaluate(() => { const x = document.getElementById('boot'); return !!x && getComputedStyle(x).display !== 'none'; })) { await page.evaluate(() => document.getElementById('boot').click()); await sleep(400); }
    if (await page.evaluate(() => { const o = document.getElementById('ovl'); return o && o.classList.contains('on'); })) { await page.evaluate(() => document.getElementById('howOk').click()); await sleep(250); }
  };
  await boot();
  const before = await page.evaluate(() => ({
    unlocked: window.__c1024.advUnlocked(),
    l30: window.__c1024.advLocked('30'),
    l29: window.__c1024.advLocked('29'),
    after18: window.__c1024.nextId('18'),
    after29: window.__c1024.nextId('29'),
    after40: window.__c1024.nextId('40'),
    after20: window.__c1024.nextId('20')
  }));

  // 通关 16B 后复查
  await page.evaluate(() => document.querySelector('.chapcard[data-chap="C3"]').click());
  await sleep(500);
  await page.evaluate(() => document.querySelector('#chapLvGrid .lv[data-id="16B"]').click());
  await sleep(700);
  await page.evaluate(() => { [...document.querySelectorAll('#board .tile')].forEach(el => { const a = el.getAttribute('aria-label') || ''; if (a.indexOf('开关') >= 0 && a.indexOf('断开') >= 0) el.click(); }); });
  await sleep(300);
  const solved = await page.evaluate(() => window.__c1024.solve(400));
  await sleep(600);
  const after = await page.evaluate(() => ({
    unlocked: window.__c1024.advUnlocked(),
    l30: window.__c1024.advLocked('30'),
    after29: window.__c1024.nextId('29'),
    after39: window.__c1024.nextId('39')
  }));
  console.log(JSON.stringify({ before, solved, after, errs }, null, 1));
  await b.close(); server.close();
})();
