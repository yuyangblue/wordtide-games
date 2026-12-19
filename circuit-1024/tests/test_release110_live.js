/* 1.1.0 真实体验验收（390 宽，解包入口）
   目标：26 关从一级提示点到"真的通电"；27 双开后能不能看出该断哪把；
        返回 / 撤销 / 减弱动效 / 离线首关。
   两列口径：自动可解（脚本能走通） vs 人能理解（提示是否给出可执行的具体目标）。
   只读 dist 包，不动 site/。 */
const puppeteer = require('puppeteer-core');
const http = require('http'); const fs = require('fs'); const path = require('path');

const ROOT = process.env.C1024_SITE || path.join(__dirname, '..', 'site');
const SHOTS = require('os').tmpdir() + '/c1024-shots'; fs.mkdirSync(SHOTS, { recursive: true });
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };

let pass = 0, fail = 0;
const rows = [];
const ok = (n, c, x) => { c ? (pass++, console.log('  PASS  ' + n)) : (fail++, console.log('  FAIL  ' + n + (x !== undefined ? ' -> ' + x : ''))); };
const note = (auto, human, detail) => rows.push({ auto, human, detail });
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

const tileClick = (page, r, c) => page.evaluate((r, c) => {
  const el = [...document.querySelectorAll('#board .tile')]
    .find(t => (t.getAttribute('aria-label') || '').indexOf('第' + (r + 1) + '行第' + (c + 1) + '列') >= 0);
  if (!el) return false;
  el.click(); return true;
}, r, c);
const moves = page => page.evaluate(() => parseInt(document.getElementById('hMoves').textContent, 10));
const sector = page => page.evaluate(() => (document.getElementById('hLv') || {}).textContent || '');
const toastText = page => page.evaluate(() => { const t = document.getElementById('toast'); return t ? t.textContent.replace(/\s+/g, '') : ''; });
const powered = page => page.evaluate(() => {
  const k = document.getElementById('hProgK');
  return k ? k.textContent.replace(/\s+/g, ' ').trim() : '';
});
const isWin = page => page.evaluate(() => document.getElementById('board').className.indexOf('win') >= 0);

