/* 前三章新关 03B/10B/16B：进关→合闸→摆正→截图 */
const puppeteer = require('puppeteer-core');
const http = require('http'); const fs = require('fs'); const path = require('path');
const ROOT = path.join(__dirname, '..');
const SHOTS = require('os').tmpdir() + '/c1024-shots'; fs.mkdirSync(SHOTS, { recursive: true });
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/index.html';
  fs.readFile(path.join(ROOT, p), (e, b) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); res.end(b); });
});
const state = page => page.evaluate(() => {
  const L = window.__c1024.getL(), lit = window.__c1024.lit(L);
  return { lv: document.getElementById('hLv').textContent,
    powered: document.getElementById('hProgK').textContent.replace(/\s+/g, ' ').trim(),
    win: document.getElementById('board').className.indexOf('win') >= 0,
    terms: L.cells.map((c, i) => c.term ? (lit[i] ? 1 : 0) : null).filter(v => v !== null),
    par: L.par, sw: L.cells.filter(c => c.sw).length, locked: L.cells.filter(c => c.locked).length };
});
(async () => {
  await new Promise(r => server.listen(7362, '127.0.0.1', r));
  const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox'] });
  const page = await b.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await page.setViewport({ width: 390, height: 900, deviceScaleFactor: 2 });
  const out = [];
  for (const [chap, no] of [['C1', '03B'], ['C2', '10B'], ['C3', '16B']]) {
    await page.goto('http://127.0.0.1:7362/index.html?debug=1', { waitUntil: 'load' });
    await sleep(800);
    if (await page.evaluate(() => { const x = document.getElementById('boot'); return !!x && getComputedStyle(x).display !== 'none'; })) { await page.evaluate(() => document.getElementById('boot').click()); await sleep(400); }
    if (await page.evaluate(() => { const o = document.getElementById('ovl'); return o && o.classList.contains('on'); })) { await page.evaluate(() => document.getElementById('howOk').click()); await sleep(250); }
    await page.evaluate(c => { const el = document.querySelector('.chapcard[data-chap="' + c + '"]'); if (el) el.click(); }, chap);
    await sleep(500);
    const listCount = await page.evaluate(() => document.querySelectorAll('#chapLvGrid .lv').length);
    const hasIt = await page.evaluate(no => !!document.querySelector('#chapLvGrid .lv[data-id="' + no + '"]'), no);
    await page.evaluate(no => { const d = document.querySelector('#chapLvGrid .lv[data-id="' + no + '"]'); if (d) d.click(); }, no);
    await sleep(700);
    const s0 = await state(page);
    await page.evaluate(() => {
      [...document.querySelectorAll('#board .tile')].forEach(el => {
        const a = el.getAttribute('aria-label') || '';
        if (a.indexOf('开关') >= 0 && a.indexOf('断开') >= 0) el.click();
      });
    });
    await sleep(350);
    const solved = await page.evaluate(() => window.__c1024.solve(400));
    await sleep(600);
    const s1 = await state(page);
    await page.screenshot({ path: SHOTS + '/multi114-' + no + '-390.png' });
    out.push({ chap, no, listCount, hasIt, s0, solved, s1 });
  }
  // 第一章列表（含 03B）
  await page.goto('http://127.0.0.1:7362/index.html?debug=1', { waitUntil: 'load' });
  await sleep(700);
  if (await page.evaluate(() => { const x = document.getElementById('boot'); return !!x && getComputedStyle(x).display !== 'none'; })) { await page.evaluate(() => document.getElementById('boot').click()); await sleep(400); }
  if (await page.evaluate(() => { const o = document.getElementById('ovl'); return o && o.classList.contains('on'); })) { await page.evaluate(() => document.getElementById('howOk').click()); await sleep(250); }
  await page.evaluate(() => { const el = document.querySelector('.chapcard[data-chap="C1"]'); if (el) el.click(); });
  await sleep(600);
  await page.evaluate(() => { const el = document.querySelector('#chapLvGrid .lv[data-id="03B"]'); if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 60); });
  await sleep(400);
  await page.screenshot({ path: SHOTS + '/multi114-c1-list-390.png' });
  console.log(JSON.stringify({ out, errs }, null, 1));
  await b.close(); server.close();
})();
