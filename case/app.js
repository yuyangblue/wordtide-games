/* 案卷解密 · CASE FILES —— 独立解密应用（不含电台、不含点播）
   容器约束：经典脚本、ES2017、无内联事件、无 eval。 */
(function () {
  "use strict";

  var CASES = window.CASES || [];
  var AMAP = window.AUDIO_MAP || {};

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  /* ============================ 存档 ============================ */
  var KEY = "casefiles.v1";
  function defaults() { return { case: {}, drill: null, muted: false }; }
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var o = JSON.parse(raw);
        if (o && typeof o === "object") {
          var d = defaults();
          d.case = o.case || {};
          d.drill = o.drill || null;
          d.muted = !!o.muted;
          return d;
        }
      }
    } catch (e) {}
    return defaults();
  }
  var store = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} }

  /* ============================ 提示条 ============================ */
  var toastT = null;
  function toast(msg) {
    var d = $("toast");
    if (!d) return;
    d.textContent = msg;
    d.classList.add("on");
    if (toastT) clearTimeout(toastT);
    toastT = setTimeout(function () { d.classList.remove("on"); }, 2200);
  }

  /* ============================ 音效 ============================ */
  var actx = null;
  function ac() {
    if (!actx) {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      try { actx = new C(); } catch (e) { return null; }
    }
    if (actx.state === "suspended") { try { actx.resume(); } catch (e) {} }
    return actx;
  }
  function tone(freq, dur, type, vol, delay) {
    if (store.muted) return;
    var c = ac();
    if (!c) return;
    var t0 = c.currentTime + (delay || 0);
    var o = c.createOscillator(), g = c.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.06, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }
  var SFX = {
    tick: function () { tone(1200, 0.05, "square", 0.02); },
    good: function () { tone(880, 0.1, "sine", 0.05); tone(1320, 0.16, "sine", 0.04, 0.07); },
    bad: function () { tone(180, 0.2, "sawtooth", 0.035); tone(135, 0.24, "sawtooth", 0.03, 0.06); },
    ach: function () { tone(784, 0.1, "sine", 0.05); tone(1046, 0.1, "sine", 0.05, 0.1); tone(1318, 0.28, "sine", 0.05, 0.2); }
  };

  /* ============================ 播报 ============================ */
  var audioEl = new Audio();
  var playToken = 0, speaking = false, speakTimer = null, speakOnEnd = null;

  function stopSpeak() {
    playToken++;
    try { audioEl.pause(); audioEl.currentTime = 0; } catch (e) {}
    if (speakTimer) { clearTimeout(speakTimer); speakTimer = null; }
    speaking = false;
    speakOnEnd = null;
  }

  /* 只放包里固化的录音；没有就明说，别让按钮点了没反应 */
  function speak(text, opt) {
    opt = opt || {};
    var clip = AMAP[(opt.voice || "caller") + "|" + text];
    stopSpeak();
    var my = playToken, done = false;
    speaking = true;
    speakOnEnd = opt.onend || null;
    function fin() {
      if (done || my !== playToken) return;
      done = true; speaking = false;
      speakOnEnd = null;
      if (speakTimer) { clearTimeout(speakTimer); speakTimer = null; }
      if (opt.onend) opt.onend();
    }
    var words = String(text).split(/\s+/).length;
    var est = Math.min(240, words / 2.5) * 1000 + 4000;
    speakTimer = setTimeout(fin, est);
    if (!clip) { setTimeout(fin, 420); return; }
    audioEl.onended = fin;
    audioEl.onerror = function () { if (my === playToken) fin(); };
    audioEl.src = "audio/" + clip;
    audioEl.playbackRate = 1;
    var p = audioEl.play();
    if (p && p.catch) p.catch(function () { if (my === playToken) fin(); });
  }

  /* ============================ 案卷数据与规则 ============================ */
  function caseById(id) {
    var c = null;
    CASES.forEach(function (x) { if (x.id === id) c = x; });
    return c;
  }
  var CASE_ST = null;
  var CASE_MIN = 60;
  var DRILLS = [
    { k: "soft", n: "温和", d: "中文对照，听得懂就行" },
    { k: "blank", n: "挖空", d: "遮住关键字，点开核对" },
    { k: "unlock", n: "裸听", d: "先只给声音，播完解锁原文" }
  ];

  function caseRec(id) {
    store.case = store.case || {};
    var r = store.case[id];
    if (!r) r = store.case[id] = { found: {}, seen: {}, clock: 10, verdict: "", ev: [], done: false, tries: 0, grade: "" };
    r.found = r.found || {}; r.seen = r.seen || {}; r.ev = r.ev || [];
    if (typeof r.clock !== "number") r.clock = 10;
    return r;
  }
  function clockStr(m) {
    m = Math.max(0, m | 0);
    var h = Math.floor(m / 60) % 24, mm = m % 60;
    return ("0" + h).slice(-2) + ":" + ("0" + mm).slice(-2);
  }
  function clockLabel(rec) {
    var left = CASE_MIN - rec.clock;
    return left >= 0 ? "调查钟 " + rec.clock + "′ / " + CASE_MIN + "′" : "调查钟超时 +" + (-left) + "′";
  }
  function caseFoundN(rec) { return Object.keys(rec.found).length; }
  function drillK(st) { return (st && st.drill) || store.drill || "soft"; }
  function drillName(k) { return k === "soft" ? "温和" : k === "blank" ? "挖空" : "裸听"; }
  function caseGrade(rec, st) {
    var g = (!rec.tries && st.ev.length >= 4) ? "S" : (rec.tries <= 1 ? "A" : "B");
    function step(x) { return x === "S" ? "A" : x === "A" ? "B" : "C"; }
    if (rec.clock > CASE_MIN) g = step(g);
    if ((rec.help || 0) > 8) g = step(g);
    return g;
  }
  function maskEn(say, ri, rev) {
    var ws = String(say).split(/\s+/), hi = 0;
    return ws.map(function (w, i) {
      var core = w.replace(/[^A-Za-z']/g, "");
      var maskable = core.length >= 5 && i > 1 && i < ws.length - 2;
      if (maskable && (hi++ % 2 === 0)) {
        var key = ri + "_" + i, open = rev && rev[key];
        return '<span class="bz' + (open ? " on" : "") + '" data-bz="' + key + '" data-w="' + esc(w) + '">' +
          (open ? esc(w) : "＿＿＿") + "</span>";
      }
      return esc(w);
    }).join(" ");
  }

  /* ============================ 界面切换 ============================ */
  function show(id) {
    var all = document.querySelectorAll(".screen");
    for (var i = 0; i < all.length; i++) all[i].classList.remove("is-active");
    var el = $(id);
    if (el) el.classList.add("is-active");
    window.scrollTo(0, 0);
  }

  /* ============================ 案卷台 ============================ */
  function renderDesk() {
    var g = $("cdGrid");
    if (!g) return;
    g.innerHTML = "";
    var doneN = 0;
    CASES.forEach(function (C, i) {
      var rec = (store.case || {})[C.id] || { found: {}, done: false };
      var cn = Object.keys(rec.found || {}).length;
      if (rec.done) doneN++;
      var b = document.createElement("button");
      b.className = "sp-card case-card" + (rec.done ? " done" : "");
      b.type = "button";
      b.innerHTML = '<span class="sp-ico">' + (rec.done ? "🗃" : "🔍") + "</span>" +
        '<span class="sp-main"><span class="sp-name">' + esc(C.badge) + " · " + esc(C.title) + "</span>" +
        '<span class="sp-desc">' + esc(C.sub) + " · " + C.scenes.length + " 场景 / " + C.total +
        " 条线索 / " + C.chars.length + " 份证词</span></span>" +
        '<span class="sp-badge' + (rec.done ? " done" : "") + '">' +
        (rec.done ? (rec.grade || "已结案") + " · 重验" : "线索 " + cn + "/" + C.total) + "</span>";
      b.onclick = function () { openCase(C.id); };
      g.appendChild(b);
    });
    $("cdStat").textContent = doneN + " / " + CASES.length + " 已结";
    $("cdHint").textContent = "点一宗案卷开始 · 数字键 1–" + CASES.length + " 也能选";
  }

  /* ============================ 打开一宗案卷 ============================ */
  function openCase(id) {
    var C = caseById(id) || CASES[0];
    if (!C) return;
    CASE_ST = {
      C: C, rec: caseRec(C.id), scene: C.scenes[0].id, view: "scene", last: null,
      order: "who", vd: "", ev: [], drill: drillK(null), rev: {}, lock: {}, open: {}
    };
    stopSpeak();
    document.removeEventListener("keydown", caseKeys);
    document.addEventListener("keydown", caseKeys);
    $("caseBadge").textContent = C.badge;
    $("caseTitle").textContent = C.title;
    $("caseClock").textContent = clockLabel(CASE_ST.rec);
    $("caseExit").onclick = closeCase;
    $("caseNoteBtn").onclick = openCaseNote;
    $("caseLogBtn").onclick = openCaseLog;
    $("caseVerdict").onclick = openCaseVerdict;
    $("caseWhoBtn").onclick = function () {
      if (!CASE_ST) return;
      CASE_ST.view = CASE_ST.view === "who" ? "scene" : "who";
      renderCase();
    };
    show("s-case");
    renderCase();
    ac(); SFX.tick();
  }

  function closeCase() {
    document.removeEventListener("keydown", caseKeys);
    closeCaseMask();
    stopSpeak();
    CASE_ST = null;
    renderDesk();
    show("s-cases");
  }

  /* ============================ 案卷主渲染 ============================ */
  function renderCase() {
    var st = CASE_ST;
    if (!st) return;
    var C = st.C, rec = st.rec;
    $("caseClueN").textContent = caseFoundN(rec) + "/" + C.total;
    $("caseClock").textContent = clockLabel(rec);
    $("caseBadge").textContent = rec.done ? C.badge + " · 已结案" : C.badge;

    var tabs = $("caseTabs");
    tabs.innerHTML = "";
    C.scenes.forEach(function (s, i) {
      var b = document.createElement("button");
      b.className = "case-tab" + (st.view === "scene" && st.scene === s.id ? " on" : "");
      b.type = "button";
      var doneN = s.items.filter(function (it) { return rec.seen[it.id]; }).length;
      b.innerHTML = '<span class="ct-n">' + String.fromCharCode(65 + i) + " · " + esc(s.sub) + "</span>" +
        esc(s.n) + '<br><span class="ct-n">查过 ' + doneN + "/" + s.items.length + "</span>";
      b.onclick = function () { st.view = "scene"; st.scene = s.id; renderCase(); };
      tabs.appendChild(b);
    });

    var body = $("caseBody");
    if (st.view === "who") { renderWho(st, C, rec, body); return; }

    var sc = C.scenes.filter(function (s) { return s.id === st.scene; })[0] || C.scenes[0];
    var seenN = sc.items.filter(function (it) { return rec.seen[it.id]; }).length;
    var h = '<div class="case-sheet"><div class="cs-hd"><span>场景 · ' + esc(sc.n) + " · " + esc(sc.sub) + "</span>" +
      "<span>查过 " + seenN + "/" + sc.items.length + "</span></div>" +
      '<div class="case-desc">' + esc(sc.desc) + "</div>";
    sc.items.forEach(function (it, i) {
      var isSeen = !!rec.seen[it.id];
      var cl = it.clue ? C.clues[it.clue] : null;
      h += '<button class="case-item' + (isSeen ? " done" : "") + '" type="button" data-item="' + it.id + '">' +
        '<span class="ci-k">' + (i + 1) + "</span>" +
        '<span class="ci-n">' + esc(it.n) + "</span>" +
        '<span class="ci-st">' + (isSeen ? (cl ? "✓ 已记录" : "已查") : "查") + "</span></button>";
    });
    h += "</div>";

    h += '<div class="case-sheet"><div class="cs-hd"><span>现场记录</span><span>来源 / 时间</span></div>';
    if (st.last) {
      var lc = st.last.clue ? C.clues[st.last.clue] : null;
      h += '<div class="case-desc"><b style="color:#9beefa">' + esc(st.last.n) + " · " + clockStr(rec.clock) +
        "</b><br>" + esc(st.last.see) + "</div>";
      if (lc) h += '<div class="clue' + (lc.mis ? " mis" : "") + '" style="margin-top:8px">' +
        '<div class="cl-hd"><span class="cl-src">' + esc(lc.src) + "</span>" +
        '<span style="color:#cfe0ec">' + esc(lc.n) + "</span>" +
        '<span class="cl-t">事发 ' + esc(lc.t) + " · 记于 " + clockStr(rec.clock) + "</span></div>" +
        '<div class="cl-x">' + esc(lc.x) + "</div></div>";
    } else {
      h += '<div class="case-desc" style="color:rgba(198,216,232,.55)">还没动这里的任何东西。' +
        "点上面的物件开始查——数字键 1–" + sc.items.length + " 也行。</div>";
    }
    h += "</div>";
    body.innerHTML = h;

    Array.prototype.forEach.call(body.querySelectorAll("[data-item]"), function (b) {
      b.onclick = function () { inspectItem(b.getAttribute("data-item")); };
    });
    $("caseHint").textContent = "点物件检查 · 数字键 1–" + sc.items.length + " · T 证词 · N 线索本 · V 结案";
  }

  /* 证词页：三档听力 + 📄 读笔录（不听也能结案） */
  function renderWho(st, C, rec, body) {
    body.innerHTML = "";
    var card = document.createElement("div");
    card.className = "case-sheet";
    body.appendChild(card);

    var dk = drillK(st);
    var drillHtml = '<div class="drill">';
    DRILLS.forEach(function (d) {
      drillHtml += '<button type="button" data-drill="' + d.k + '" class="' + (d.k === dk ? "on" : "") +
        '" title="' + esc(d.d) + '">' + d.n + "</button>";
    });
    drillHtml += "</div>";

    var rows = [];
    C.chars.forEach(function (ch) {
      ch.lines.forEach(function (ln) { rows.push({ ch: ch, ln: ln }); });
    });
    if (st.order === "time") rows.sort(function (a, b) { return a.ln.t < b.ln.t ? -1 : 1; });

    var html = "";
    rows.forEach(function (r, ri) {
      var body2 = "";
      if (dk === "soft") {
        body2 = '<div class="th-line" data-say="' + ri + '"><span class="th-t">' + r.ln.t + "</span>" + esc(r.ln.tx) + "</div>";
      } else if (dk === "blank") {
        body2 = st.open[ri]
          ? '<div class="th-say">' + esc(r.ln.say) + "</div>" +
            '<div class="th-line" data-say="' + ri + '"><span class="th-t">' + r.ln.t + "</span>" + esc(r.ln.tx) + "</div>"
          : '<div class="th-say">' + maskEn(r.ln.say, ri, st.rev) + "</div>";
      } else if (!st.lock[ri]) {
        body2 = '<div class="th-lock">🔒 只给声音。听一遍，播完自动解锁英文原文与中文对照。</div>';
      } else {
        body2 = '<div class="th-say">' + esc(r.ln.say) + "</div>" +
          '<div class="th-line" data-say="' + ri + '"><span class="th-t">' + r.ln.t + "</span>" + esc(r.ln.tx) + "</div>";
      }
      html += '<div class="case-th" data-ri="' + ri + '">' +
        '<div class="th-hd">🎧 ' + esc(r.ch.n) + ' <span class="th-role">' + esc(r.ch.role) + "</span>" +
        (dk === "blank" ? '<button class="cbtn th-cn" type="button" data-cn="' + ri + '" style="font-size:10px;padding:4px 8px">中文</button>' : "") +
        '<button class="cbtn th-read" type="button" data-read="' + ri + '" style="font-size:10px;padding:4px 8px">📄 读</button>' +
        '<button class="cbtn th-play" type="button" data-say="' + ri + '" style="font-size:10px;padding:4px 8px">↻ ' +
        (dk === "unlock" && !st.lock[ri] ? "听" : "重听") + "</button></div>" + body2 + "</div>";
    });

    card.innerHTML = '<div class="cs-hd"><span>证词 · TESTIMONY（' + C.chars.length + " 人 · " + rows.length + " 条）</span>" +
      '<button class="cbtn" id="caseOrder" type="button" style="font-size:10px;padding:4px 8px">' +
      (st.order === "who" ? "按人物排" : "按时间排") + "</button></div>" + drillHtml + html;

    card.querySelector("#caseOrder").onclick = function () {
      st.order = st.order === "who" ? "time" : "who";
      renderCase();
    };
    Array.prototype.forEach.call(card.querySelectorAll("[data-drill]"), function (b) {
      b.onclick = function () {
        var k = b.getAttribute("data-drill");
        st.drill = k; store.drill = k; save(); SFX.tick(); renderCase();
        var d = DRILLS.filter(function (x) { return x.k === k; })[0] || { n: k, d: "" };
        toast("🎧 " + d.n + "档：" + d.d);
      };
    });
    Array.prototype.forEach.call(card.querySelectorAll("[data-say]"), function (el) {
      el.onclick = function () { playTestimony(rows[+el.getAttribute("data-say")], +el.getAttribute("data-say")); };
    });
    Array.prototype.forEach.call(card.querySelectorAll("[data-read]"), function (b) {
      b.onclick = function (e) {
        e.stopPropagation();
        var i2 = +b.getAttribute("data-read"), r2 = rows[i2];
        if (!r2) return;
        rec.clock += 1; st.lock[i2] = 1; st.open[i2] = 1;
        save(); ac();
        toast("📄 笔录 · " + r2.ln.t + "（记 1 分钟）");
        if (CASE_ST === st && st.view === "who") renderCase();
      };
    });
    Array.prototype.forEach.call(card.querySelectorAll("[data-bz]"), function (b) {
      b.onclick = function (e) {
        e.stopPropagation();
        var key = b.getAttribute("data-bz");
        if (st.rev[key]) return;
        st.rev[key] = 1; rec.help = (rec.help || 0) + 1; save();
        b.classList.add("on"); b.textContent = b.getAttribute("data-w");
        SFX.tick();
      };
    });
    Array.prototype.forEach.call(card.querySelectorAll("[data-cn]"), function (b) {
      b.onclick = function (e) {
        e.stopPropagation();
        var r = rows[+b.getAttribute("data-cn")];
        rec.help = (rec.help || 0) + 1; save();
        toast("中文对照：" + (r ? r.ln.tx : ""));
      };
    });
    $("caseHint").textContent = "点证词听原声 · 三档可换（" + drillName(dk) + "）· 不想听就点 📄 读（也记 1 分钟）· Esc 返回";
  }

  function playTestimony(r, ri) {
    var st = CASE_ST;
    if (!st || !r) return;
    var rec = st.rec, dk = drillK(st);
    ac();
    rec.clock += 1;
    save();
    var ce = $("caseClock");
    if (ce) ce.textContent = clockLabel(rec);
    speak(r.ln.say, {
      voice: r.ln.voice || "caller",
      onend: function () {
        if (dk !== "unlock" || st.lock[ri]) return;
        st.lock[ri] = 1;
        toast("🔓 原文解锁——再点一次就能对照");
        if (CASE_ST === st && st.view === "who") renderCase();
      }
    });
    if (dk !== "unlock") toast("🎧 " + r.ch.n + " · " + r.ln.t + "（英文原声 · 记 1 分钟）");
  }

  function inspectItem(id) {
    var st = CASE_ST;
    if (!st) return;
    var C = st.C, rec = st.rec, item = null;
    C.scenes.forEach(function (s) {
      s.items.forEach(function (it) { if (it.id === id) item = it; });
    });
    if (!item) return;
    if (rec.seen[id]) { st.last = item; renderCase(); return; }
    rec.seen[id] = 1;
    rec.clock += 1;
    st.last = item;
    if (item.clue && !rec.found[item.clue]) {
      rec.found[item.clue] = { at: clockStr(rec.clock) };
      SFX.tick();
      toast("📓 记进线索本：" + C.clues[item.clue].n);
    }
    save();
    renderCase();
  }

  function cycleScene(d) {
    var st = CASE_ST;
    if (!st) return;
    var ids = st.C.scenes.map(function (s) { return s.id; });
    var i = ids.indexOf(st.scene);
    st.view = "scene";
    st.scene = ids[(i + d + ids.length) % ids.length];
    renderCase();
  }

  function openCaseMask(html) {
    $("caseBox").innerHTML = html;
    $("caseMask").classList.add("on");
  }
  function closeCaseMask() {
    var m = $("caseMask");
    if (m) m.classList.remove("on");
  }

  /* ============================ 线索本（时间轴） ============================ */
  function openCaseNote() {
    var st = CASE_ST;
    if (!st) return;
    var C = st.C, rec = st.rec;
    var keys = Object.keys(rec.found);
    var h = '<div class="cm-hd"><b>📓 线索本 · ' + caseFoundN(rec) + "/" + C.total + "</b>" +
      '<button class="cbtn" id="cmX" type="button">收起 ×</button></div><div class="cm-body">';
    if (!keys.length) h += '<div class="case-desc">还没有记录。线索本会把来源和时间一起钉住，别急着下结论。</div>';
    keys.sort(function (a, b) {
      var A = C.clues[a] ? String(C.clues[a].t) : "", B = C.clues[b] ? String(C.clues[b].t) : "";
      if (A === B) {
        var da = (rec.found[a] || {}).at || "", db = (rec.found[b] || {}).at || "";
        return da < db ? -1 : 1;
      }
      return A < B ? -1 : 1;
    });
    var byT = {};
    keys.forEach(function (k) {
      var c = C.clues[k];
      if (!c) return;
      (byT[c.t] = byT[c.t] || []).push(k);
    });
    var clashes = Object.keys(byT).filter(function (t) {
      var g = byT[t], srcs = {};
      g.forEach(function (k) { srcs[C.clues[k].src] = 1; });
      return Object.keys(srcs).length > 1;
    });
    if (clashes.length) {
      h += '<div class="tl-x">⚠ 同一时刻对不上：' + clashes.map(function (t) {
        return esc(t) + " ×" + byT[t].length;
      }).join("、") + "。先把这几条并排放着看，别拿其中一条当铁证。</div>";
    }
    h += '<div class="tl-rail">';
    keys.forEach(function (k) {
      var c = C.clues[k];
      if (!c) return;
      h += '<div class="tl-node' + (c.mis ? " mis" : "") + '"><div class="clue' + (c.mis ? " mis" : "") + '">' +
        '<div class="cl-hd"><span class="cl-src">' + esc(c.src) + "</span>" +
        "<span>" + esc(c.n) + (c.mis ? " · 待验" : "") + "</span>" +
        '<span class="cl-t">事发 ' + esc(c.t) + " · 记于 " + esc((rec.found[k] || {}).at || "") + "</span></div>" +
        '<div class="cl-x">' + esc(c.x) + "</div></div></div>";
    });
    h += "</div></div><div class=\"cm-acts\"><button class=\"cbtn warm\" id=\"cmVerdict\" type=\"button\">⚖ 去结案</button>" +
      '<button class="cbtn" id="cmLog" type="button">📄 文本记录</button></div>';
    openCaseMask(h);
    $("cmX").onclick = closeCaseMask;
    $("cmVerdict").onclick = function () { closeCaseMask(); openCaseVerdict(); };
    $("cmLog").onclick = function () { openCaseLog(); };
  }

  function openCaseLog() {
    var st = CASE_ST;
    if (!st) return;
    var C = st.C, rec = st.rec;
    var h = '<div class="cm-hd"><b>📄 文本记录 · 完整可查</b>' +
      '<button class="cbtn" id="cmX" type="button">收起 ×</button></div><div class="cm-body">';
    C.scenes.forEach(function (s) {
      h += '<div class="clue" style="border-left-color:rgba(126,158,190,.5)"><div class="cl-hd">' +
        '<span class="cl-src">场景</span><span>' + esc(s.n) + "</span></div>";
      s.items.forEach(function (it) {
        h += '<div class="cl-x"><b>' + esc(it.n) + "</b>（" + esc(it.t) + "）：" + esc(it.see) + "</div>";
      });
      h += "</div>";
    });
    C.chars.forEach(function (ch) {
      h += '<div class="clue" style="border-left-color:rgba(79,216,232,.5)"><div class="cl-hd">' +
        '<span class="cl-src">证词</span><span>' + esc(ch.n) + " · " + esc(ch.role) + "</span></div>";
      ch.lines.forEach(function (ln) {
        h += '<div class="cl-x">' + esc(ln.t) + " · " + esc(ln.tx) + "</div>";
      });
      h += "</div>";
    });
    h += '<div class="clue"><div class="cl-hd"><span class="cl-src">线索本</span><span>' +
      caseFoundN(rec) + "/" + C.total + "</span></div>";
    Object.keys(rec.found).forEach(function (k) {
      var c = C.clues[k];
      if (c) h += '<div class="cl-x">' + esc(c.n) + "（" + esc(c.src) + " · " + esc(c.t) + "）</div>";
    });
    h += "</div>";
    if (rec.done) {
      h += '<div class="clue" style="border-left-color:rgba(61,220,132,.6)"><div class="cl-hd">' +
        '<span class="cl-src">结案时间线</span><span>' + esc(rec.grade || "") + "</span></div>";
      C.timeline.forEach(function (t) {
        h += '<div class="cl-x">' + esc(t.t) + " · " + esc(t.s) + "</div>";
      });
      h += '<div class="cl-x" style="margin-top:6px;color:#a9f2c9">' + esc(C.truth) + "</div></div>";
    }
    h += "</div>";
    openCaseMask(h);
    $("cmX").onclick = closeCaseMask;
  }

  /* ============================ 结案 ============================ */
  function openCaseVerdict() {
    var st = CASE_ST;
    if (!st) return;
    var C = st.C, rec = st.rec;
    if (rec.done) { openCaseResult(); return; }
    var h = '<div class="cm-hd"><b>⚖ 结案 · 选一个结论</b>' +
      '<button class="cbtn" id="cmX" type="button">收起 ×</button></div><div class="cm-body">' +
      '<div class="case-desc">结论只能选一个，还要附上支撑它的证据。证据不足会被打回来——线索本里的每一条都记着来源和时间。</div>' +
      '<div class="vd" id="vdBox">';
    C.verdicts.forEach(function (v) {
      h += '<button class="vd-opt' + (st.vd === v.id ? " on" : "") + '" type="button" data-vd="' + v.id + '">' +
        esc(v.tx) + "</button>";
    });
    h += '</div><div class="cs-hd" style="margin-top:10px">附上证据（至少 3 条）</div><div class="ev-pick" id="evBox">';
    var keys = Object.keys(rec.found);
    if (!keys.length) h += '<div class="case-desc">线索本还是空的，先回去查。</div>';
    keys.forEach(function (k) {
      var c = C.clues[k];
      if (!c) return;
      h += '<button type="button" data-ev="' + k + '" class="' + (st.ev.indexOf(k) >= 0 ? "on" : "") + '">' +
        "<span>" + esc(c.n) + ' <span style="color:rgba(198,216,232,.45);font-size:10px">' +
        esc(c.src) + " · " + esc(c.t) + "</span></span></button>";
    });
    h += '</div><div id="vdMsg"></div></div><div class="cm-acts">' +
      '<button class="cbtn warm" id="vdGo" type="button">提交结案</button>' +
      '<button class="cbtn" id="vdNote" type="button">📓 线索本</button></div>';
    openCaseMask(h);
    $("cmX").onclick = closeCaseMask;
    $("vdNote").onclick = openCaseNote;
    Array.prototype.forEach.call($("caseBox").querySelectorAll("[data-vd]"), function (b) {
      b.onclick = function () {
        st.vd = b.getAttribute("data-vd");
        Array.prototype.forEach.call($("caseBox").querySelectorAll("[data-vd]"), function (x) {
          x.classList.toggle("on", x === b);
        });
      };
    });
    Array.prototype.forEach.call($("caseBox").querySelectorAll("[data-ev]"), function (b) {
      b.onclick = function () {
        var k = b.getAttribute("data-ev"), i = st.ev.indexOf(k);
        if (i >= 0) st.ev.splice(i, 1); else st.ev.push(k);
        b.classList.toggle("on", i < 0);
      };
    });
    $("vdGo").onclick = function () {
      if (!st.vd) {
        $("vdMsg").innerHTML = '<span class="no" style="color:#ffadc1">✕ 还没选结论</span>';
        return;
      }
      var res = caseJudge(st.vd, st.ev);
      if (res.ok) { closeCaseMask(); finishCase(); return; }
      rec.tries = (rec.tries || 0) + 1;
      save();
      $("vdMsg").innerHTML = '<div class="case-desc" style="margin-top:8px;color:#ffb8c8">✕ ' + esc(res.msg) + "</div>";
      SFX.bad();
    };
  }

  function caseJudge(vd, ev) {
    var C = (CASE_ST && CASE_ST.C) || CASES[0];
    var v = null;
    C.verdicts.forEach(function (x) { if (x.id === vd) v = x; });
    if (!v) return { ok: false, msg: "选一个结论再提交。" };
    if (!v.why) {
      var J = C.judge || { need: [], cross: [], minEv: 3,
        needMsg: "还差直接记录，回现场再查。", crossMsg: "证据之间还咬不上，找一条能互相印证的。" };
      var miss = (J.need || []).filter(function (k) { return ev.indexOf(k) < 0; });
      var cross = (J.cross || []).filter(function (k) { return ev.indexOf(k) >= 0; });
      if (miss.length) return { ok: false, msg: J.needMsg };
      if (!cross.length) return { ok: false, msg: J.crossMsg };
      if (ev.length < (J.minEv || 3)) return { ok: false, msg: "证据不够互相咬合：结案至少要三条线索同时站得住。" };
      return { ok: true };
    }
    return { ok: false, msg: v.why };
  }

  function finishCase() {
    var st = CASE_ST;
    if (!st) return;
    var rec = st.rec;
    rec.done = true;
    rec.verdict = st.vd;
    rec.ev = st.ev.slice();
    rec.grade = caseGrade(rec, st);
    save();
    SFX.ach();
    renderCase();
    openCaseResult();
  }

  function openCaseResult() {
    var st = CASE_ST;
    if (!st) return;
    var C = st.C, rec = st.rec;
    var vt = C.verdicts.filter(function (v) { return v.id === rec.verdict; })[0] || {};
    var h = '<div class="cm-hd"><b>⚖ 结案 · ' + esc(rec.grade || "A") + " 级</b>" +
      '<button class="cbtn" id="cmX" type="button">收起 ×</button></div><div class="cm-body">' +
      '<div class="case-desc" style="color:#a9f2c9">✓ ' + esc(vt.tx || "") + "</div>" +
      '<div class="case-desc" style="color:rgba(198,216,232,.62);font-size:11.5px">' +
      esc(clockLabel(rec)) + " · 求助 " + (rec.help || 0) + " 次 · 听力档 " + drillName(drillK(st)) +
      " · 被打回 " + (rec.tries || 0) + " 次 · 附证据 " + rec.ev.length + " 条</div>" +
      '<div class="cs-hd" style="margin-top:10px">完整时间线</div>';
    C.timeline.forEach(function (t) {
      h += '<div class="tl-item"><span class="tl-t">' + esc(t.t) + "</span><span>" + esc(t.s) + "</span></div>";
    });
    h += '<div class="cs-hd" style="margin-top:10px">档案结论</div>' +
      '<div class="case-desc">' + esc(C.truth) + "</div>" +
      '<div class="cs-hd" style="margin-top:10px">你附上的证据（' + rec.ev.length + " 条）</div>";
    rec.ev.forEach(function (k) {
      var c = C.clues[k];
      if (c) h += '<div class="clue"><div class="cl-hd"><span class="cl-src">' + esc(c.src) +
        "</span><span>" + esc(c.n) + '</span><span class="cl-t">' + esc(c.t) + "</span></div></div>";
    });
    h += '</div><div class="cm-acts">' +
      '<button class="cbtn warm" id="cmCard" type="button">🖼 结案卡</button>' +
      '<button class="cbtn" id="cmLog2" type="button">📄 完整文本记录</button>' +
      '<button class="cbtn coolback" id="cmExit2" type="button">回案卷台</button></div>';
    openCaseMask(h);
    $("cmX").onclick = closeCaseMask;
    $("cmLog2").onclick = openCaseLog;
    $("cmCard").onclick = openCaseCard;
    $("cmExit2").onclick = function () { closeCaseMask(); closeCase(); };
  }

  /* ============================ 结案卡（canvas，不剧透） ============================ */
  function openCaseCard() {
    var st = CASE_ST;
    if (!st) return;
    var C = st.C, rec = st.rec;
    var W = 780, H = 1040;
    var cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    var g = cv.getContext("2d");

    function rr(x, y, w, hh, r) {
      g.beginPath();
      g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.arcTo(x + w, y, x + w, y + r, r);
      g.lineTo(x + w, y + hh - r); g.arcTo(x + w, y + hh, x + w - r, y + hh, r);
      g.lineTo(x + r, y + hh); g.arcTo(x, y + hh, x, y + hh - r, r);
      g.lineTo(x, y + r); g.arcTo(x, y, x + r, y, r); g.closePath();
    }
    function wrap(txt, x, y, maxW, lh, maxLines) {
      var s = String(txt || ""), line = "", n = 0;
      for (var i = 0; i < s.length; i++) {
        var t = line + s.charAt(i);
        if (g.measureText(t).width > maxW && line) {
          g.fillText(line, x, y); y += lh; line = s.charAt(i); n++;
          if (maxLines && n >= maxLines - 1) { line += "…"; break; }
        } else line = t;
      }
      if (line) g.fillText(line, x, y);
      return y;
    }

    var bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#090e15"); bg.addColorStop(0.55, "#0e1721"); bg.addColorStop(1, "#141d29");
    g.fillStyle = bg; g.fillRect(0, 0, W, H);

    g.fillStyle = "rgba(255,143,168,.9)"; g.beginPath(); g.arc(72, 78, 7, 0, 7); g.fill();
    g.fillStyle = "#4fd8e8"; g.font = "600 26px monospace";
    g.fillText("案卷解密 · C A S E  F I L E S", 96, 87);

    g.fillStyle = "rgba(79,216,232,.13)"; rr(56, 126, 244, 56, 12); g.fill();
    g.strokeStyle = "rgba(79,216,232,.4)"; g.lineWidth = 2; rr(56, 126, 244, 56, 12); g.stroke();
    g.fillStyle = "#8fe6f2"; g.font = "600 26px monospace"; g.fillText(C.badge, 78, 163);

    g.fillStyle = "#e9f2fb"; g.font = "700 48px sans-serif";
    var y1 = wrap(C.title, 56, 268, W - 112, 60, 2);
    g.fillStyle = "rgba(198,216,232,.72)"; g.font = "24px sans-serif";
    wrap(C.sub || "", 56, y1 + 46, W - 112, 38, 2);

    var evN = (rec.ev && rec.ev.length) || (st.ev && st.ev.length) || 0;
    var gd = rec.grade || caseGrade(rec, st);
    g.fillStyle = "rgba(255,207,138,.1)"; rr(W - 300, 400, 244, 240, 24); g.fill();
    g.strokeStyle = "rgba(255,207,138,.45)"; g.lineWidth = 2; rr(W - 300, 400, 244, 240, 24); g.stroke();
    g.fillStyle = "#ffcf8a"; g.font = "800 170px serif"; g.textAlign = "center";
    g.fillText(String(gd), W - 178, 580);
    g.font = "600 22px monospace"; g.fillStyle = "rgba(255,207,138,.75)";
    g.fillText("RANK", W - 178, 618);
    g.textAlign = "left";

    var ws = [
      ["调查用时", clockLabel(rec).replace("调查钟", "").trim()],
      ["记录线索", caseFoundN(rec) + " / " + C.total],
      ["附上证据", evN + " 条"],
      ["被打回", (rec.tries || 0) + " 次"],
      ["听力档位", drillName(drillK(st))]
    ];
    g.font = "26px monospace";
    ws.forEach(function (r, i) {
      var yy = 720 + i * 46;
      g.fillStyle = "rgba(198,216,232,.5)"; g.fillText(r[0], 58, yy);
      g.fillStyle = "#cfe0ec"; g.fillText(r[1], 300, yy);
      g.strokeStyle = "rgba(126,158,190,.18)"; g.lineWidth = 1;
      g.beginPath(); g.moveTo(56, yy + 14); g.lineTo(W - 56, yy + 14); g.stroke();
    });

    g.fillStyle = "rgba(79,216,232,.85)"; g.font = "600 24px monospace";
    g.fillText("真相我留在了档案里，只说给你听。", 56, 968);
    g.fillStyle = "rgba(198,216,232,.4)"; g.font = "22px monospace";
    g.fillText("案卷解密 · " + (C.badge.replace("CASE ", "第 ") + " 宗"), 56, 1006);

    var url = "";
    try { url = cv.toDataURL("image/png"); } catch (e) { url = ""; }
    var h = '<div class="cm-hd"><b>🖼 结案卡</b>' +
      '<button class="cbtn" id="cmX" type="button">收起 ×</button></div><div class="cm-body">' +
      (url
        ? '<div class="card-wrap"><img id="caseCardImg" alt="结案卡" src="' + url + '"></div>' +
          '<div class="case-desc" style="margin-top:8px;color:rgba(198,216,232,.6)">长按图片保存，或直接截图发出去——卡上没有结论，不会剧透。</div>'
        : '<div class="case-desc">这个环境里画不出图，截图代替吧。</div>') +
      '</div><div class="cm-acts"><button class="cbtn" id="cmBack" type="button">回结案页</button></div>';
    openCaseMask(h);
    $("cmX").onclick = closeCaseMask;
    $("cmBack").onclick = openCaseResult;
  }

  /* ============================ 键盘 ============================ */
  function caseKeys(e) {
    var sCase = $("s-case");
    if (!sCase || !sCase.classList.contains("is-active")) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var tag = ((e.target && e.target.tagName) || "").toLowerCase();
    if (tag === "input" || tag === "textarea") return;
    var k = (e.key || "").toLowerCase();
    if ($("caseMask").classList.contains("on")) {
      if (k === "escape") { e.preventDefault(); closeCaseMask(); }
      return;
    }
    if (!CASE_ST) return;
    if (k === "escape") { e.preventDefault(); closeCase(); return; }
    if (k === "n") { e.preventDefault(); openCaseNote(); return; }
    if (k === "l") { e.preventDefault(); openCaseLog(); return; }
    if (k === "v") { e.preventDefault(); openCaseVerdict(); return; }
    if (k === "t") { e.preventDefault(); CASE_ST.view = CASE_ST.view === "who" ? "scene" : "who"; renderCase(); return; }
    if (k === "d") {
      e.preventDefault();
      var ks = DRILLS.map(function (d) { return d.k; });
      var ci = ks.indexOf(drillK(CASE_ST));
      var nk = ks[(ci + 1) % ks.length];
      CASE_ST.drill = nk; store.drill = nk; save(); renderCase();
      toast("🎧 听力档切到「" + drillName(nk) + "」");
      return;
    }
    if (k === "[") { e.preventDefault(); cycleScene(-1); return; }
    if (k === "]") { e.preventDefault(); cycleScene(1); return; }
    var n = "123456789".indexOf(e.key);
    if (n < 0) return;
    if (CASE_ST.view !== "scene") return;
    var sc = CASE_ST.C.scenes.filter(function (s) { return s.id === CASE_ST.scene; })[0];
    if (!sc || !sc.items[n]) return;
    e.preventDefault();
    inspectItem(sc.items[n].id);
  }

  /* ============================ 启动 ============================ */
  function bindDeskKeys() {
    document.addEventListener("keydown", function (e) {
      var s = $("s-cases");
      if (!s || !s.classList.contains("is-active")) return;
      if ($("caseMask").classList.contains("on")) return;
      var n = "123456789".indexOf(e.key);
      if (n < 0 || n >= CASES.length) return;
      e.preventDefault();
      openCase(CASES[n].id);
    });
  }

  function boot() {
    if (!CASES.length) {
      document.body.innerHTML = '<div style="color:#cfe0ec;font:14px/1.9 monospace;padding:40px 20px">案卷数据没加载出来。</div>';
      return;
    }
    renderDesk();
    bindDeskKeys();
    // 深链：#<caseId> 直接进那一宗
    var hid = (location.hash || "").replace("#", "");
    if (hid && caseById(hid)) openCase(hid);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  // 给自动化探针留的接口
  window.__CF = {
    CASES: CASES, store: store, save: save, openCase: openCase, closeCase: closeCase,
    renderCase: renderCase, renderDesk: renderDesk, inspectItem: inspectItem,
    openCaseNote: openCaseNote, openCaseLog: openCaseLog, openCaseVerdict: openCaseVerdict,
    openCaseResult: openCaseResult, openCaseCard: openCaseCard, caseJudge: caseJudge,
    caseGrade: caseGrade, clockLabel: clockLabel, drillK: drillK, speak: speak, stopSpeak: stopSpeak,
    caseState: function () { return CASE_ST; }
  };
})();
