/* LAB-M 试玩：解锁第五章 → 进教学板 → 自动摆正 → 两个端点全亮 */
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
  await new Promise(r => server.listen(7371, '127.0.0.1', r));
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--no-sandbox'] });
  const page = await b.newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.setViewport({ width: 390, height: 900, deviceScaleFactor: 2 });
  const boot = async () => {
    await page.goto('http://127.0.0.1:7371/index.html?debug=1', { waitUntil: 'load' });
    await sleep(800);
    if (await page.evaluate(() => { const x = document.getElementById('boot'); return !!x && getComputedStyle(x).display !== 'none'; })) { await page.evaluate(() => document.getElementById('boot').click()); await sleep(400); }
    if (await page.evaluate(() => { const o = document.getElementById('ovl'); return o && o.classList.contains('on'); })) { await page.evaluate(() => document.getElementById('howOk').click()); await sleep(250); }
  };
  await boot();
  // 先通 16B 解锁第五章
  await page.evaluate(() => document.querySelector('.chapcard[data-chap="C3"]').click());
  await sleep(500);
  await page.evaluate(() => document.querySelector('#chapLvGrid .lv[data-id="16B"]').click());
  await sleep(700);
  await page.evaluate(() => { [...document.querySelectorAll('#board .tile')].forEach(el => { const a = el.getAttribute('aria-label') || ''; if (a.indexOf('开关') >= 0 && a.indexOf('断开') >= 0) el.click(); }); });
  await sleep(300);
  await page.evaluate(() => window.__c1024.solve(400));
  await sleep(600);

  await boot();
  await page.evaluate(() => document.querySelector('.chapcard[data-chap="C5"]').click());
  await sleep(700);
  const labCard = await page.evaluate(() => {
    const c = [...document.querySelectorAll('#labRow .lv')].map(d => ({ id: d.getAttribute('data-id'), txt: d.innerText.replace(/\s+/g, ' ').trim() }));
    return c;
  });
  await page.screenshot({ path: SHOTS + '/labm-117-chapter-390.png' });
  await page.evaluate(() => { const d = document.querySelector('#labRow .lv[data-id="LAB-M"]'); if (d) d.click(); });
  await sleep(900);
  const s0 = await page.evaluate(() => {
    const L = window.__c1024.getL();
    return { lv: document.getElementById('hLv').textContent.trim(), par: L.par, terms: L.cells.filter(c => c.term).length,
      thru: L.cells.filter(c => c.term && c.base && (c.base.toString(2).split('1').length - 1) > 1).map(c => c.termName),
      tips: document.querySelector('#stage .tips') ? document.querySelector('#stage .tips').innerText.replace(/\s+/g, ' ').trim() : null,
      prog: document.getElementById('hProgK').textContent.replace(/\s+/g, ' ').trim() };
  });
  await page.screenshot({ path: SHOTS + '/labm-117-start-390.png' });
  const solved = await page.evaluate(() => window.__c1024.solve(400));
  await sleep(900);
  const s1 = await page.evaluate(() => ({
    prog: document.getElementById('hProgK').textContent.replace(/\s+/g, ' ').trim(),
    win: document.getElementById('board').className.indexOf('win') >= 0,
    modal: document.getElementById('ovl') && document.getElementById('ovl').classList.contains('on') ? document.getElementById('ovl').innerText.replace(/\s+/g, ' ').slice(0, 160) : null
  }));
  await page.screenshot({ path: SHOTS + '/labm-117-win-390.png' });
  console.log(JSON.stringify({ labCard, s0, solved, s1, errs }, null, 1));
  await b.close(); server.close();
})();
