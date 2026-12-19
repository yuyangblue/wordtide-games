// 词潮 · 回归测试（等价于旧 test-cet / test-x / test-reg-x / test-e / test-book 的核心断言合集）
// 用法：node tools/test-all.js [站点根目录]        默认根目录 = 本文件上一级（word-tide/）
// 依赖：Node 22+（内置 WebSocket / fetch）+ 本机 Chrome 或 Edge（可用环境变量 CHROME_PATH 指定）
// 退出码：0 全过；1 有失败；2 崩溃
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { serve, openTab, sleep } = require("./lib");

const ROOT = path.resolve(process.argv[2] || path.join(__dirname, ".."));
const results = [];
let failures = 0;
function ok(name, cond, detail) {
  const pass = !!cond;
  results.push({ name, pass });
  if (!pass) failures++;
  const d = detail === undefined ? "" : String(detail);
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${d ? "  :: " + d : ""}`);
}
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const exists = (f) => fs.existsSync(path.join(ROOT, f));
const J = (o) => JSON.stringify(o);
const ACT = () => window.__wtDebug.screens().filter((id) => document.getElementById(id).classList.contains("is-active"));

const DEPLOY_FILES = ["index.html", "app.js", "styles.css", "words.js", "cloud.js", "sw.js",
  "manifest.webmanifest", "icon.svg", "icon-180.png", "icon-192.png", "icon-512.png", "vendor/cloud-sdk.js"];

function staticSuite() {
  // ---------- 静态：文件与版本 ----------
  const missing = DEPLOY_FILES.filter((f) => !exists(f));
  ok("部署文件齐全（12 个）", missing.length === 0, missing.join(",") || "ok");

  const html = read("index.html");
  const refs = [...html.matchAll(/(?:href|src)="([^"#]+)"/g)].map((m) => m[1]).filter((u) => !/^(https?:|data:)/.test(u));
  const lostRefs = refs.filter((u) => !exists(u.split("?")[0]));
  ok("index.html 引用的资源都在", lostRefs.length === 0, lostRefs.join(",") || `${refs.length} refs`);

  const sw = read("sw.js");
  const ver = (sw.match(/var VERSION = "([^"]+)"/) || [])[1];
  const wordsVer = (sw.match(/var WORDS_VER = "([^"]+)"/) || [])[1];
  const prevCache = (sw.match(/var PREVIOUS_CACHE = "([^"]+)"/) || [])[1];
  ok("sw.js 版本常量读到", !!ver && ver === wordsVer, `${ver} / ${wordsVer} / 回退 ${prevCache}`);

  const vOf = (f) => (html.match(new RegExp(f + "\\?v=([0-9a-z]+)")) || [])[1];
  ok("index.html 三个资源版本号 = sw.js VERSION", vOf("styles.css") === ver && vOf("words.js") === ver && vOf("app.js") === ver,
    `css=${vOf("styles.css")} words=${vOf("words.js")} app=${vOf("app.js")}`);
  ok("sw.js PREVIOUS_CACHE 指向上一版缓存名", /^word-tide-\d{8}[a-z]$/.test(prevCache || ""), prevCache);

  const man = JSON.parse(read("manifest.webmanifest"));
  ok("manifest: start_url=index.html / standalone / scope=./", man.start_url === "index.html" && man.display === "standalone" && man.scope === "./",
    `${man.start_url} · ${man.display} · ${man.scope}`);
  ok("manifest 图标文件都在", (man.icons || []).every((i) => exists(i.src)), (man.icons || []).map((i) => i.src).join(","));

  // 语法：四个脚本都能被 V8 解析
  let parseErr = [];
  for (const f of ["app.js", "words.js", "sw.js", "cloud.js"]) {
    try { new vm.Script(read(f), { filename: f }); } catch (e) { parseErr.push(f + ": " + e.message); }
  }
  ok("JS 语法检查（app/words/sw/cloud）", parseErr.length === 0, parseErr.join(" | ") || "ok");

  // 词库（直接跑 words.js）
  const sandbox = { window: {} };
  vm.runInNewContext(read("words.js"), sandbox);
  const deck = (sandbox.window.DECKS && sandbox.window.DECKS.cet6) || {};
  const wl = deck.words || [];
  const dup = wl.length - new Set(wl.map((x) => x[0])).size;
  const badRow = wl.filter((x) => !Array.isArray(x) || !x[0] || !x[2] || !/[a-z]/i.test(x[0]) || /[^a-z' .\-]/i.test(x[0]));
  ok("词库 1037 词", wl.length === 1037, wl.length);
  ok("词库无重复、无坏行", dup === 0 && badRow.length === 0, `dup=${dup} bad=${badRow.length}`);

  // 目录卫生：没有备份 / 其他项目的残留
  const junk = fs.readdirSync(ROOT).filter((n) => /\.bak-|\.orig$|^midnight$|^\.workbuddy$|^\.wbapp_|^_attic$|^词潮-|\.zip$/i.test(n));
  ok("目录里没有备份/杂项残留", junk.length === 0, junk.join(",") || "ok");
}

async function browserSuite() {
  const srv = await serve(ROOT, 0);
  const P = srv.port;
  const tab = await openTab(P);
  try {
    await tab.goto(`http://127.0.0.1:${P}/index.html?debug=1`, 1500);
    await tab.evaluate(() => localStorage.clear());
    await tab.reload(1400);

    // ---------- 首屏 / 数据 ----------
    ok("首次进入是新手引导（s-tut）", J(await tab.evaluate(ACT)) === J(["s-tut"]), J(await tab.evaluate(ACT)));
    await tab.evaluate(() => document.getElementById("btnTutSkip").click());
    await sleep(400);
    const home = await tab.evaluate(() => ({
      act: window.__wtDebug.screens().filter((id) => document.getElementById(id).classList.contains("is-active")),
      title: document.title, wc: (document.getElementById("wordCount") || {}).textContent,
      dbg: typeof window.__wtDebug,
    }));
    ok("跳过引导到首页", home.act.includes("s-home") && home.dbg === "object", J(home.act));
    ok("标题 = 词潮 · 六级打字战", home.title === "词潮 · 六级打字战", home.title);
    ok("首页显示词数 1037", home.wc === "1037", home.wc);

    const data = await tab.evaluate(() => {
      const D = window.__wtDebug, p = D.pure, ps = D.contextPapers, W = D.words;
      const real = ps.filter((x) => x.real);
      const sim = ps.filter((x) => !x.real);
      const badReal = real.filter((x) => (x.text.match(/\[\[\d+\]\]/g) || []).length !== 10 || x.ans.length !== 10 || x.dis.length !== 5
        || x.ans.some((a) => !a.w || !a.p || !a.m || !a.why) || x.dis.some((a) => !a.w || !a.m)).map((x) => x.id);
      const badSim = sim.filter((x) => (x.text.match(/\[\[\d+\]\]/g) || []).length !== 10 || x.ans.length !== 10 || x.dis.length !== 5).map((x) => x.id);
      return {
        nW: W.length, nLv: p.levelCount(), sizes: p.levelSizes(), tgt: p.levelWordTarget(), def: p.LV_DEFAULT_WORDS,
        kinds: p.freeKinds(), ctxItems: p.ctxCount(), blanks: p.passageBlanks(),
        nP: ps.length, nReal: real.length, nSim: sim.length,
        tags: real.map((x) => x.real), badReal, badSim,
        dupTag: real.length - new Set(real.map((x) => x.real)).size,
        disHasWhy: real.filter((x) => x.dis.every((d) => d.why)).length,
      };
    });
    ok("页面词库 1037 条", data.nW === 1037, data.nW);
    ok("关卡 35 关，每关 29–30 词，合计 = 词库总数", data.nLv === 35 && data.sizes.every((s) => s === 29 || s === 30) && data.sizes.reduce((a, b) => a + b, 0) === data.nW,
      `${data.nLv} 关 · 合计 ${data.sizes.reduce((a, b) => a + b, 0)}`);
    ok("每关默认词量 = levelWordTarget = 30", data.tgt === 30 && data.def === 30, `${data.tgt}/${data.def}`);
    ok("自由模式 7 种房型（含语境房）", data.kinds.length === 7 && data.kinds.some((k) => k.startsWith("context:")) && data.kinds.some((k) => k.startsWith("nest:")), data.kinds.join(" "));
    ok("语境词条（CONTEXT_ITEMS）= 74", data.ctxItems === 74, data.ctxItems);

    // ---------- 语境房 · 六级真题 ----------
    ok("语境文章 32 篇 = 真题 26 + 模拟 6", data.nP === 32 && data.nReal === 26 && data.nSim === 6, `${data.nP} = ${data.nReal} + ${data.nSim}`);
    ok("26 套真题：10 空 / 10 答案（带词性·释义·线索）/ 5 干扰，篇篇合格", data.nReal === 26 && data.badReal.length === 0, data.badReal.join(",") || "ok");
    ok("6 篇模拟题同样 10 空 / 10 答案 / 5 干扰", data.nSim === 6 && data.badSim.length === 0, data.badSim.join(",") || "ok");
    ok("真题年份套数不重复", data.dupTag === 0, data.dupTag);
    ok("含 2023-06 第 3 套、2023-12 第 3 套（d 版新补）", data.tags.includes("2023 年 6 月 · 第 3 套") && data.tags.includes("2023 年 12 月 · 第 3 套"),
      data.tags.filter((t) => /2023 年/.test(t)).join(" | "));
    ok("26 套真题覆盖 2021–2026", ["2021 年", "2022 年", "2023 年", "2024 年", "2025 年", "2026 年"].every((y) => data.tags.some((t) => t.includes(y))), "ok");

    // 自由模式 → 语境房（随机抽题，可能抽到模拟题；抽到真题为止，最多 15 次）
    await tab.evaluate(() => document.getElementById("btnFree").click());
    await sleep(450);
    const freeInfo = await tab.evaluate(() => ({
      act: window.__wtDebug.screens().filter((id) => document.getElementById(id).classList.contains("is-active")),
      kinds: [...document.querySelectorAll("#freeKinds > *")].map((b) => b.textContent.trim()),
    }));
    ok("首页「自由练习」能进自由模式，7 个房型可选", freeInfo.act.includes("s-free") && freeInfo.kinds.length === 7, freeInfo.kinds.length);
    await tab.evaluate(() => window.__wtDebug.show("s-home"));
    await sleep(300);
    let kicker = "", tries = 0;
    for (; tries < 15; tries++) {
      await tab.evaluate(() => document.getElementById("btnFree").click());
      await sleep(400);
      await tab.evaluate(() => [...document.querySelectorAll("#freeKinds > *")].find((b) => /语境/.test(b.textContent)).click());
      await sleep(150);
      await tab.evaluate(() => document.getElementById("btnFreeGo").click());
      await sleep(700);
      kicker = await tab.evaluate(() => document.getElementById("ctxKicker").textContent.trim());
      if (/^真题 · /.test(kicker)) break;
      await tab.evaluate(() => document.getElementById("btnCtxExit").click());
      await sleep(350);
    }
    const ctx = await tab.evaluate(() => ({
      act: window.__wtDebug.screens().filter((id) => document.getElementById(id).classList.contains("is-active")),
      kicker: document.getElementById("ctxKicker").textContent.trim(),
      sub: document.getElementById("ctxSub").textContent.trim(),
      chips: document.querySelectorAll("#ctxBank .ctx-chip").length,
      slots: document.querySelectorAll("#ctxPassage .ctx-slot").length,
      slotN: [...document.querySelectorAll("#ctxPassage .ctx-slot-n")].map((n) => n.textContent).join(","),
      words: document.querySelectorAll("#ctxPassage .ctx-word").length,
      showM: document.querySelectorAll("#ctxBank .ctx-chip-m").length,
      bankN: document.getElementById("ctxBankN").textContent.trim(),
    }));
    ok("语境房打开：kicker 标了真题年份套数", ctx.act.includes("s-context") && /^真题 · \d{4} 年 \d{1,2} 月 · 第 \d 套$/.test(ctx.kicker), `${ctx.kicker}（第 ${tries + 1} 次抽到）`);
    ok("卷面编号 26–35，10 个空", ctx.slots === 10 && ctx.slotN === "26,27,28,29,30,31,32,33,34,35", ctx.slotN);
    ok("词库 15 选，填词阶段不泄释义", ctx.chips === 15 && ctx.bankN === "15" && ctx.showM === 0, `chips=${ctx.chips} showM=${ctx.showM}`);
    ok("正文可点词（> 40）", ctx.words > 40, ctx.words);

    // 按正确答案填满 → 交卷
    const submit = await tab.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const c = window.__wtDebug.contextRoom;
      let filled = 0;
      for (let i = 0; i < c.items.length; i++) {
        const w = c.items[i].w;
        const chip = [...document.querySelectorAll("#ctxBank .ctx-chip")].find((x) => (x.querySelector("b") || x).textContent.trim() === w);
        const slot = document.querySelectorAll("#ctxPassage .ctx-slot")[i];
        if (!chip || !slot) continue;
        chip.click(); await wait(25);
        slot.click(); await wait(25);
        filled++;
      }
      const before = document.getElementById("ctxCount").textContent;
      document.getElementById("btnCtxSubmit").click();
      await wait(900);
      const picks = [...document.querySelectorAll("#ctxBank .ctx-chip.is-pick")];
      return {
        filled, before,
        count: document.getElementById("ctxCount").textContent,
        nos: [...document.querySelectorAll(".ctx-no")].map((n) => n.textContent.trim()),
        tips: document.querySelectorAll(".ctx-tip").length,
        picks: picks.length,
        picksWithM: picks.filter((p) => { const m = p.querySelector(".ctx-chip-m"); return !!m && m.textContent.trim().length > 0; }).length,
        nextHidden: document.getElementById("btnCtxNext").hidden,
        expl: document.getElementById("ctxExplain").textContent.replace(/\s+/g, " ").trim().slice(0, 60),
      };
    });
    ok("10 空按答案填满 = 10/10，交卷后仍 10/10", submit.filled === 10 && submit.before === "10/10" && submit.count === "10/10", `${submit.filled} · ${submit.before} → ${submit.count}`);
    ok("解析从 26 起、10 条解析", submit.nos.length === 10 && /^26 · /.test(submit.nos[0] || "") && submit.tips === 10, submit.nos[0] + " / tips " + submit.tips);
    ok("未用的 5 个干扰词可点收且带中文释义", submit.picks === 5 && submit.picksWithM === 5, `${submit.picks}/${submit.picksWithM}`);
    ok("交卷后出现「收房回地图」按钮", submit.nextHidden === false, submit.expl);

    // ---------- 错词本 / 复习闭环 ----------
    // 回到首页 → 打开错词本
    await tab.evaluate(() => window.__wtDebug.show("s-home"));
    await sleep(250);
    await tab.evaluate(() => document.getElementById("btnBook").click());
    await sleep(450);
    const bk0 = await tab.evaluate(() => ({
      act: window.__wtDebug.screens().filter((id) => document.getElementById(id).classList.contains("is-active")),
      stat: document.getElementById("bkStat").textContent.trim(),
      empty: document.getElementById("bkMain").textContent.trim(),
      loopHidden: document.getElementById("btnBkLoop").hidden,
      rows: document.querySelectorAll(".bk-row").length,
    }));
    ok("错词本初始为空态", bk0.act.includes("s-book") && bk0.rows === 0 && /待认 0 个/.test(bk0.stat) && bk0.loopHidden === true && /本子还是空的/.test(bk0.empty), bk0.stat);

    // 收词：一个真词（带语境）+ 一个普通词
    const added = await tab.evaluate(() => {
      const D = window.__wtDebug;
      const w1 = "abolish";
      const r1 = D.bookAddWord(w1, true);
      const w2 = D.words.find((x) => !D.pure.ctxCount || (x.w !== w1 && x.w.length <= 5 && x.m));
      const r2 = D.bookAddWord(w2.w, true, { p: w2.p, m: w2.m });
      const c1 = D.store.cards[w1];
      return { w1, r1, lapses: c1 && c1.lapses, w2: w2.w, r2 };
    });
    await sleep(500); // 存档是异步落盘的
    const saved = await tab.evaluate((w) => {
      const raw = JSON.parse(localStorage.getItem("wordtide.v5") || "{}");
      return !!(raw.cards && raw.cards[w] && raw.cards[w].lapses === 1);
    }, added.w1);
    ok("bookAddWord 记账：lapses=1 并写进 localStorage", added.r1 && added.r2 && added.lapses === 1 && saved, `${added.w1} lapses=${added.lapses} saved=${saved}`);

    await tab.evaluate(() => document.getElementById("btnBkBack").click());
    await sleep(300);
    const homeCnt = await tab.evaluate(() => document.getElementById("bookCount").textContent);
    ok("首页错词本角标同步为 2", homeCnt === "2", homeCnt);
    await tab.evaluate(() => document.getElementById("btnBook").click());
    await sleep(450);
    const bk1 = await tab.evaluate(() => ({
      stat: document.getElementById("bkStat").textContent.trim(),
      rows: [...document.querySelectorAll(".bk-row")].map((r) => ({ w: r.dataset.w, text: r.textContent.replace(/\s+/g, " ").trim() })),
      loopHidden: document.getElementById("btnBkLoop").hidden,
      loopText: document.getElementById("btnBkLoop").textContent.trim(),
      trainText: document.getElementById("btnBkTrain").textContent.trim(),
    }));
    const row1 = bk1.rows.find((r) => r.w === added.w1);
    ok("错词本列出 2 个词，状态栏「待认 2 个」", bk1.rows.length === 2 && /待认 2 个/.test(bk1.stat), bk1.stat);
    ok("行上有中文释义和漏词次数", !!row1 && /[\u4e00-\u9fa5]/.test(row1.text) && /漏 1 次/.test(row1.text), row1 && row1.text);
    ok("「循环拼写」按钮就绪", bk1.loopHidden === false && /循环拼写 · 2 个词/.test(bk1.loopText), bk1.loopText);

    // 点行 → 语境复习（abolish 有语境句）
    await tab.evaluate((w) => document.querySelector(`.bk-row[data-w="${w}"]`).click(), added.w1);
    await sleep(450);
    const rv1 = await tab.evaluate(() => ({
      act: window.__wtDebug.screens().filter((id) => document.getElementById(id).classList.contains("is-active")),
      kicker: document.getElementById("rvKicker").textContent.trim(),
      title: document.getElementById("rvTitle").textContent.trim(),
      blocks: [...document.querySelectorAll("#rvMain .ctx-block")].map((b) => b.dataset.w),
      mode: window.__wtReview.list[0].mode,
    }));
    ok("点行进入复习：语境题（看句子补词）", rv1.act.includes("s-review") && rv1.mode === "context" && rv1.title === "看句子，把漏过的词补回去" && rv1.blocks.length === 4,
      `${rv1.kicker} · ${rv1.title}`);
    ok("选项里含正确词", rv1.blocks.includes(added.w1), rv1.blocks.join(","));

    const ans1 = await tab.evaluate(async (w) => {
      const b = [...document.querySelectorAll("#rvMain .ctx-block")].find((x) => x.dataset.w === w);
      b.click();
      await new Promise((r) => setTimeout(r, 500));
      const rv = window.__wtReview;
      const st = JSON.parse(localStorage.getItem("wordtide.v5") || "{}");
      const k = Object.keys(st.revLog || {}).pop();
      return {
        state: document.getElementById("rvState").textContent.trim(),
        right: rv.right, wrong: rv.wrong,
        nextText: document.getElementById("btnRvNext").textContent.trim(), nextHidden: document.getElementById("btnRvNext").hidden,
        today: k ? st.revLog[k] : null,
      };
    }, added.w1);
    ok("答对：显示「对 · 词 词性 释义」", /^对 · /.test(ans1.state) && ans1.state.includes(added.w1) && ans1.right === 1 && ans1.wrong === 0, ans1.state);
    ok("今日账记上：复习 1 次 / 又错 0 / 从本子 1 次", !!ans1.today && ans1.today.r === 1 && ans1.today.w === 0 && ans1.today.b === 1, J(ans1.today));
    ok("完成后出现继续按钮（下一词 或 看这一轮的收获）", ans1.nextHidden === false && /^(下一词|看这一轮的收获)$/.test(ans1.nextText), ans1.nextText);

    // 退出复习回错词本 → 循环拼写
    await tab.evaluate(() => document.getElementById("btnRvExit").click());
    await sleep(350);
    const bkAfter = await tab.evaluate(() => ({
      act: window.__wtDebug.screens().filter((id) => document.getElementById(id).classList.contains("is-active")),
      today: document.getElementById("bkToday").textContent.replace(/\s+/g, " ").trim().slice(0, 60),
    }));
    ok("退出复习回到错词本，「今天」账可见", bkAfter.act.includes("s-book") && /今天复习 1 次 · 又错了 0 次/.test(bkAfter.today), bkAfter.today);

    await tab.evaluate(() => document.getElementById("btnBkLoop").click());
    await sleep(450);
    const lp0 = await tab.evaluate(() => {
      const rv = window.__wtReview;
      const it = rv.list[rv.i];
      return {
        act: window.__wtDebug.screens().filter((id) => document.getElementById(id).classList.contains("is-active")),
        kicker: document.getElementById("rvKicker").textContent.trim(),
        title: document.getElementById("rvTitle").textContent.trim(),
        loop: rv.loop, n: rv.list.length, i: rv.i, round: rv.round,
        cur: it.it.w, mode: it.mode, cells: document.querySelectorAll("#rvMask .sp-cell").length,
        inp: !!document.getElementById("rvInput"),
      };
    });
    ok("循环拼写：进入第 1 轮，看中文打词，格数 = 词长", lp0.act.includes("s-review") && lp0.loop === true && lp0.round === 1 && lp0.title === "看中文，把拼写打出来"
      && lp0.mode === "spell" && lp0.cells === lp0.cur.length && lp0.inp === true, `${lp0.kicker} · ${lp0.cur} (${lp0.cells} 格)`);
    ok("循环拼写：kicker 显示轮次与进度", /^循环拼写 · 第 1 轮 · \d\/2$/.test(lp0.kicker), lp0.kicker);

    // 拼对 → 进入下一词
    const lp1 = await tab.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const rv = window.__wtReview;
      const it = rv.list[rv.i];
      const inp = document.getElementById("rvInput");
      inp.value = it.it.w; inp.dispatchEvent(new Event("input", { bubbles: true }));
      inp.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
      await wait(400);
      return { state: document.getElementById("rvState").textContent.trim(), right: rv.right, nextText: document.getElementById("btnRvNext").textContent.trim() };
    });
    ok("循环拼写：打对记一分并显示结果", /^对 · /.test(lp1.state) && lp1.right === 1 && lp1.nextText === "下一词", lp1.state);

    const lp2 = await tab.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      document.getElementById("btnRvNext").click(); await wait(450);
      const rv = window.__wtReview;
      const it = rv.list[rv.i];
      const kick = document.getElementById("rvKicker").textContent.trim();
      const cur = it.it.w;
      // 第一次打错：只提示不结束
      const inp = document.getElementById("rvInput");
      inp.value = "zzz"; inp.dispatchEvent(new Event("input", { bubbles: true }));
      inp.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
      await wait(350);
      const tip = (document.getElementById("rvSpellTip") || {}).textContent || "";
      const wrong0 = rv.wrong;
      // 第二次打错：按「没认对」收尾
      inp.value = "zzzz"; inp.dispatchEvent(new Event("input", { bubbles: true }));
      inp.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
      await wait(450);
      return { kick, cur, tip: tip.trim(), wrong0, state: document.getElementById("rvState").textContent.trim(), wrong: rv.wrong, nextText: document.getElementById("btnRvNext").textContent.trim() };
    });
    ok("循环拼写：下一词进度 2/2", /第 1 轮 · 2\/2/.test(lp2.kick), lp2.kick);
    ok("循环拼写：第一次打错只提示「差一点」", /差一点/.test(lp2.tip) && lp2.wrong0 === 0, lp2.tip);
    ok("循环拼写：第二次打错记「不对」并给正确拼写", /^不对 · /.test(lp2.state) && lp2.state.includes(lp2.cur) && lp2.wrong === 1, lp2.state);
    ok("循环拼写：一轮结束按钮变「再打一轮」", lp2.nextText === "再打一轮", lp2.nextText);

    // 点「再打一轮」→ 第 2 轮从第 1 个开始
    const lp3 = await tab.evaluate(async () => {
      document.getElementById("btnRvNext").click();
      await new Promise((r) => setTimeout(r, 450));
      const rv = window.__wtReview;
      return { kicker: document.getElementById("rvKicker").textContent.trim(), round: rv.round, i: rv.i };
    });
    ok("循环拼写：自动接回第 2 轮第 1 个", lp3.round === 2 && lp3.i === 0 && /循环拼写 · 第 2 轮 · 1\/2/.test(lp3.kicker), lp3.kicker);

    // 中途退出 → 下次还能接着练（错词本还在）
    await tab.evaluate(() => document.getElementById("btnRvExit").click());
    await sleep(300);
    const back = await tab.evaluate(() => ({
      act: window.__wtDebug.screens().filter((id) => document.getElementById(id).classList.contains("is-active")),
      rows: document.querySelectorAll(".bk-row").length,
      stat: document.getElementById("bkStat").textContent.trim(),
    }));
    ok("退出循环拼写回到错词本，本子还在", back.act.includes("s-book") && back.rows === 2, back.stat);

    // 刷新后存档还在（localStorage）
    await tab.reload(1200);
    const persisted = await tab.evaluate(() => {
      const st = JSON.parse(localStorage.getItem("wordtide.v5") || "{}");
      return {
        cards: Object.keys(st.cards || {}).length,
        bookCount: document.getElementById("bookCount").textContent,
        hasW: !!(st.cards && st.cards["abolish"]),
        act: window.__wtDebug.screens().filter((id) => document.getElementById(id).classList.contains("is-active")),
      };
    });
    ok("刷新后存档还在：错词本 2 词、角标 2", persisted.hasW && persisted.cards >= 2 && persisted.bookCount === "2", `cards=${persisted.cards} bookCount=${persisted.bookCount} act=${persisted.act.join(",")}`);

    // 关卡列表
    await tab.evaluate(() => { if (!document.getElementById("s-home").classList.contains("is-active")) window.__wtDebug.show("s-home"); });
    await sleep(250);
    await tab.evaluate(() => document.getElementById("btnLevels").click());
    await sleep(450);
    const lv = await tab.evaluate(() => ({
      act: window.__wtDebug.screens().filter((id) => document.getElementById(id).classList.contains("is-active")),
      n: document.querySelectorAll("#lvGrid > *").length,
    }));
    ok("关卡列表 35 格", lv.act.includes("s-map") && lv.n === 35, `${lv.act.join(",")} · ${lv.n}`);

    // 离线缓存：Service Worker 登记的缓存名 = 当前版本
    const caches = await tab.evaluate(async () => { try { return await caches.keys(); } catch (e) { return ["ERR " + e]; } });
    ok("Service Worker 缓存名 = word-tide-20261212d", caches.includes("word-tide-20261212d") && !caches.some((c) => /stage/.test(c)), caches.join(","));

    ok("整个流程无 JS 异常", tab.exceptions.length === 0, tab.exceptions.slice(0, 2).join(" | ") || "0");
  } finally {
    await tab.close();
    await srv.down();
  }
}

(async () => {
  console.log(`词潮回归测试 · 站点根目录: ${ROOT}`);
  staticSuite();
  await browserSuite();
  console.log(`\n== ${results.length - failures}/${results.length} PASS ==`);
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error("CRASH", e); process.exit(2); });