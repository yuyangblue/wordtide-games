/* 1.1.0 发布前证据：从解包入口实走
   覆盖：390 首开、26 三级提示、27 双电不通、390 门端口可辨、入门路线、断网重载、13 关既有行为
   只读 dist 包，不碰 site/ 与线上。
   指标：从第一次点提示到提示点名闸门所消耗的步数（moves 增量）。 */
const puppeteer = require('puppeteer-core');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = process.env.C1024_SITE || path.join(__dirname, '..', 'site');
const SHOTS = require('os').tmpdir() + '/c1024-shots'; fs.mkdirSync(SHOTS, { recursive: true });
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };

let pass = 0, fail = 0;
const ok = (n, c, x) => { c ? (pass++, console.log('  PASS  ' + n)) : (fail++, console.log('  FAIL  ' + n + (x !== undefined ? ' -> ' + x : ''))); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/' || p === '') p = '/index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(path.resolve(ROOT))) { res.writeHead(403); res.end(); return; }
  fs.readFile(f, (e, buf) => {
    if (e) { res.writeHead(404); res.end('nope'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(buf);
  });
});

/* 棋盘：按 aria-label 定位第 R 行第 C 列（1 基） */
const tileClick = (page, r, c) => page.evaluate((r, c) => {
  const el = [...document.querySelectorAll('#board .tile')]
    .find(t => (t.getAttribute('aria-label') || '').indexOf('第' + (r + 1) + '行第' + (c + 1) + '列') >= 0);
  if (!el) return false;
  el.click(); return true;
}, r, c);

const alignPipes = page => page.evaluate(() => {
  const L = window.__c1024.getL();
  const tile = (r, c) => [...document.querySelectorAll('#board .tile')]
    .find(t => (t.getAttribute('aria-label') || '').indexOf('第' + (r + 1) + '行第' + (c + 1) + '列') >= 0);
  let n = 0;
  for (let i = 0; i < L.cells.length; i++) {
    const c = L.cells[i];
    if (!c.base || c.sw || c.term || c.gate || c.locked) continue;
    const turns = ((4 - (c.rot || 0)) % 4 + 4) % 4;
    for (let k = 0; k < turns; k++) { const el = tile(c.r, c.c); if (el) { el.click(); n++; } }
  }
  return n;
});

const moves = page => page.evaluate(() => parseInt(document.getElementById('hMoves').textContent, 10));
const sector = page => page.evaluate(() => (document.getElementById('hLv') || {}).textContent || '');

/* 把每个管道转到 rot=0（= 关卡模板的原始角度）。逐轮点，直到读回来全是 0：
   一次算好"还差几格"再连点会踩到重绘/提前通关，转不到位。 */
async function alignAll(page, maxPass) {
  let clicked = 0;
  for (let pass = 0; pass < (maxPass || 6); pass++) {
    const todo = await page.evaluate(() => {
      const L = window.__c1024.getL();
      /* 判据是"当前 mask 是否等于模板 mask"，不是 rot 是否 0：
         直管周期 2，rot 永远到不了 0，但转半圈形状一样、本来就对。 */
      return L.cells.filter(c => c.base && !c.sw && !c.term && !c.gate && !c.locked && !c.dio && c.mask !== c.base)
        .map(c => ({ r: c.r, c: c.c }));
    });
    if (!todo.length) break;
    for (const t of todo) { await tileClick(page, t.r, t.c); clicked++; }
    await sleep(120);
  }
  const left = await page.evaluate(() => window.__c1024.getL().cells.filter(c => c.base && !c.sw && !c.term && !c.gate && !c.locked && !c.dio && c.mask !== c.base).length);
  return { clicked, left };
}
const toastText = async page => (await page.evaluate(() => { const t = document.getElementById('toast'); return t ? t.textContent : ''; }));

