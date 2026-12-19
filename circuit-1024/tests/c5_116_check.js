/* 1.1.6 第五章：锁门、解锁、章内 11 关 */
const puppeteer = require('puppeteer-core');
const http = require('http'); const fs = require('fs'); const path = require('path');
const ROOT = path.join(__dirname, '..');
const SHOTS = require('os').tmpdir() + '/c1024-shots'; fs.mkdirSync(SHOTS, { recursive: true });
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/index.html';
  fs.readFile(path.join(ROOT, p), (e, b) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); res.end(b); });
});
(async () => {
  await new Promise(r => server.listen(7370, '127.0.0.1', r));
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--no-sandbox'] });
  const page = await b.newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.setViewport({ width: 390, height: 900, deviceScaleFactor: 2 });
  const boot = async () => {
    await page.goto('http://127.0.0.1:7370/index.html?debug=1', { waitUntil: 'load' });
    await sleep(800);
    if (await page.evaluate(() => { const x = document.getElementById('boot'); return !!x && getComputedStyle(x).display !== 'none'; })) { await page.evaluate(() => document.getElementById('boot').click()); await sleep(400); }
    if (await page.evaluate(() => { const o = document.getElementById('ovl'); return o && o.classList.contains('on'); })) { await page.evaluate(() => document.getElementById('howOk').click()); await sleep(250); }
  };
  await boot();
  const rail = await page.evaluate(() => [...document.querySelectorAll('.chapcard')].map(c => ({ id: c.getAttribute('data-chap'), lock: c.classList.contains('lockcap'), foot: c.querySelector('.cfoot') ? c.querySelector('.cfoot').textContent.trim() : '', stat: c.querySelector('.cfoot em') ? c.querySelector('.cfoot em').textContent : '' })));
  await page.evaluate(() => { const c = document.querySelector('.chapcard[data-chap="C5"]'); if (c) c.scrollIntoView({ inline: 'center', block: 'nearest' }); });
  await sleep(400);
  await page.screenshot({ path: SHOTS + '/c5-116-locked-390.png' });

  await page.evaluate(() => { const c = document.querySelector('.chapcard[data-chap="C5"]'); if (c) c.click(); });
  await sleep(700);
  const clicked = await page.evaluate(() => ({
    chapView: document.getElementById('chapterView') ? !document.getElementById('chapterView').hidden : null,
    toast: document.getElementById('toast') ? document.getElementById('toast').textContent : null
  }));

  await boot();
  await page.evaluate(() => document.querySelector('.chapcard[data-chap="C3"]').click());
  await sleep(500);
  await page.evaluate(() => document.querySelector('#chapLvGrid .lv[data-id="16B"]').click());
  await sleep(700);
  await page.evaluate(() => { [...document.querySelectorAll('#board .tile')].forEach(el => { const a = el.getAttribute('aria-label') || ''; if (a.indexOf('开关') >= 0 && a.indexOf('断开') >= 0) el.click(); }); });
  await sleep(300);
  const solved = await page.evaluate(() => window.__c1024.solve(400));
  await sleep(600);

  await boot();
  const rail2 = await page.evaluate(() => [...document.querySelectorAll('.chapcard')].map(c => ({ id: c.getAttribute('data-chap'), lock: c.classList.contains('lockcap') })));
  await page.evaluate(() => document.querySelector('.chapcard[data-chap="C5"]').click());
  await sleep(700);
  const c5 = await page.evaluate(() => ({
    crumb: document.getElementById('chapCrumb') ? document.getElementById('chapCrumb').textContent : null,
    stat: document.querySelector('.chapstat') ? document.querySelector('.chapstat').textContent : null,
    ids: [...document.querySelectorAll('#chapLvGrid .lv')].map(d => d.getAttribute('data-id')),
    locked: [...document.querySelectorAll('#chapLvGrid .lv.advlock')].length
  }));
  await page.screenshot({ path: SHOTS + '/c5-116-open-390.png' });
  console.log(JSON.stringify({ rail, clicked, solved, rail2, c5, errs }, null, 1));
  await b.close(); server.close();
})();
