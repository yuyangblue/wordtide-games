/* 1.1.5 进阶区门禁：未通 16B 锁住 30–40；通关 16B 后放行 */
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
(async () => {
  await new Promise(r => server.listen(7365, '127.0.0.1', r));
  const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox'] });
  const page = await b.newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.setViewport({ width: 390, height: 900, deviceScaleFactor: 2 });
  const boot = async () => {
    await page.goto('http://127.0.0.1:7365/index.html?debug=1', { waitUntil: 'load' });
    await sleep(800);
    if (await page.evaluate(() => { const x = document.getElementById('boot'); return !!x && getComputedStyle(x).display !== 'none'; })) { await page.evaluate(() => document.getElementById('boot').click()); await sleep(400); }
    if (await page.evaluate(() => { const o = document.getElementById('ovl'); return o && o.classList.contains('on'); })) { await page.evaluate(() => document.getElementById('howOk').click()); await sleep(250); }
  };
  const openChap = async c => { await page.evaluate(c => { const el = document.querySelector('.chapcard[data-chap="' + c + '"]'); if (el) el.click(); }, c); await sleep(500); };

  await boot();
  await openChap('C4');
  const lockedFresh = await page.evaluate(() => {
    const all = [...document.querySelectorAll('#chapLvGrid .lv')].map(d => d.getAttribute('data-id'));
    const lock = [...document.querySelectorAll('#chapLvGrid .lv.advlock')].map(d => d.getAttribute('data-id'));
    const badge = document.querySelector('#chapLvGrid .lv.advlock .advbadge');
    return { all, lock, badge: badge ? badge.textContent : null };
  });
  await page.evaluate(() => { const d = document.querySelector('#chapLvGrid .lv[data-id="30"]'); if (d) d.scrollIntoView({ block: 'center' }); });
  await sleep(300);
  await page.screenshot({ path: SHOTS + '/adv115-c4-locked-390.png' });

  // 点锁定卡：应停留在章节页并弹提示
  await page.evaluate(() => { const d = document.querySelector('#chapLvGrid .lv[data-id="30"]'); if (d) d.click(); });
  await sleep(600);
  const afterClick = await page.evaluate(() => ({
    lv: document.getElementById('hLv') ? document.getElementById('hLv').textContent.trim() : null,
    toast: document.getElementById('toast') ? document.getElementById('toast').textContent : null,
    onBoard: document.getElementById('boardWrap') ? getComputedStyle(document.getElementById('boardWrap')).display !== 'none' : null
  }));

  // 通关 16B
  await boot();
  await openChap('C3');
  await page.evaluate(() => { const d = document.querySelector('#chapLvGrid .lv[data-id="16B"]'); if (d) d.click(); });
  await sleep(700);
  await page.evaluate(() => { [...document.querySelectorAll('#board .tile')].forEach(el => { const a = el.getAttribute('aria-label') || ''; if (a.indexOf('开关') >= 0 && a.indexOf('断开') >= 0) el.click(); }); });
  await sleep(300);
  const solved = await page.evaluate(() => window.__c1024.solve(400));
  await sleep(700);

  // 回第四章：应已解锁
  await boot();
  await openChap('C4');
  const afterState = await page.evaluate(() => ({
    lock: [...document.querySelectorAll('#chapLvGrid .lv.advlock')].map(d => d.getAttribute('data-id'))
  }));
  await page.evaluate(() => { const d = document.querySelector('#chapLvGrid .lv[data-id="30"]'); if (d) d.scrollIntoView({ block: 'center' }); });
  await sleep(300);
  await page.screenshot({ path: SHOTS + '/adv115-c4-unlocked-390.png' });
  await page.evaluate(() => { const d = document.querySelector('#chapLvGrid .lv[data-id="30"]'); if (d) d.click(); });
  await sleep(800);
  const enter = await page.evaluate(() => document.getElementById('hLv').textContent.trim());
  await page.screenshot({ path: SHOTS + '/adv115-30-open-390.png' });

  console.log(JSON.stringify({ lockedFresh, afterClick, solved, afterState, enter, errs }, null, 1));
  await b.close(); server.close();
})();