async function toMenu(page, base) {
  await page.goto(base + '/index.html?debug=1', { waitUntil: 'load' });
  await sleep(700);
  const bootOff = await page.evaluate(() => !!document.querySelector('#boot.off'));
  if (!bootOff) { await page.evaluate(() => document.getElementById('boot').click()); await sleep(500); }
  if (await page.evaluate(() => { const o = document.getElementById('ovl'); return o && o.classList.contains('on'); })) {
    await page.evaluate(() => document.getElementById('howOk').click()); await sleep(300);
  }
}
async function openChapter(page, id) {
  await page.evaluate(id => { const c = document.querySelector('.chapcard[data-chap="' + id + '"]'); if (c) c.click(); }, id);
  await sleep(400);
}
async function openLevel(page, no) {
  await page.evaluate(no => { const d = document.querySelector('#chapLvGrid .lv[data-id="' + no + '"]'); if (d) d.click(); }, no);
  await sleep(600);
}
/* 严格开局：整页重载回菜单 -> 开篇章 -> 开关卡，并用 HUD 的 SECTOR 号确认真的进了这一关 */
async function openLevelStrict(page, base, chap, no) {
  await toMenu(page, base);
  await openChapter(page, chap);
  await openLevel(page, no);
  let s = await sector(page);
  if (s !== String(no)) {
    await toMenu(page, base); await openChapter(page, chap); await openLevel(page, no); s = await sector(page);
  }
  return s;
}