async function toMenu(page, base) {
  await page.goto(base + '/index.html?debug=1', { waitUntil: 'load' });
  await sleep(700);
  const bootOff = await page.evaluate(() => !!document.querySelector('#boot.off'));
  if (!bootOff) {
    const vis = await page.evaluate(() => { const b = document.getElementById('boot'); return !!b && getComputedStyle(b).display !== 'none'; });
    if (vis) { await page.evaluate(() => document.getElementById('boot').click()); await sleep(500); }
  }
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
async function openLevelStrict(page, base, chap, no) {
  await toMenu(page, base); await openChapter(page, chap); await openLevel(page, no);
  let s = await sector(page);
  if (s !== String(no)) { await toMenu(page, base); await openChapter(page, chap); await openLevel(page, no); s = await sector(page); }
  return s;
}
/* 把管道转到"当前 mask === 模板 mask"（直管周期 2，别拿 rot 判） */
async function alignAll(page, maxPass) {
  let clicked = 0;
  for (let pass = 0; pass < (maxPass || 6); pass++) {
    const todo = await page.evaluate(() => {
      const L = window.__c1024.getL();
      return L.cells.filter(c => c.base && !c.sw && !c.term && !c.gate && !c.locked && !c.dio && c.mask !== c.base).map(c => ({ r: c.r, c: c.c }));
    });
    if (!todo.length) break;
    for (const t of todo) { await tileClick(page, t.r, t.c); clicked++; }
    await sleep(120);
  }
  const left = await page.evaluate(() => window.__c1024.getL().cells.filter(c => c.base && !c.sw && !c.term && !c.gate && !c.locked && !c.dio && c.mask !== c.base).length);
  return { clicked, left };
}

(async () => {
  const CAND = [7352, 7362, 7382, 7802, 8124, 9412];
  let PORT = 0;
  for (const p of CAND) {
    const good = await new Promise(r => {
      const onErr = () => { server.removeListener('listening', onOk); r(false); };
      const onOk = () => { server.removeListener('error', onErr); r(true); };
      server.once('error', onErr); server.once('listening', onOk); server.listen(p, '127.0.0.1');
    });
    if (good) { PORT = p; break; }
  }
  if (!PORT) throw new Error('no free safe port');
  const base = 'http://127.0.0.1:' + PORT;
  const browser = await puppeteer.launch({
    executablePath: CHROME, headless: 'new',
    userDataDir: path.join(require('os').tmpdir(), 'c1024-live-' + Date.now()),
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-features=Translate']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  console.log('  (server ' + base + ', fresh profile)');

  /* ================= A. 26 关：一级提示 → 真的通电 ================= */
  console.log('== A. 26 关：从一级提示到通电（人跟着提示走） ==');
  let a26 = null;
  try {
    const s = await openLevelStrict(page, base, 'C4', '26');
    ok('进的是 26 关', s === '26', s);
    const p0 = await powered(page), mv0 = await moves(page);
    console.log('    开局 ' + p0 + '，moves=' + mv0);

    const trace = [];
    let hintClicks = 0, actions = 0, actionMoves = [];
    await page.evaluate(() => document.getElementById('btnHint').click()); await sleep(380);
    hintClicks++;
    let t = await toastText(page);
    trace.push({ hint: 1, text: t, named: /第\d+行第\d+列/.test(t) });

    for (let guard = 0; guard < 26; guard++) {
      if (await isWin(page)) break;
      const m = t.match(/第(\d+)行第(\d+)列/);
      if (m) {
        const before = await moves(page);
        await tileClick(page, parseInt(m[1], 10) - 1, parseInt(m[2], 10) - 1);
        actions++;
        await sleep(260);
        actionMoves.push((await moves(page)) - before);
        if (await isWin(page)) break;
      }
      await page.evaluate(() => document.getElementById('btnHint').click()); await sleep(360);
      hintClicks++;
      t = await toastText(page);
      trace.push({ hint: hintClicks, text: t, named: /第\d+行第\d+列/.test(t) });
      if (hintClicks > 20) break;
    }
    const won = await isWin(page);
    const pEnd = await powered(page), mvEnd = await moves(page);
    a26 = { won, p0, pEnd, mv0, mvEnd, hintClicks, actions, namedHints: trace.filter(x => x.named).length, vagueHints: trace.filter(x => !x.named).length };
    console.log('    末态 ' + pEnd + '，win=' + won + '，提示点击 ' + hintClicks + '，按提示操作 ' + actions + ' 次，moves ' + mv0 + '->' + mvEnd);
    console.log('    轨迹: ' + trace.map(x => (x.named ? '[点名]' : '[方向]') + x.text.slice(0, 34)).join(' | '));
    if (!won) {
      console.log('    末态细节 ' + JSON.stringify(await page.evaluate(() => {
        const L = window.__c1024.getL();
        const tiles = [...document.querySelectorAll('#board .tile')];
        const gi = L.cells.findIndex(c => c.gate);
        const g = L.cells[gi];
        return {
          gateOut: L._gateOut,
          gate: { r: g.r, c: g.c, kind: g.gate.kind, ins: g.gate.ins, out: g.gate.out, rot: g.rot, base: g.base },
          cells: L.cells.map((c, i) => ({ i, r: c.r, c: c.c, base: c.base, mask: c.mask, rot: c.rot, sw: c.sw ? (c.sw.on ? 1 : 0) : null, gate: !!c.gate, term: !!c.term, lit: !!(tiles[i] && tiles[i].classList.contains('lit')) }))
        };
      }), null, 1));
    }
    ok('跟着提示能真的通电并通关', won === true && /POWERED 12 \/ 12/.test(pEnd), pEnd + ' win=' + won);
    ok('提示没有把玩家晾在"没有具体目标"上（末次提示点名到格）', trace[trace.length - 1].named === true, trace[trace.length - 1].text);
    note('可解', trace.every(x => x.named) ? '可理解' : '前几级只给方向', '26 关：' + hintClicks + ' 次提示 / ' + actions + ' 次操作 → ' + pEnd);
    await page.screenshot({ path: path.join(SHOTS, 'live110-26-powered-390.png') });
  } catch (e) { ok('26 段执行', false, e.message); }

  /* ================= B. 27 关：双开后看得懂该断哪把吗 ================= */
  console.log('== B. 27 关：双开后"该断哪把"（看提示与门面） ==');
  let b27 = null;
  try {
    const s27 = await openLevelStrict(page, base, 'C4', '27');
    ok('进的是 27 关', s27 === '27', s27);
    const all = await page.evaluate(() => window.__c1024.getL().cells.filter(c => c.sw).map(c => ({ r: c.r, c: c.c, on: !!c.sw.on })));
    const M = all.reduce((a, b) => (b.c > a.c ? b : a));
    const rest = all.filter(x => x !== M);
    for (const sw of rest) { await tileClick(page, sw.r, sw.c); await sleep(150); }
    await alignAll(page);
    await tileClick(page, M.r, M.c); await sleep(500);
    const blocked = await page.evaluate(() => ({
      on: window.__c1024.getL().cells.filter(c => c.sw && c.sw.on).length,
      term: !!document.querySelector('#board .tile.term.lit'),
      board: document.getElementById('board').className,
      powered: document.getElementById('hProgK').textContent.replace(/\s+/g, ' ').trim()
    }));
    ok('四把闸全合、门仍挡着、端点不亮', blocked.on === 4 && blocked.term === false && blocked.board.indexOf('win') < 0, JSON.stringify(blocked));

    await page.evaluate(() => document.getElementById('btnHint').click()); await sleep(420);
    const t27 = await toastText(page);
    const named = /第\d+行第\d+列/.test(t27);
    console.log('    提示原文：' + t27);
    b27 = { text: t27, named, blocked };
    ok('提示说清了"两路都带电反而不通"', /异或门只认一路/.test(t27) && /两路都带电/.test(t27), t27);
    /* 这一条本轮不改（只修 26 卡死那一个缺口），如实记成"人能理解：否" */
    console.log((named ? '  OK    ' : '  GAP   ') + '提示点名到"该断哪一把"：' + (named ? '已点名' : '只给了"其中一把"，没说是哪把'));
    if (!named) note('可解', '不可理解：只说"其中一把"', '27 关双开后的提示没有指向具体闸刀（实测只有上路 B / 下路 C 能解）');
    else note('可解', '可理解：点名到格', '27 关双开后的提示：' + t27);
    await page.screenshot({ path: path.join(SHOTS, 'live110-27-blocked-390.png') });
  } catch (e) { ok('27 段执行', false, e.message); }

  /* ================= C. 返回 ================= */
  console.log('== C. 返回：关卡 → 篇章 → 首页 ==');
  try {
    await page.evaluate(() => document.getElementById('btnBack').click()); await sleep(450);
    const chap = await page.evaluate(() => ({
      view: (() => { const v = document.getElementById('chapterView'); return v ? v.hidden === false && getComputedStyle(v).display !== 'none' : false; })(),
      lv: document.querySelectorAll('#chapLvGrid .lv').length,
      body: document.body.innerText.replace(/\s+/g, ' ').slice(0, 40)
    }));
    ok('返回扇区回到篇章页（关卡还在）', chap.view === true && chap.lv >= 11, JSON.stringify(chap));
    await page.evaluate(() => { const b = document.getElementById('chapBack'); if (b) b.click(); }); await sleep(450);
    const menu = await page.evaluate(() => ({ vis: (() => { const m = document.getElementById('menu'); return m && getComputedStyle(m).display !== 'none'; })(), route: !!document.getElementById('routeCard') }));
    ok('再返回回到首页（路线卡还在）', menu.vis === true && menu.route === true, JSON.stringify(menu));
    note('可解', '可理解', '返回两级：关卡 → 篇章（11 关仍在）→ 首页（路线卡仍在）');
  } catch (e) { ok('返回段执行', false, e.message); }

  /* ================= D. 撤销 ================= */
  console.log('== D. 撤销 ==');
  try {
    const s13 = await openLevelStrict(page, base, 'C3', '13');
    ok('进的是 13 关', s13 === '13', s13);
    const target = await page.evaluate(() => {
      const L = window.__c1024.getL();
      const c = L.cells.find(c => c.base && !c.sw && !c.term && !c.gate && !c.locked && !c.dio && !c.gear && c.mask !== c.base);
      return c ? { r: c.r, c: c.c, rot: c.rot, moves: parseInt(document.getElementById('hMoves').textContent, 10) } : null;
    });
    ok('找到一格可转的管子', !!target, 'null');
    if (target) {
      await tileClick(page, target.r, target.c); await sleep(300);
      const mid = await page.evaluate(() => ({ rot: window.__c1024.getL().cells.find(c => c.r === 0) && null, moves: parseInt(document.getElementById('hMoves').textContent, 10) }));
      const afterRot = await page.evaluate((r, c) => {
        const L = window.__c1024.getL();
        return { rot: L.cells[r * L.cols + c].rot, moves: parseInt(document.getElementById('hMoves').textContent, 10) };
      }, target.r, target.c);
      ok('点一下真的记了 1 步', afterRot.moves === target.moves + 1, target.moves + '->' + afterRot.moves);
      await page.evaluate(() => document.getElementById('btnUndo').click()); await sleep(350);
      const back = await page.evaluate((r, c) => {
        const L = window.__c1024.getL();
        return { rot: L.cells[r * L.cols + c].rot, moves: parseInt(document.getElementById('hMoves').textContent, 10) };
      }, target.r, target.c);
      ok('撤销把角度退回去了', back.rot === target.rot, 'rot ' + target.rot + '->' + afterRot.rot + '->' + back.rot);
      ok('撤销把步数也退了', back.moves === target.moves, target.moves + '->' + afterRot.moves + '->' + back.moves);
      note('可解', '可理解', '撤销：转 1 下 → 步数 +1 → 撤销 → 角度与步数都回到原值');
    }
  } catch (e) { ok('撤销段执行', false, e.message); }

  /* ================= E. 离线首关 ================= */
  console.log('== E. 离线首关（SW 缓存后断网，真玩第一关） ==');
  try {
    await page.evaluate(async () => { if (navigator.serviceWorker) { await navigator.serviceWorker.ready; } });
    await sleep(700);
    const cdp = await page.target().createCDPSession();
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
    let offlineErr = '';
    try { await page.reload({ waitUntil: 'domcontentloaded', timeout: 8000 }); } catch (e) { offlineErr = e.message; }
    await sleep(900);
    const boot = await page.evaluate(() => ({ boot: !!document.getElementById('boot'), off: !!document.querySelector('#boot.off'), text: document.body.innerText.replace(/\s+/g, ' ').slice(0, 40) }));
    ok('断网后仍落到开机终端', boot.boot === true || boot.off === true, JSON.stringify(boot) + ' ' + offlineErr);
    if (boot.boot && !boot.off) { await page.evaluate(() => document.getElementById('boot').click()); await sleep(500); }
    if (await page.evaluate(() => { const o = document.getElementById('ovl'); return o && o.classList.contains('on'); })) {
      await page.evaluate(() => document.getElementById('howOk').click()); await sleep(300);
    }
    await page.evaluate(() => { const c = document.querySelector('.chapcard[data-chap="C1"]'); if (c) c.click(); }); await sleep(450);
    await page.evaluate(() => { const d = document.querySelector('#chapLvGrid .lv[data-id="01"]'); if (d) d.click(); }); await sleep(650);
    const s1 = await sector(page);
    const before = await moves(page);
    const clicked = await page.evaluate(() => {
      const t = [...document.querySelectorAll('#board .tile')].find(t => t.classList.contains('tile') && !t.classList.contains('locked'));
      if (!t) return false; t.click(); return true;
    });
    await sleep(350);
    const after = await moves(page);
    ok('离线也能进第一关并落子', s1 === '01' && clicked === true && after === before + 1, 'sector=' + s1 + ' moves ' + before + '->' + after);
    note('可解', '可理解', '离线首关：断网重载 → 开局终端 → 第一关 → 点击记步正常');
    await page.screenshot({ path: path.join(SHOTS, 'live110-offline-lv01-390.png') });
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  } catch (e) { ok('离线首关段执行', false, e.message); }

  /* ================= F. 减弱动效 ================= */
  console.log('== F. 减弱动效（reduce） ==');
  try {
    const p2 = await browser.newPage();
    await p2.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
    await p2.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    await p2.goto(base + '/index.html?debug=1', { waitUntil: 'load' }); await sleep(900);
    const rm = await p2.evaluate(() => ({
      matched: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      amb: (() => { const a = document.querySelector('.amb'); return a ? getComputedStyle(a).display : 'none-el'; })(),
      running: document.getAnimations().filter(a => a.playState === 'running').length
    }));
    ok('reduce 命中且氛围层隐藏', rm.matched === true && (rm.amb === 'none' || rm.amb === 'none-el'), JSON.stringify(rm));
    ok('没有循环动画在跑', rm.running === 0, rm.running);
    await p2.evaluate(() => document.getElementById('boot').click()); await sleep(400);
    if (await p2.evaluate(() => { const o = document.getElementById('ovl'); return o && o.classList.contains('on'); })) {
      await p2.evaluate(() => document.getElementById('howOk').click()); await sleep(300);
    }
    await p2.evaluate(() => { const c = document.querySelector('.chapcard[data-chap="C1"]'); if (c) c.click(); }); await sleep(400);
    await p2.evaluate(() => { const d = document.querySelector('#chapLvGrid .lv[data-id="01"]'); if (d) d.click(); }); await sleep(600);
    ok('reduce 下仍能进关开局', await p2.evaluate(() => !!document.querySelector('#board .tile')) === true);
    note('可解', '可理解', '减弱动效：媒体查询命中、氛围层隐藏、0 个循环动画、仍能开局');
    await p2.close();
  } catch (e) { ok('减弱动效段执行', false, e.message); }

  await browser.close();
  server.close();
  console.log('----');
  console.log('SUMMARY ' + JSON.stringify({ a26, b27 }, null, 0));
  console.log('RESULT ' + (fail === 0 ? 'PASS' : 'FAIL') + ' ' + pass + '/' + (pass + fail));
  process.exitCode = fail === 0 ? 0 : 1;
})().catch(e => { console.error('CRASH ' + e.stack); process.exit(2); });
