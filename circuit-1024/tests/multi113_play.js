/* 1.1.2 新关 30–34：进关→合闸→跟提示摆正→截图，并做串联/分区的语义复核 */
const puppeteer = require('puppeteer-core');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const BASE = process.env.C1024_SITE ? 'file:///' + process.env.C1024_SITE.replace(/\\/g, '/') : 'http://127.0.0.1:7108';
const HTTPBASE = 'http://127.0.0.1:7108';
const ROOT = process.env.C1024_SITE || path.join(__dirname, '..');
const OUT = ROOT + '/shots';
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';

const clickTile = (page, r, c) => page.evaluate((r, c) => {
  const el = [...document.querySelectorAll('#board .tile')]
    .find(t => (t.getAttribute('aria-label') || '').indexOf('第' + (r + 1) + '行第' + (c + 1) + '列') >= 0);
  if (!el) return false; el.click(); return true;
}, r, c);
const state = page => page.evaluate(() => {
  const L = window.__c1024.getL(), lit = window.__c1024.lit(L);
  return {
    lv: document.getElementById('hLv').textContent,
    powered: document.getElementById('hProgK').textContent.replace(/\s+/g, ' ').trim(),
    win: document.getElementById('board').className.indexOf('win') >= 0,
    terms: L.cells.map((c, i) => c.term ? (lit[i] ? 1 : 0) : null).filter(v => v !== null),
    termNames: L.cells.filter(c => c.term).map(c => c.term),
    nets: L.net ? L.net.filter((v, i, a) => a.indexOf(v) === i).sort() : null,
    srcs: L.srcs, par: L.par, sw: L.cells.filter(c => c.sw).length,
    pipeLit: L.cells.filter((c, i) => c.base && lit[i]).length, total: L.cells.filter(c => c.base).length,
    tips: (document.querySelector('#stage .tips') || {}).textContent
  };
});
const switches = page => page.evaluate(() => [...document.querySelectorAll('#board .tile')]
  .map(el => (el.getAttribute('aria-label') || ''))
  .map((s, i) => ({ s, i })).filter(o => o.s.indexOf('开关') >= 0).map(o => o.i));

async function boot(page, url) {
  await page.goto(url, { waitUntil: 'load' });
  await sleep(800);
  const vis = await page.evaluate(() => { const b = document.getElementById('boot'); return !!b && getComputedStyle(b).display !== 'none'; });
  if (vis) { await page.evaluate(() => document.getElementById('boot').click()); await sleep(450); }
  if (await page.evaluate(() => { const o = document.getElementById('ovl'); return o && o.classList.contains('on'); })) {
    await page.evaluate(() => document.getElementById('howOk').click()); await sleep(250);
  }
}
async function enter(page, no) {
  await page.evaluate(() => { const c = document.querySelector('.chapcard[data-chap="C4"]'); if (c) c.click(); });
  await sleep(420);
  const cnt = await page.evaluate(() => { const g = document.querySelector('#chapLvGrid'); return g ? g.querySelectorAll('.lv').length : -1; });
  await page.evaluate(no => { const d = document.querySelector('#chapLvGrid .lv[data-id="' + no + '"]'); if (d) d.click(); }, no);
  await sleep(700);
  return cnt;
}

(async () => {
  const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox'] });
  const page = await b.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && m.text().indexOf('404') < 0) errs.push(m.text()); });
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });

  await boot(page, HTTPBASE + '/index.html?debug=1');
  let chapCount = -1;
  const report = [];

  for (const no of ['35', '36', '37', '38', '39', '40']) {
    if (no !== '30') await boot(page, HTTPBASE + '/index.html?debug=1');
    chapCount = await enter(page, no);
    const s0 = await state(page);
    // 合上所有闸
    const swN = await switches(page);
    await page.evaluate(() => {
      [...document.querySelectorAll('#board .tile')].forEach(el => {
        if ((el.getAttribute('aria-label') || '').indexOf('开关') >= 0 && el.getAttribute('aria-label').indexOf('断开') >= 0) el.click();
      });
    });
    await sleep(400);
    const solved = await page.evaluate(() => window.__c1024.solve(500));
    await sleep(650);
    const s1 = await state(page);
    await page.screenshot({ path: OUT + '/multi113-' + no + '-390.png' });

    // 33：跨缝的两格是否真的被网段挡住（拿同一条竖缝上下两格比较）
    let seam = null;
    if (no === '37' || no === '40') {
      seam = await page.evaluate(() => {
        const L = window.__c1024.getL();
        const a = 3, b2 = 7 + 3;  /* (0,3) 与 (1,3) */
        return { netA: L.net[a], netB: L.net[b2], sameNet: L.net[a] === L.net[b2] };
      });
    }
    report.push({ no, chapCount, s0: { powered: s0.powered, terms: s0.terms, par: s0.par, sw: s0.sw, nets: s0.nets, srcs: s0.srcs, tips: (s0.tips || '').slice(-30) }, closed: swN.length, solved, s1: { powered: s1.powered, win: s1.win, terms: s1.terms, pipeLit: s1.pipeLit, total: s1.total }, seam });
  }
  console.log(JSON.stringify({ report, errs }, null, 1));
  await b.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