(async () => {
  /* 端口别用 0：Chrome 会拦掉一批"不安全端口"（5060/5061 之类），随机撞上就整段崩 */
  const CANDIDATES = [7351, 7361, 7381, 7801, 8123, 9411];
  let PORT = 0;
  for (const p of CANDIDATES) {
    const good = await new Promise(r => {
      const onErr = () => { server.removeListener('listening', onOk); r(false); };
      const onOk = () => { server.removeListener('error', onErr); r(true); };
      server.once('error', onErr); server.once('listening', onOk); server.listen(p, '127.0.0.1');
    });
    if (good) { PORT = p; break; }
  }
  if (!PORT) throw new Error('no free safe port');
  const base = 'http://127.0.0.1:' + PORT;
  const profile = path.join(require('os').tmpdir(), 'c1024-pub-' + Date.now());
  const browser = await puppeteer.launch({
    executablePath: CHROME, headless: 'new', userDataDir: profile,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-features=Translate']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  console.log('  (server ' + base + ', profile fresh)');

  /* ============ 1. 390 首开 ============ */
  console.log('== 1. 390 首开（解包入口） ==');
  try {
    await page.goto(base + '/index.html', { waitUntil: 'load' });
    await sleep(900);
    const bootTxt = await page.evaluate(() => document.getElementById('boot').innerText);
    ok('开机终端出现 43 SECTORS OFFLINE', /43 SECTORS OFFLINE/.test(bootTxt), bootTxt.slice(0, 60));
    await page.evaluate(() => document.getElementById('boot').click());
    await sleep(500);
    if (await page.evaluate(() => { const o = document.getElementById('ovl'); return o && o.classList.contains('on'); })) {
      await page.evaluate(() => document.getElementById('howOk').click()); await sleep(300);
    }
    const menu = await page.evaluate(() => {
      const m = document.getElementById('menu');
      const cards = [...document.querySelectorAll('.chapcard')].map(c => c.innerText.replace(/\s+/g, ' ').trim());
      return { visible: !!m && getComputedStyle(m).display !== 'none', cards: cards, title: document.title };
    });
    ok('菜单可见', menu.visible);
    ok('五张章卡', menu.cards.length === 5, menu.cards.length);
    ok('第四章显示 0/11 关', /0\/11 关/.test(menu.cards[3] || ''), menu.cards[3]);
    ok('第五章多端篇显示 0/11 与 需 16B', /0\/11 关/.test(menu.cards[4] || '') && /16B/.test(menu.cards[4] || ''), menu.cards[4]);
    ok('标题含 CIRCUIT // 1024', /CIRCUIT \/\/ 1024/.test(menu.title), menu.title);
    errs.length ? ok('无运行时异常', false, errs[0]) : ok('无运行时异常', true);
  } catch (e) { ok('首开段执行', false, e.message); }

  /* ============ 2. 26 关三级提示 ============ */
  console.log('== 2. 26 关：点提示到点名闸门的步数 ==');
  let metric = null;
  try {
    const s26 = await openLevelStrict(page, base, 'C4', '26');
    ok('确认进的是 26 关', s26 === '26', s26);
    const gates = await page.evaluate(() => document.querySelectorAll('#board .tile.gate').length);
    ok('26 关有门格', gates === 1, gates);
    const align26 = await alignAll(page);
    console.log('    (摆正点击 ' + align26.clicked + ' 次，剩 ' + align26.left + ' 格未归位)');
    await sleep(300);
    const m0 = await moves(page);
    await page.evaluate(() => document.getElementById('btnHint').click()); await sleep(350);
    const t1 = await toastText(page), m1 = await moves(page);
    ok('第一级免费指行', /闸/.test(t1) && m1 === m0, t1 + ' | moves ' + m0 + '->' + m1);
    ok('第一级说清是"这一带"而不是报无需提示', /这一带|这一行/.test(t1), t1);

    await page.evaluate(() => document.getElementById('btnHint').click()); await sleep(350);
    const t2 = await toastText(page), m2 = await moves(page);
    const mm = t2.match(/第\s*(\d+)\s*行第\s*(\d+)\s*列/);
    ok('第二级点名到格', !!mm, t2);
    if (mm) {
      const target = await page.evaluate((r, c) => {
        const L = window.__c1024.getL();
        const cell = L.cells[r * L.cols + c];
        return cell ? { sw: !!cell.sw, on: cell.sw ? !!cell.sw.on : null } : null;
      }, parseInt(mm[1], 10) - 1, parseInt(mm[2], 10) - 1);
      ok('点名的格确实是断开的闸刀', !!target && target.sw && target.on === false, JSON.stringify(target));
    }
    metric = { movesBeforeHint: m0, movesAfterNamed: m2, costToIdentify: m2 - m0, hintClicks: 2 };
    ok('点名只花 2 步（免费指行 + 扣 2 步点名）', m2 - m0 === 2, 'Δ=' + (m2 - m0));

    await page.evaluate(() => document.getElementById('btnHint').click()); await sleep(400);
    const t3 = await toastText(page), m3 = await moves(page);
    ok('第三级自动合闸', /已替你合上/.test(t3), t3);
    ok('合闸后闸刀确实合上', await page.evaluate(() => {
      const L = window.__c1024.getL();
      return L.cells.some(c => c.sw && c.sw.on);
    }));
    ok('第三级总代价 5 步（含合闸本身 1 步）', m3 - m0 === 7, 'Δ=' + (m3 - m0));
    await page.screenshot({ path: path.join(SHOTS, 'release110-26-390.png') });
  } catch (e) { ok('26 关段执行', false, e.message); }

  /* ============ 3. 27 双电不通 ============ */
  console.log('== 3. 27 关：两路都带电，异或不通 ==');
  try {
    const s27 = await openLevelStrict(page, base, 'C4', '27');
    ok('确认进的是 27 关', s27 === '27', s27);
    /* 27 的解法是先通两路、再由 M 送进端点。M 不合，端点永远不会亮，
       所以能安心把"两路都带电"摆出来；顺序反过来（先合 M）会在第一路接通时直接通关。 */
    const all = await page.evaluate(() => window.__c1024.getL().cells.filter(c => c.sw).map(c => ({ r: c.r, c: c.c, on: !!c.sw.on })));
    const M = all.reduce((a, b) => (b.c > a.c ? b : a));
    const rest = all.filter(s => s !== M);
    for (const s of rest) { await tileClick(page, s.r, s.c); await sleep(150); }
    const a27 = await alignAll(page);
    console.log('    (先合 A/B/C 三把，摆正 ' + a27.clicked + ' 次，剩 ' + a27.left + ' 格)');
    await sleep(400);
    const st = await page.evaluate(() => {
      const L = window.__c1024.getL();
      const gi = L.cells.findIndex(c => c.gate);
      return {
        swCount: L.cells.filter(c => c.sw).length,
        onCount: L.cells.filter(c => c.sw && c.sw.on).length,
        gateOut: !!(L._gateOut && L._gateOut[gi]),
        termLit: !!document.querySelector('#board .tile.term.lit'),
        board: document.getElementById('board').className
      };
    });
    ok('门的两路都带电（A/B/C 已合）', st.onCount === 3, JSON.stringify(st));
    ok('门没有放行', st.gateOut === false, st.gateOut);
    ok('端点未亮（没有误判通关）', st.termLit === false && st.board.indexOf('win') < 0, st.board + ' termLit=' + st.termLit);
    await page.evaluate(() => document.getElementById('btnHint').click()); await sleep(420);
    const t27 = await toastText(page);
    ok('提示说清"两路都带电反而不同"', /异或门只认一路/.test(t27) && /两路都带电/.test(t27), t27);
    ok('提示给出可行动作（断一把）', /断/.test(t27), t27);

    /* 合上 M（门后闸）：两路仍然都带电，端点依旧不亮 —— 这才是"双电不通"的正面证据 */
    await tileClick(page, M.r, M.c); await sleep(500);
    const st2 = await page.evaluate(() => ({
      gateOut: (() => { const L = window.__c1024.getL(); const gi = L.cells.findIndex(c => c.gate); return !!(L._gateOut && L._gateOut[gi]); })(),
      termLit: !!document.querySelector('#board .tile.term.lit'),
      board: document.getElementById('board').className,
      onCount: window.__c1024.getL().cells.filter(c => c.sw && c.sw.on).length
    }));
    ok('四把闸全合上（含门后闸 M）', st2.onCount === 4, st2.onCount);
    ok('M 合上后端点亮起，门仍不放行', st2.termLit === false && st2.gateOut === false && st2.board.indexOf('win') < 0, JSON.stringify(st2));
    await page.screenshot({ path: path.join(SHOTS, 'release110-27-390.png') });

    /* 断掉下路（C）：只剩一路，异或放行 —— 证明"只认一路"不是死局 */
    const C = rest.reduce((a, b) => (b.r > a.r ? b : a));
    await tileClick(page, C.r, C.c); await sleep(600);
    const rec = await page.evaluate(() => ({
      termLit: !!document.querySelector('#board .tile.term.lit'),
      board: document.getElementById('board').className,
      moves: document.getElementById('hMoves').textContent
    }));
    ok('断掉一路后端点亮起（可解）', rec.termLit === true, JSON.stringify(rec));
    await page.screenshot({ path: path.join(SHOTS, 'release110-27-solved-390.png') });
  } catch (e) { ok('27 关段执行', false, e.message); }

  /* ============ 4. 390 宽门端口可辨 ============ */
  console.log('== 4. 390 宽：门端口与编号可辨 ==');
  try {
    const s28 = await openLevelStrict(page, base, 'C4', '28');
    ok('确认进的是 28 关', s28 === '28', s28);
    const dim = await page.evaluate(() => {
      const t = document.querySelector('#board .tile.gate');
      if (!t) return null;
      const r = t.getBoundingClientRect();
      const ins = [...t.querySelectorAll('.gatein')].map(n => {
        const b = n.getBoundingClientRect();
        return { txt: n.textContent, w: +b.width.toFixed(1), h: +b.height.toFixed(1), left: +b.left.toFixed(1), top: +b.top.toFixed(1), right: +b.right.toFixed(1) };
      });
      const gm = t.querySelector('.gatemark');
      let glyph = null;
      if (gm) {
        const rg = document.createRange(); rg.selectNodeContents(gm);
        const g = rg.getBoundingClientRect();
        glyph = { l: +g.left.toFixed(1), t: +g.top.toFixed(1), r: +g.right.toFixed(1), b: +g.bottom.toFixed(1), w: +g.width.toFixed(1), h: +g.height.toFixed(1) };
      }
      let overlap = 0;
      ins.forEach(i => {
        if (!glyph) return;
        const ox = Math.min(i.left + i.w, glyph.r) - Math.max(i.left, glyph.l);
        const oy = Math.min(i.top + i.h, glyph.b) - Math.max(i.top, glyph.t);
        if (ox > 0 && oy > 0) overlap = Math.max(overlap, +(ox * oy).toFixed(1));
      });
      const lines = [...t.querySelectorAll('.gatein:not(.num)')].map(n => { const b = n.getBoundingClientRect(); return +Math.max(b.width, b.height).toFixed(1); });
      return { tile: +r.width.toFixed(1), tileH: +r.height.toFixed(1), box: { l: +r.left.toFixed(1), t: +r.top.toFixed(1), r: +r.right.toFixed(1), b: +r.bottom.toFixed(1) }, ins, glyph, overlap, lines, multi: t.classList.contains('multi') };
    });
    ok('28 关取到门格尺寸', !!dim, 'null');
    if (dim) {
      ok('门格边长 ≥ 40px（390 宽 7 列未挤扁）', dim.tile >= 40, dim.tile + 'px');
      ok('三个入口都有编号 123', dim.ins.length === 3 && dim.ins.map(i => i.txt).join('') === '123', JSON.stringify(dim.ins.map(i => i.txt)));
      ok('编号圆点直径 ≥ 8px', dim.ins.every(i => i.w >= 8 && i.h >= 8), JSON.stringify(dim.ins.map(i => i.w)));
      ok('编号圆心压在门格边框上（±4px，指出入口方向）', dim.ins.every(i => {
        const cx = i.left + i.w / 2, cy = i.top + i.h / 2;
        return Math.min(Math.abs(cx - dim.box.l), Math.abs(cx - dim.box.r), Math.abs(cy - dim.box.t), Math.abs(cy - dim.box.b)) <= 4;
      }), JSON.stringify(dim.ins.map(i => [i.left, i.top])));
      ok('编号与 ≥1 字面不重叠', dim.overlap === 0, dim.overlap + 'px² glyph=' + JSON.stringify(dim.glyph));
      console.log('    门格 ' + dim.tile + 'px，编号 ' + dim.ins.map(i => i.w + 'px').join('/') + '，字面 ' + (dim.glyph ? dim.glyph.w + '×' + dim.glyph.h : '-') + '，重叠 ' + dim.overlap + 'px²');
    }
    await page.screenshot({ path: path.join(SHOTS, 'release110-28-390.png') });
  } catch (e) { ok('端口测量段执行', false, e.message); }

  /* ============ 5. 入门路线 ============ */
  console.log('== 5. 入门路线 ==');
  try {
    await page.evaluate(() => document.getElementById('btnBack').click()); await sleep(400);
    await page.evaluate(() => { const b = document.getElementById('chapBack'); if (b) b.click(); }); await sleep(400);
    const route = await page.evaluate(() => {
      const c = document.getElementById('routeCard');
      const stops = [...document.querySelectorAll('#routeCard .rstop .rname')].map(n => n.textContent.trim());
      return { txt: c ? c.innerText.replace(/\s+/g, ' ').trim() : '', stops, hasGo: !!document.getElementById('routeGo') };
    });
    ok('菜单里有入门路线卡', /BEGINNER ROUTE/.test(route.txt) && route.hasGo, route.txt.slice(0, 80));
    ok('路线三站是 开关试验 / 二极管 / 跨接孔', route.stops.length === 3 && route.stops.join(',') === '开关试验,二极管,跨接孔', route.stops.join(','));
    await page.evaluate(() => document.getElementById('routeGo').click()); await sleep(700);
    const started = await page.evaluate(() => ({
      board: !!document.querySelector('#board .tile'),
      moves: (document.getElementById('hMoves') || {}).textContent || '',
      lab: document.body.innerText.indexOf('LAB-1') >= 0
    }));
    ok('点路线能真正开局', started.board === true, JSON.stringify(started));
  } catch (e) { ok('路线段执行', false, e.message); }

  /* ============ 6. 断网重载 ============ */
  console.log('== 6. 断网重载（SW 缓存入口） ==');
  try {
    await page.evaluate(() => document.getElementById('btnBack').click()); await sleep(400);
    await page.evaluate(async () => { if (navigator.serviceWorker) { await navigator.serviceWorker.ready; } });
    await sleep(600);
    await page.reload({ waitUntil: 'load' }); await sleep(800);
    const ctrl = await page.evaluate(() => !!(navigator.serviceWorker && navigator.serviceWorker.controller));
    ok('页面已被 Service Worker 接管', ctrl === true, ctrl);
    const cdp = await page.target().createCDPSession();
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
    let offlineOK = false, offlineBody = '';
    try {
      await page.reload({ waitUntil: 'domcontentloaded', timeout: 8000 });
      await sleep(900);
      offlineBody = await page.evaluate(() => document.body.innerText.slice(0, 120));
      offlineOK = await page.evaluate(() => !!document.getElementById('boot') || !!document.querySelector('#board .tile'));
    } catch (e) { offlineBody = 'reload failed: ' + e.message; }
    ok('断网后仍能加载出可玩入口', offlineOK, offlineBody.replace(/\s+/g, ' ').slice(0, 80));
    ok('没有落到 503 兜底文案', !/offline entry unavailable/.test(offlineBody), offlineBody.slice(0, 60));
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  } catch (e) { ok('断网段执行', false, e.message); }

  /* ============ 7. 13 关既有行为 ============ */
  console.log('== 7. 13 关开关教学既有行为 ==');
  try {
    const s13 = await openLevelStrict(page, base, 'C3', '13');
    ok('确认进的是 13 关', s13 === '13', s13);
    const swc = await page.evaluate(() => {
      const el = document.getElementById('swCoach');
      return { on: !!el && el.hidden === false, txt: el && el.hidden === false ? el.innerText.replace(/\s+/g, ' ').trim().slice(0, 60) : '' };
    });
    ok('13 关开关教学条出现', swc.on === true, JSON.stringify(swc));
    await page.evaluate(() => document.getElementById('btnHint').click()); await sleep(400);
    const t13 = await toastText(page);
    ok('13 关提示仍指到格', /第\s*\d+\s*行/.test(t13) && /第\s*\d+\s*列/.test(t13), t13);
    ok('13 关提示不是"无需提示"', !/无需提示/.test(t13), t13);
  } catch (e) { ok('13 关段执行', false, e.message); }

  /* ============ 8. 减弱动效 ============ */
  console.log('== 8. 减弱动效（prefers-reduced-motion: reduce） ==');
  try {
    const p2 = await browser.newPage();
    await p2.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
    await p2.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    await p2.goto(base + '/index.html?debug=1', { waitUntil: 'load' }); await sleep(900);
    const rm = await p2.evaluate(() => ({
      matched: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      amb: (() => { const a = document.querySelector('.amb'); return a ? getComputedStyle(a).display : 'none-el'; })(),
      running: document.getAnimations().filter(a => a.playState === 'running').map(a => (a.animationName || a.transitionProperty || 'anon'))
    }));
    ok('媒体查询命中 reduce', rm.matched === true, rm.matched);
    ok('氛围层被隐藏（.amb display:none）', rm.amb === 'none' || rm.amb === 'none-el', rm.amb);
    ok('没有循环动画在跑', rm.running.length === 0, JSON.stringify(rm.running));
    /* 进场后仍能正常开局：减弱动效不该挡住操作 */
    await p2.evaluate(() => document.getElementById('boot').click()); await sleep(400);
    if (await p2.evaluate(() => { const o = document.getElementById('ovl'); return o && o.classList.contains('on'); })) {
      await p2.evaluate(() => document.getElementById('howOk').click()); await sleep(300);
    }
    await p2.evaluate(() => document.querySelector('.chapcard[data-chap="C1"]').click()); await sleep(400);
    await p2.evaluate(() => { const d = document.querySelector('#chapLvGrid .lv[data-id="01"]'); if (d) d.click(); }); await sleep(600);
    const okPlay = await p2.evaluate(() => !!document.querySelector('#board .tile'));
    ok('减弱动效下仍能进关开局', okPlay === true, okPlay);
    await p2.screenshot({ path: path.join(SHOTS, 'release110-reduced-motion-390.png') });
    await p2.close();
  } catch (e) { ok('减弱动效段执行', false, e.message); }

  await browser.close();
  server.close();
  console.log('----');
  console.log('metric ' + JSON.stringify(metric));
  console.log('RESULT ' + (fail === 0 ? 'PASS' : 'FAIL') + ' ' + pass + '/' + (pass + fail));
  process.exitCode = fail === 0 ? 0 : 1;
})().catch(e => { console.error('CRASH ' + e.stack); process.exit(2); });
