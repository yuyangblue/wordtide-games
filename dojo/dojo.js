/* 听力道场 CET-6 DOJO
   长对话 → ☎ 对练（接话 + 考核）；篇章 → ✉ 盲训（无题干）；讲座 → 抄 抄经（挖词 + 考核） */
(function () {
  "use strict";
  var SETS = (window.CET6_DATA && window.CET6_DATA.sets) || [];
  var M = window.CET6_MODES || {};
  var KEY = "dojo.v1";
  var RANKS = [
    { x: 0, n: "白带", e: "白", c: "#e8e6df" }, { x: 260, n: "黄带", e: "黄", c: "#e0b45c" },
    { x: 700, n: "绿带", e: "绿", c: "#6fd3a8" }, { x: 1500, n: "蓝带", e: "蓝", c: "#5aa9e6" },
    { x: 2800, n: "棕带", e: "棕", c: "#c08050" }, { x: 4600, n: "黑带", e: "黑", c: "#9aa39b" }
  ];
  var MODE = {
    A: { k: "duel", ico: "☎", n: "对练", sub: "接对方一句，再接考题" },
    B: { k: "blind", ico: "✉", n: "盲训", sub: "只有选项，没有题干" },
    C: { k: "copy", ico: "抄", n: "抄经", sub: "边听边把词补回去" }
  };
  var app = document.getElementById("app");

  /* ================= 存档 ================= */
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function today() { var d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function blank() { return { xp: 0, parts: {}, wrong: [], days: {}, day: null, comboBest: 0, totalQ: 0, totalOk: 0 }; }
  var S = load();
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return blank();
      var o = JSON.parse(raw), b = blank();
      for (var k in b) if (!(k in o)) o[k] = b[k];
      if (o.day && o.day.d !== today()) o.day = null;
      return o;
    } catch (e) { return blank(); }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }
  function day() { if (!S.day || S.day.d !== today()) S.day = { d: today(), p: 0, c: 0, r: 0 }; return S.day; }
  function rankOf(xp) {
    var r = RANKS[0], nx = null;
    for (var i = 0; i < RANKS.length; i++) if (xp >= RANKS[i].x) { r = RANKS[i]; nx = RANKS[i + 1] || null; }
    return { cur: r, next: nx };
  }
  function streak() {
    var n = 0, d = new Date();
    for (var i = 0; i < 400; i++) {
      var k = d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
      var rec = S.days[k];
      if (rec && rec.p > 0) { n++; d.setDate(d.getDate() - 1); }
      else if (i === 0) { d.setDate(d.getDate() - 1); }
      else break;
    }
    return n;
  }

  /* ================= 工具 ================= */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function setById(id) { for (var i = 0; i < SETS.length; i++) if (SETS[i].id === id) return SETS[i]; return null; }
  function partOf(set, pid) { for (var i = 0; i < set.parts.length; i++) if (set.parts[i].i === pid) return set.parts[i]; return null; }
  function qsOf(set, pid) { return set.qs.filter(function (q) { return q.p === pid; }); }
  function pkey(sid, pid) { return sid + ":" + pid; }
  function pState(sid, pid) { return S.parts[pkey(sid, pid)]; }
  function modeOf(part) { return MODE[part.sec] || MODE.B; }
  function routeOf(part) { var k = modeOf(part).k; return (k === "duel" ? "d" : k === "copy" ? "c" : "b"); }

  /* ================= 路由 ================= */
  var route = { name: "home" }, flt = "";
  function parseHash() {
    var h = (location.hash || "").replace(/^#/, ""), p = h.split("/");
    if ((p[0] === "d" || p[0] === "b" || p[0] === "c") && p.length >= 3) return { name: "lv", sid: p[1], pid: +p[2] };
    if (p[0] === "r" && p.length >= 3) return { name: "review", sid: p[1], pid: +p[2] };
    if (p[0] === "w") return { name: "wrong" };
    if (p[0] === "s") return { name: "stats" };
    return { name: "home" };
  }
  function go(h) { if (location.hash === "#" + h) { render(); return; } location.hash = "#" + h; }
  window.addEventListener("hashchange", function () { render(); });
  window.addEventListener("resize", function () {
    if (D && D.kind === "copy" && document.getElementById("pool")) fitPool();
  });

  /* ================= 音频 ================= */
  var A = new Audio();
  A.preload = "auto";
  A.setAttribute("playsinline", ""); A.setAttribute("webkit-playsinline", "");
  A.style.display = "none";
  document.body.appendChild(A);          // iOS 需要在 DOM 里的 audio 才肯播
  var FAST = /[?&]fast=1/.test(location.search);   // 自动化验收：不真的播，直接走流程
  var cur = { src: "", rate: 1, stop: 0, cb: null };
  function loadAudio(src) {
    if (cur.src === src) return;
    cur.src = src; cur.stop = 0; cur.cb = null;
    A.src = src; A.playbackRate = cur.rate;
  }
  function fmt(t) { if (!isFinite(t) || t < 0) t = 0; var m = Math.floor(t / 60), s = Math.floor(t % 60); return m + ":" + (s < 10 ? "0" : "") + s; }
  function canSeek() { return !!(A.seekable && A.seekable.length && A.seekable.end(0) > 0); }
  // 只跳位置、不设停止点：用于「进考核起播」「从考题开头重听」
  function seekPlay(st) {
    var t = Math.max(0, st || 0), fire = function () {
      if (canSeek()) { try { A.currentTime = t; } catch (e) { } }
      cur.stop = 0; cur.cb = null;
      A.play().catch(function () { });
    };
    if (FAST) return;
    if (A.readyState >= 1) fire();
    else {
      var done = false, h = function () {
        if (done) return; done = true;
        A.removeEventListener("loadedmetadata", h);
        fire();
      };
      A.addEventListener("loadedmetadata", h);
      try { A.load(); } catch (e) { }
      setTimeout(h, 4000);
    }
  }
  function playRange(st, en, cb) {
    if (FAST) { cur.stop = 0; cur.cb = null; if (cb) setTimeout(cb, 260); return; }
    var seek = Math.max(0, st || 0);
    var fire = function () {
      if (canSeek()) { try { A.currentTime = seek; } catch (e) { } }
      else if (A.currentTime >= (en || 0) - 0.4) {   // 不支持 Range 的服务器：只能线性播，过了就跳过
        cur.stop = 0; cur.cb = null;
        if (cb) setTimeout(cb, 60);
        return;
      }
      cur.stop = en || 0; cur.cb = cb || null;
      A.play().catch(function () { });
    };
    // 没元数据时直接设 currentTime 会被丢掉，必须等 loadedmetadata
    if (A.readyState >= 1) fire();
    else {
      var done = false;
      var h = function () {
        if (done) return; done = true;
        A.removeEventListener("loadedmetadata", h);
        fire();
      };
      A.addEventListener("loadedmetadata", h);
      try { A.load(); } catch (e) { }
      setTimeout(h, 4000);   // 加载失败也别把人卡死
    }
  }
  function stopAll() { try { A.pause(); } catch (e) { } cur.stop = 0; cur.cb = null; }
  A.onerror = function () { var h = document.getElementById("hint"); if (h) h.textContent = "音频加载失败"; };
  A.ontimeupdate = function () {
    var d = A.duration || 0, t = A.currentTime || 0;
    var f = document.getElementById("pfill"), dot = document.getElementById("pdot"), tm = document.getElementById("ptm");
    if (f) f.style.width = (d ? t / d * 100 : 0) + "%";
    if (dot) dot.style.left = (d ? t / d * 100 : 0) + "%";
    if (tm) tm.textContent = fmt(t) + " / " + fmt(d);
    if (cur.stop && t >= cur.stop - 0.03) {
      A.pause(); cur.stop = 0;
      var fn = cur.cb; cur.cb = null;
      if (fn) setTimeout(fn, 45);
    }
  };
  function playerHTML(part, mini) {
    if (mini) {
      // 对练不给进度条：拖动会打乱逐句节奏，只留"重放对方这句"
      return '<div class="pl mini"><div class="r2" style="margin-top:0">' +
        '<button class="chip" data-act="replay-say">↺ 重放对方这句</button>' +
        '<button class="chip" data-act="review">📄 原文</button>' +
        '<div style="flex:1"></div><span class="tiny dim" id="hint">' + modeOf(part).sub + '</span></div></div>';
    }
    return '<div class="pl"><div class="r1"><button class="pbtn" id="pbtn">▶</button>' +
      '<div class="pbar" id="pbar"><i id="pfill"></i><b id="pdot"></b></div>' +
      '<div class="ptm" id="ptm">0:00 / 0:00</div></div>' +
      '<div class="r2"><button class="chip' + (cur.rate !== 1 ? " on" : "") + '" data-act="rate">' + cur.rate + 'x</button>' +
      '<button class="chip" data-act="replay">↺ 重听</button>' +
      '<button class="chip" data-act="review">📄 原文</button>' +
      '<div style="flex:1"></div><span class="tiny dim" id="hint">' + modeOf(part).sub + '</span></div></div>';
  }
  function wirePlayer(part, autoplay) {
    var btn = document.getElementById("pbtn"), bar = document.getElementById("pbar");
    if (btn) {
      btn.onclick = function () { if (A.paused) A.play().catch(function () { }); else A.pause(); };
      A.onplay = function () { btn.textContent = "❚❚"; };
      A.onpause = function () { btn.textContent = "▶"; };
      A.onended = function () { btn.textContent = "▶"; };
    }
    if (bar) {
      bar.onclick = function (e) {
        var r = bar.getBoundingClientRect();
        // 只挪位置，不动流程中的停止点与回调：拖过头会在 ontimeupdate 里自然触发
        if (isFinite(A.duration) && A.duration > 0) A.currentTime = Math.max(0, (e.clientX - r.left) / r.width) * A.duration;
      };
    }
    A.onloadedmetadata = function () {
      var tm = document.getElementById("ptm");
      if (tm) tm.textContent = fmt(A.currentTime) + " / " + fmt(A.duration);
    };
    if (autoplay === false) return;
    A.currentTime = 0; cur.stop = 0;
    A.play().catch(function () { });
  }

  /* ================= 句时间戳 ================= */
  function sentTimes(sid, pid, lines) {
    var ts = (M.align && M.align[sid] && M.align[sid][pid]) || null;
    var map = {};
    if (ts) ts.forEach(function (x) { map[x.i] = x; });
    var totalW = 0;
    lines.forEach(function (l) { totalW += l[1].split(/\s+/).length; });
    var dur = isFinite(A.duration) ? A.duration : 0;
    var accW = 0, out = [];
    lines.forEach(function (l, k) {
      var w = l[1].split(/\s+/).length, t = map[k + 1];
      var st = t ? t.start : (totalW ? accW / totalW * dur : 0);
      var en = t ? t.end : (totalW ? (accW + w) / totalW * dur : 0);
      out.push({ spk: l[0], en: l[1], zh: l[2], st: st, en_: en });
      accW += w;
    });
    return out;
  }

  /* ================= 首页 ================= */
  function renderHome() {
    var rk = rankOf(S.xp), base = rk.cur.x, nx = rk.next ? rk.next.x : rk.cur.x;
    var pct = rk.next ? Math.min(100, Math.round((S.xp - base) / Math.max(1, nx - base) * 100)) : 100;
    var acc = S.totalQ ? Math.round(S.totalOk / S.totalQ * 100) : 0;
    var dy = day();
    var yms = [];
    SETS.forEach(function (s) { if (yms.indexOf(s.ym) < 0) yms.push(s.ym); });
    var shown = flt ? SETS.filter(function (s) { return s.ym === flt; }) : SETS;

    var h = '<div class="hd"><div class="tt"><div class="sub">CET-6 · LISTENING</div><h1>听力道场</h1></div>' +
      '<button class="iconbtn" data-act="stats">📊</button></div>';

    h += '<div class="belt"><div class="row"><div class="kb" style="color:' + rk.cur.c + ';border-color:' + rk.cur.c + '55">' + rk.cur.e + '</div>' +
      '<div style="flex:1"><div class="nm">' + rk.cur.n + '</div><div class="tiny dim mono">' + S.xp + ' 修行值' +
      (rk.next ? ' · 距 ' + rk.next.n + ' 还差 ' + (rk.next.x - S.xp) : ' · 已满级') + '</div></div>' +
      '<div class="acc"><b>' + acc + '%</b><span>总命中</span></div></div>' +
      '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
      '<div class="meta"><span>已练 ' + countDone() + ' 篇 · ' + S.totalQ + ' 题</span><span>连续 ' + streak() + ' 天</span></div></div>';

    h += '<div class="sect"><b>今日功课</b><span>' + (dy.p >= 1 && dy.c >= 5 && dy.r >= 2 ? "已完成" : "完成后明日刷新") + '</span></div><div class="tasks">';
    [{ tx: "完成 1 篇", now: Math.min(dy.p, 1), need: 1, ic: "🎧" },
     { tx: "打出 5 连对", now: Math.min(dy.c, 5), need: 5, ic: "⚡" },
     { tx: "复盘 2 道错题", now: Math.min(dy.r, 2), need: 2, ic: "↻" }].forEach(function (t) {
      var done = t.now >= t.need;
      h += '<div class="task' + (done ? " done" : "") + '"><div class="ck">✓</div><div class="tx">' + t.ic + ' ' + t.tx + '</div>' +
        '<div class="pg mono">' + t.now + '/' + t.need + '</div></div>';
    });
    h += '</div>';

    h += '<div class="sect"><b>题库</b><span>' + shown.length + ' 套 · ' + shown.length * 25 + ' 题</span><div class="sp"></div>' +
      '<button class="ychip" data-act="rand" style="border-color:rgba(111,211,168,.4);color:#a9ecd0">🎲 随机一篇</button></div>';
    if (yms.length > 1) {
      h += '<div class="ymbar"><button class="ychip' + (flt ? "" : " on") + '" data-ym="">全部</button>';
      yms.forEach(function (y) { h += '<button class="ychip' + (flt === y ? " on" : "") + '" data-ym="' + y + '">' + y.replace("-", ".") + '</button>'; });
      h += '</div>';
    }
    shown.forEach(function (set) {
      var ok = 0, tot = 0, dn = 0;
      set.parts.forEach(function (p) { var st = pState(set.id, p.i); if (st) { ok += st.ok; tot += st.tot; dn++; } });
      h += '<div class="setcard" data-set="' + set.id + '"><div class="top"><div class="nm">' + esc(set.name) + '</div>' +
        '<div class="pct">' + (dn ? ok + '/' + tot : "未开始") + '</div></div><div class="tiles">';
      set.parts.forEach(function (p) {
        var st = pState(set.id, p.i), cls = "", md = modeOf(p);
        if (st) { var rt = st.ok / st.tot; cls = rt >= 0.99 ? "pass" : rt >= 0.5 ? "half" : "bad"; }
        h += '<div class="tile ' + cls + '" data-part="' + p.i + '"><span class="g">' + md.ico + '</span>' + (st ? st.ok + '/' + st.tot : "P" + p.i) + '</div>';
      });
      h += '</div><div class="foot"><span>☎ 对练 ×2</span><span>✉ 盲训 ×2</span><span>抄 抄经 ×3</span></div></div>';
    });
    h += tabbar("home");
    app.innerHTML = h;
  }
  function countDone() { var n = 0; for (var k in S.parts) if (S.parts[k]) n++; return n; }
  function tabbar(on) {
    return '<div class="tabbar"><div class="inner">' +
      '<button class="tab' + (on === "home" ? " on" : "") + '" data-tab="home"><span class="i">🥋</span>修行</button>' +
      '<button class="tab' + (on === "wrong" ? " on" : "") + '" data-tab="wrong"><span class="i">📕</span>错题</button>' +
      '<button class="tab' + (on === "stats" ? " on" : "") + '" data-tab="stats"><span class="i">📈</span>战绩</button></div></div>';
  }

  /* ================= 关卡：对练 ================= */
  var D = null;
  function freshD(sid, pid, kind) {
    return { k: sid + ":" + pid, sid: sid, pid: pid, kind: kind, phase: "talk", i: 0, from: 0, ans: {},
      right: 0, asked: 0, fill: {}, fillOk: 0, fillTot: 0, combo: 0, recorded: false, selB: null };
  }
  function lvHead(part, set) {
    return '<div class="lvhd"><button class="iconbtn" data-act="back">←</button><div class="t"><div class="n">' +
      modeOf(part).ico + ' ' + modeOf(part).n + ' · ' + esc(part.label) + '</div>' +
      '<div class="s">' + esc(set.name) + ' · 第 ' + part.q[0] + '-' + part.q[1] + ' 题</div></div>' +
      '<div class="combo' + (D.combo > 0 ? "" : " zero") + '" id="combo">⚡<span>' + D.combo + '</span></div></div>';
  }

  function renderDuel(sid, pid) {
    var set = setById(sid); if (!set) { go(""); return; }
    var part = partOf(set, pid); if (!part) { go(""); return; }
    var mode = M.duel && M.duel[sid] && M.duel[sid][pid];
    if (!mode || !mode.turns || !mode.turns.length) { go("b/" + sid + "/" + pid); return; }
    if (!D || D.k !== sid + ":" + pid) D = freshD(sid, pid, "duel");
    D.set = set; D.part = part; D.turns = mode.turns;

    var h = lvHead(part, set) + playerHTML(part, true);
    h += '<div class="hintline" id="playhint">' +
      (mode.role ? '你演对话里的 <b>' + esc(mode.role) + '</b> 这一方（' + (mode.role === "W" ? "女声" : mode.role === "M" ? "男声" : "另一人") + '）。' : '') +
      '对方先开口，说到该你接的地方会停一下——从四句里挑最接得上的一句，选完继续往下演。</div>';
    h += '<div class="chat" id="chat"></div><div id="slot"></div><div style="height:28px"></div>';
    app.innerHTML = h;
    loadAudio(part.audio);
    wirePlayer(part, false);

    if (D.phase === "talk") {
      if (D.i === 0 && D.from === 0) setTimeout(function () { talkStep(); }, 100);
      else talkStep();
    } else {
      enterExam(true);
    }
  }

  function sentsOf() { return sentTimes(D.sid, D.pid, D.part.lines); }

  function addBub(spk, text, muted) {
    var c = document.getElementById("chat");
    var b = document.createElement("div");
    b.className = "bub them" + (muted ? " muted" : "");
    b.innerHTML = '<span class="who">' + esc(spk || "旁白") + '</span>' + esc(text);
    c.appendChild(b);
    c.scrollTop = c.scrollHeight;
    return b;
  }

  function talkStep() {
    var ss = sentsOf();
    var t = D.turns[D.i];
    var stopAt = t.i - 1;
    var idx = D.from;
    (function next() {
      if (idx >= stopAt) { askTurn(t); return; }
      var s = ss[idx];
      var b = document.createElement("div");
      b.className = "bub them muted";
      b.innerHTML = '<span class="who">' + esc(s.spk || "旁白") + '</span>' +
        '<span class="ph">正在说<span class="dots"><i></i><i></i><i></i></span></span>';
      document.getElementById("chat").appendChild(b);
      document.getElementById("chat").scrollTop = 99999;
      D.lastSay = { st: s.st, en: s.en_ };     // "对方这句"= 正在说的这句
      // 长句（>8s）等 6 秒还没读完就先把文字亮出来，别让人对着省略号干等
      var reveal = function () {
        if (!b.classList.contains("muted")) return;
        b.classList.remove("muted");
        b.innerHTML = '<span class="who">' + esc(s.spk || "旁白") + '</span>' + esc(s.en);
        document.getElementById("chat").scrollTop = 99999;
      };
      var tip = null;
      if (s.en_ - s.st > 8) tip = setTimeout(reveal, 6000);
      playRange(s.st, s.en_, function () {
        if (tip) clearTimeout(tip);
        reveal();
        setTimeout(function () { idx++; next(); }, 180);
      });
    })();
  }

  function askTurn(t) {
    var hint = document.getElementById("hint");
    if (hint) hint.textContent = "轮到你回应了：挑最接得上的一句";
    document.getElementById("slot").innerHTML = '<div class="choices" id="choices">' +
      t.opts.map(function (o, i) {
        return '<button class="choice" data-choice="' + i + '"><span class="k">' + "ABCD"[i] + '</span><span>' + esc(o) + '</span></button>';
      }).join("") + '</div>';
  }

  function pickChoice(i) {
    var t = D.turns[D.i];
    var box = document.getElementById("choices");
    if (!box || box.classList.contains("locked")) return;
    box.classList.add("locked");
    var good = i === t.ok;
    Array.prototype.forEach.call(box.querySelectorAll(".choice"), function (el, idx) {
      if (idx === t.ok) el.classList.add("right");
      else if (idx === i) el.classList.add("wrong");
      else el.classList.add("dimmed");
      el.classList.add("locked");
    });
    var c = document.getElementById("chat");
    var my = document.createElement("div");
    my.className = "bub me" + (good ? "" : " bad");
    my.innerHTML = '<span class="who">你 · ' + "ABCD"[i] + (good ? " · 接上了" : " · 没接上") + '</span>' + esc(t.opts[i]);
    c.appendChild(my);
    D.asked++;
    if (good) { D.right++; D.combo++; }
    else {
      D.combo = 0;
      var rb = document.createElement("div");
      rb.className = "bub them";
      rb.style.borderColor = "rgba(111,211,168,.42)";
      rb.innerHTML = '<span class="who">本该这么说</span>' + esc(t.b);
      c.appendChild(rb);
      S.wrong.push({ tag: D.sid, p: D.pid, n: "接话", s: t.a, my: t.opts[i], ok: t.opts[t.ok], ts: Date.now(), tries: 0, kind: "接话" });
      save();
    }
    bumpCombo();
    c.scrollTop = 99999;

    // 播对方的真实下一句（选对时它就是"你"刚说的那句的原声）
    D.lastSay = { st: t.st, en: t.en };
    playRange(t.st, t.en, function () {
      my.classList.add("settled");
      c.scrollTop = 99999;
      D.i++;
      D.from = t.i;
      if (D.i >= D.turns.length) {
        // 起播点要落在「对话刚说完」的位置，直接从念题开始，而不是从最后一个卡点往后拖几十秒
        var alx = (M.align && M.align[D.sid] && M.align[D.sid][D.pid]) || [];
        var tail = alx.length ? alx[alx.length - 1].end : 0;
        D.phase = "exam";
        D.examFrom = Math.max(t.en, tail ? tail - 0.6 : 0);
        setTimeout(function () { enterExam(true); }, 320);
      }
      else setTimeout(function () { document.getElementById("slot").innerHTML = ""; talkStep(); }, 320);
    });
  }

  function bumpCombo() {
    var cb = document.getElementById("combo");
    if (D.combo > (D.maxCombo || 0)) D.maxCombo = D.combo;
    if (!cb) return;
    cb.querySelector("span").textContent = D.combo;
    cb.classList.toggle("zero", !D.combo);
    cb.classList.add("combo-bump");
    setTimeout(function () { cb.classList.remove("combo-bump"); }, 400);
    if (D.combo >= 1) { var d = day(); d.c = Math.max(d.c || 0, Math.min(5, D.combo)); save(); }
  }

  /* ================= 关卡：盲训 ================= */
  function renderBlind(sid, pid) {
    var set = setById(sid); if (!set) { go(""); return; }
    var part = partOf(set, pid); if (!part) { go(""); return; }
    if (!D || D.k !== sid + ":" + pid) { D = freshD(sid, pid, "blind"); D.phase = "exam"; }
    D.set = set; D.part = part;
    var qs = qsOf(set, pid);

    var h = lvHead(part, set) + playerHTML(part);
    h += '<div class="hintline">整篇只放一次，屏幕上没有题干——靠选项反推问题，选完才揭晓。</div>';
    h += '<div class="qwrap">' + qs.map(function (q) { return qcardHTML(q, D.ans[q.n], !!D.ans[q.n]); }).join("") + '</div>';
    h += '<div style="height:28px"></div>';
    app.innerHTML = h;
    loadAudio(part.audio);
    wirePlayer(part, true);
    if (allAns(qs)) setTimeout(function () { showResult(); }, 150);
  }

  /* ================= 题卡 ================= */
  function qcardHTML(q, st, reveal) {
    var answered = !!st;
    var cls = "qc" + (answered ? " reveal" : "");
    var h = '<div class="' + cls + '" data-qc="' + q.n + '"><div class="qh"><span class="qn">Q' + q.n + '</span>' +
      (answered ? '<span class="qt">' + esc(q.t || "考点") + '</span>' : '') + '</div>' +
      '<div class="qmask">？ ？ ？</div><p class="qs">' + esc(q.s) + '</p><div class="opts">';
    q.o.forEach(function (o, oi) {
      var L = "ABCD"[oi], c2 = "opt";
      if (answered) {
        c2 += " locked";
        if (L === q.a) c2 += " right";
        else if (st.my === L) c2 += " wrong";
        else c2 += " dimmed";
      }
      h += '<button class="' + c2 + '" data-opt="' + L + '" data-q="' + q.n + '"><span class="k">' + L + '</span><span>' + esc(o) + '</span></button>';
    });
    h += '</div><div class="exp"><b>答案 ' + q.a + '</b>' + esc(ansText(q)) +
      (q.lc ? '<div class="quote">' + esc(q.lc) + '</div>' : '') +
      '<div class="tagrow">' + (st && st.my && st.my !== q.a ? '<span class="tagx">你选了 ' + st.my + '</span>' : '') +
      '<span class="tagx">' + esc(q.t || "考点") + '</span></div></div></div>';
    return h;
  }
  function ansText(q) { var i = "ABCD".indexOf(q.a); return i >= 0 ? q.o[i] : ""; }
  function ansByLetter(q, L) { var i = "ABCD".indexOf(L); return i >= 0 ? q.o[i] : L; }
  function allAns(qs) { for (var i = 0; i < qs.length; i++) if (!D.ans[qs[i].n]) return false; return true; }

  function answerQ(qn, L) {
    if (D.ans[qn]) return;
    var set = setById(D.sid), qs = qsOf(set, D.pid), q = null;
    for (var i = 0; i < qs.length; i++) if (qs[i].n === qn) q = qs[i];
    if (!q) return;
    D.ans[qn] = { my: L };
    if (L === q.a) D.combo++; else {
      D.combo = 0;
      S.wrong.push({ tag: D.sid, p: D.pid, n: qn, s: q.s, my: ansByLetter(q, L), ok: ansText(q),
        ts: Date.now(), tries: 0, kind: q.t || "考点" });
      save();
    }
    var el = document.querySelector('[data-qc="' + qn + '"]');
    if (el) el.outerHTML = qcardHTML(q, D.ans[qn], true);
    bumpCombo();
    if (allAns(qs)) setTimeout(function () { showResult(); }, 200);
  }

  /* ================= 进入考核 ================= */
  function enterExam(autoplay) {
    var set = D.set || setById(D.sid);
    var part = D.part || partOf(set, D.pid);
    var qs = qsOf(set, D.pid);
    var slot = document.getElementById("slot");
    if (!slot) return;
    var hint = document.getElementById("hint");
    if (hint) hint.textContent = "考题：录音里念题，屏幕只有选项";
    var ph = document.getElementById("playhint");
    if (ph) ph.innerHTML = '对话演完了。下面按考试顺序听题：录音念题，你只看到选项，选完才揭晓。';
    // 对话演完就蒙上，避免回看原文答题
    var chat = document.getElementById("chat");
    if (chat && !document.getElementById("veilbar")) {
      chat.classList.add("veil");
      var bar = document.createElement("div");
      bar.className = "veilbar"; bar.id = "veilbar";
      bar.innerHTML = '<span>对话已蒙上 · 做完再回看</span><button data-act="unveil">临时看</button>';
      chat.parentNode.insertBefore(bar, chat);
    }
    slot.innerHTML = '<div class="sect" style="margin-top:18px"><b>考核</b><span>录音念题 · 只有选项</span></div>' +
      '<div class="minirow"><button class="chip" data-act="rehear">↺ 从考题开头重听</button></div>' +
      '<div class="qwrap">' + qs.map(function (q) { return qcardHTML(q, D.ans[q.n], !!D.ans[q.n]); }).join("") + '</div>' +
      '<div style="height:24px"></div>';
    if (autoplay) {
      seekPlay(Math.max(0, (D.examFrom || part.examAt || 0) - 0.5));
    }
  }

  /* ================= 关卡：抄经 ================= */
  function renderCopy(sid, pid) {
    var set = setById(sid); if (!set) { go(""); return; }
    var part = partOf(set, pid); if (!part) { go(""); return; }
    var mode = M.copy && M.copy[sid] && M.copy[sid][pid];
    if (!mode || !mode.blanks || !mode.blanks.length) { go("b/" + sid + "/" + pid); return; }
    if (!D || D.k !== sid + ":" + pid) {
      D = freshD(sid, pid, "copy");
      D.mode = mode; D.phase = "fill";
      var pool = [];
      mode.blanks.forEach(function (b) { pool = pool.concat(b.pool); });
      pool = pool.filter(function (v, i, a) { return a.indexOf(v) === i; });
      pool.sort(function () { return Math.random() - 0.5; });
      D.pool = pool;
    }
    D.set = set; D.part = part;

    var h = lvHead(part, set) + playerHTML(part);
    h += '<div class="sutra" id="sutra"></div>';
    h += '<div class="cta"><div class="t"><b id="fillstat"></b><span>填完核对一下，再进考题</span></div>' +
      '<button data-act="checksutra">核对</button></div>';
    h += '<div id="slot"></div>';
    h += '<div class="pool" id="pool"><div class="pl-t">词库 · 先点空位再点词，点词会自动落进下一个空</div><div class="words">' +
      D.pool.map(function (w) {
        var used = usedWord(w);
        return '<button class="wchip' + (used ? " used" : "") + '" data-w="' + esc(w) + '">' + esc(w) + '</button>';
      }).join("") + '</div></div>';
    h += '<div style="height:12px"></div>';
    app.innerHTML = h;
    if (D.phase === "exam") {
      var pl = document.getElementById("pool"); if (pl) pl.style.display = "none";
      enterExam(false);
    }
    paintSutra();
    loadAudio(part.audio);
    wirePlayer(part, true);
    fitPool();
  }

  function usedWord(w) { for (var b in D.fill) if (D.fill[b] === w) return true; return false; }

  // 底部固定词库会盖住正文，按它真实高度给 #app 留出空间
  function fitPool() {
    var pl = document.getElementById("pool");
    if (!pl || pl.style.display === "none") { app.style.paddingBottom = ""; return; }
    app.style.paddingBottom = (pl.offsetHeight + 18) + "px";
  }

  function paintSutra() {
    var part = D.part, mode = D.mode, html = "";
    part.lines.forEach(function (l, si) {
      var bl = {};
      mode.blanks.forEach(function (b, bi) { if (b.s === si) bl[b.t] = bi; });
      var toks = l[1].split(" ");
      html += '<div>' + toks.map(function (t, ti) {
        if (bl[ti] !== undefined) {
          var bi = bl[ti], v = D.fill[bi];
          return '<span class="bl' + (D.selB === String(bi) ? " sel" : "") + '" data-bl="' + bi + '">' + esc(v || "____") + '</span>';
        }
        return esc(t);
      }).join(" ") + '</div>';
    });
    var el = document.getElementById("sutra");
    if (el) el.innerHTML = html;
    var st = document.getElementById("fillstat");
    if (st) st.textContent = "已填 " + Object.keys(D.fill).length + " / " + mode.blanks.length;
    Array.prototype.forEach.call(document.querySelectorAll(".wchip"), function (x) {
      x.classList.toggle("used", usedWord(x.getAttribute("data-w")));
    });
  }

  function checkSutra() {
    var mode = D.mode, ok = 0;
    mode.blanks.forEach(function (b, i) {
      var el = document.querySelector('[data-bl="' + i + '"]');
      var right = D.fill[i] === b.w;
      if (right) ok++;
      if (el) { el.classList.toggle("ok", right); el.classList.toggle("no", !right); }
    });
    D.fillOk = ok; D.fillTot = mode.blanks.length;
    var st = document.getElementById("fillstat");
    if (st) st.textContent = "填空 " + ok + " / " + D.fillTot + " · 已进考核";
    D.phase = "exam";
    var pl = document.getElementById("pool"); if (pl) pl.style.display = "none";
    enterExam(true);
    setTimeout(function () {
      var slot = document.getElementById("slot");
      if (slot) slot.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 260);
  }

  /* ================= 结算 ================= */
  function showResult() {
    if (!D || D.recorded) return;
    D.recorded = true;
    var set = D.set || setById(D.sid), part = D.part || partOf(set, D.pid);
    var qs = qsOf(set, D.pid);
    var examOk = 0, examTot = qs.length;
    qs.forEach(function (q) { if (D.ans[q.n] && D.ans[q.n].my === q.a) examOk++; });
    var talkOk = D.right || 0, talkTot = D.asked || 0;
    var fillOk = D.fillOk || 0, fillTot = D.fillTot || 0;
    var ok = examOk + talkOk + fillOk, tot = examTot + talkTot + fillTot;
    var xp = examOk * 10 + talkOk * 8 + fillOk * 4 + (examOk === examTot ? 20 : 0);

    S.xp += xp;
    S.totalQ += examTot; S.totalOk += examOk;
    S.parts[pkey(D.sid, D.pid)] = { ok: ok, tot: tot, ts: Date.now() };
    var d = day(); d.p = (d.p || 0) + 1;
    S.days[today()] = S.days[today()] || { p: 0 };
    S.days[today()].p = (S.days[today()].p || 0) + 1;
    if (D.combo > (S.comboBest || 0)) S.comboBest = D.combo;
    save();

    var rate = tot ? Math.round(ok / tot * 100) : 0;
    var face = rate >= 90 ? "🏆" : rate >= 70 ? "🎯" : "🧱";
    var word = rate >= 90 ? "这一档打得漂亮" : rate >= 70 ? "稳住了，还差一点" : "这档还得再过一遍";    var box = document.createElement("div");
    box.className = "result";
    box.innerHTML = '<div class="rbox"><div class="tiny dim" style="letter-spacing:.2em">' + esc(part.label) + '</div>' +
      '<div class="rscore">' + ok + '<small> / ' + tot + '</small></div>' +
      '<div class="rline">' + face + ' ' + word + '</div>' +
      '<div class="rxp">+' + xp + ' 修行值</div>' +
      '<div class="tiny dim" style="margin-top:8px">考题 ' + examOk + '/' + examTot +
      (talkTot ? ' · 接话 ' + talkOk + '/' + talkTot : '') + (fillTot ? ' · 填空 ' + fillOk + '/' + fillTot : '') +
      ' · 最高连对 ⚡' + (D.maxCombo || D.combo) + '</div>' +
      '<div class="rbtns"><button class="rbtn" data-act="stay">留在这里</button>' +
      '<button class="rbtn pri" data-act="toReview">看原文复盘</button></div>' +
      '<div style="margin-top:9px"><button class="rbtn" style="width:100%" data-act="next">下一篇 →</button></div></div>';
    document.body.appendChild(box);
    stopAll();
  }

  /* ================= 复盘 ================= */
  function renderReview(sid, pid) {
    var set = setById(sid); if (!set) { go(""); return; }
    var part = partOf(set, pid); if (!part) { go(""); return; }
    var qs = qsOf(set, pid);
    loadAudio(part.audio);
    var h = '<div class="lvhd"><button class="iconbtn" data-act="back">←</button><div class="t"><div class="n">原文 · ' + esc(part.label) + '</div>' +
      '<div class="s">' + esc(set.name) + '</div></div><button class="iconbtn" data-act="hidezh">中</button></div>';
    h += playerHTML(part);
    h += '<div class="lines" id="lines">';
    part.lines.forEach(function (l, i) {
      h += '<div class="ln" data-t="' + i + '"><span class="sp">' + esc(l[0] || "") + '</span><span class="tx">' + esc(l[1]) +
        (l[2] ? '<span class="zh">' + esc(l[2]) + '</span>' : '') + '</span></div>';
    });
    h += '</div>';
    if (part.zh) h += '<div class="zhbox" id="zhbox" hidden><div class="zhhead">参考译文</div><div class="zhbody">' +
      esc(part.zh).replace(/\n/g, "<br>") + '</div></div>';
    h += '<div style="height:26px"></div>';
    app.innerHTML = h;
    wirePlayer(part, false);

    var ss = sentTimes(sid, pid, part.lines);
    qs.forEach(function (q) {
      var lc = (q.lc || "").split(/\s+/).slice(0, 7).join(" ").toLowerCase();
      if (lc.length < 10) return;
      part.lines.forEach(function (l, i) {
        if (l[1].toLowerCase().indexOf(lc) >= 0) {
          var el = document.querySelector('.ln[data-t="' + i + '"]');
          if (el) el.classList.add("hl");
        }
      });
    });
    document.getElementById("lines").addEventListener("click", function (e) {
      var el = e.target.closest(".ln"); if (!el) return;
      var i = +el.getAttribute("data-t");
      if (ss[i] && ss[i].en_ > ss[i].st) playRange(ss[i].st, ss[i].en_, null);
    });
  }

  /* ================= 错题 / 战绩 ================= */
  function renderWrong() {
    var h = '<div class="hd"><div class="tt"><div class="sub">REVIEW</div><h1>错题</h1></div>' +
      '<button class="iconbtn" data-act="back">←</button></div>';
    if (!S.wrong.length) {
      h += '<div class="empty"><div class="e">📕</div>还没有错题<br><span class="tiny">错过的题都会记在这里</span></div>';
    } else {
      var byKind = {};
      S.wrong.forEach(function (w) { var k = w.kind || "考点"; byKind[k] = (byKind[k] || 0) + 1; });
      var arr = Object.keys(byKind).sort(function (a, b) { return byKind[b] - byKind[a]; });
      h += '<div class="diag"><b>你的漏洞</b><div>' + arr.slice(0, 4).map(function (k) {
        return "· " + esc(k) + "：" + byKind[k] + " 次";
      }).join("<br>") + '</div></div>';
      S.wrong.forEach(function (w, i) {
        h += '<div class="wcard' + (i === 0 ? " open" : "") + '" data-wc="' + i + '"><div class="wh"><span class="wn">Q</span><div class="wt">' +
          esc(w.s || "（对练接话）") + '</div></div><div class="wb">' +
          '<div class="wrow"><b>你选</b><span>' + esc(w.my || "-") + '</span></div>' +
          '<div class="wrow"><b>正确</b><span>' + esc(w.ok || "-") + '</span></div>' +
          '<div class="wrow"><b>出处</b><span>' + esc((w.tag || "") + " · P" + (w.p || "")) + '</span></div>' +
          '<div class="wrow"><b>考点</b><span>' + esc(w.kind || "-") + '</span></div></div></div>';
      });
    }
    h += tabbar("wrong");
    app.innerHTML = h;
  }

  function renderStats() {
    var acc = S.totalQ ? Math.round(S.totalOk / S.totalQ * 100) : 0;
    var h = '<div class="hd"><div class="tt"><div class="sub">STATS</div><h1>战绩</h1></div>' +
      '<button class="iconbtn" data-act="back">←</button></div>';
    h += '<div class="statgrid">' + stat(S.xp, "修行值") + stat(acc + "%", "命中率") +
      stat(countDone(), "练过篇数") + stat(S.totalQ, "累计题数") +
      stat(streak() + " 天", "连续") + stat(S.wrong.length, "待清错") + '</div>';
    h += '<div class="sect"><b>近 30 天</b><span>每天练一篇就亮</span></div><div class="heat">';
    for (var i = 29; i >= 0; i--) {
      var d = new Date(); d.setDate(d.getDate() - i);
      var key = d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
      var rec = S.days[key], n = rec ? rec.p : 0;
      h += '<i class="' + (n >= 3 ? "l3" : n >= 2 ? "l2" : n >= 1 ? "l1" : "") + '"></i>';
    }
    h += '</div><div style="height:30px"></div>' + tabbar("stats");
    app.innerHTML = h;
  }
  function stat(v, k) { return '<div class="stat"><div class="v">' + v + '</div><div class="k">' + k + '</div></div>'; }

  /* ================= 分发 ================= */
  function render() {
    route = parseHash();
    app.style.paddingBottom = "";
    if (route.name !== "lv" && route.name !== "review") stopAll();
    if (route.name === "home") renderHome();
    else if (route.name === "lv") {
      var set = setById(route.sid), part = set && partOf(set, route.pid);
      if (!part) { go(""); return; }
      var k = modeOf(part).k;
      if (k === "duel") renderDuel(route.sid, route.pid);
      else if (k === "copy") renderCopy(route.sid, route.pid);
      else renderBlind(route.sid, route.pid);
    }
    else if (route.name === "review") renderReview(route.sid, route.pid);
    else if (route.name === "wrong") renderWrong();
    else renderStats();
  }

  /* ================= 事件 ================= */
  document.addEventListener("click", function (e) {
    var t = e.target;

    var tab = t.closest("[data-tab]");
    if (tab) { var kk = tab.getAttribute("data-tab"); go(kk === "home" ? "" : kk); return; }

    var ym = t.closest("[data-ym]");
    if (ym) { flt = ym.getAttribute("data-ym") || ""; renderHome(); return; }

    var tile = t.closest("[data-part]");
    if (tile) {
      var card = tile.closest("[data-set]");
      if (card) { openPart(card.getAttribute("data-set"), +tile.getAttribute("data-part")); return; }
    }
    var setEl = t.closest("[data-set]");
    if (setEl) {
      var set = setById(setEl.getAttribute("data-set")), pid = 1;
      for (var i = 0; i < set.parts.length; i++) if (!pState(set.id, set.parts[i].i)) { pid = set.parts[i].i; break; }
      openPart(set.id, pid);
      return;
    }

    var ch = t.closest("[data-choice]");
    if (ch) { if (D && D.phase === "talk") pickChoice(+ch.getAttribute("data-choice")); return; }

    var opt = t.closest("[data-opt]");
    if (opt) { answerQ(+opt.getAttribute("data-q"), opt.getAttribute("data-opt")); return; }

    var bl = t.closest("[data-bl]");
    if (bl) {
      var bi = bl.getAttribute("data-bl");
      if (D.fill[bi]) delete D.fill[bi];
      D.selB = (D.selB === bi ? null : bi);
      paintSutra();
      return;
    }
    var w = t.closest("[data-w]");
    if (w) {
      var word = w.getAttribute("data-w");
      if (D.selB !== null && D.selB !== undefined) {
        for (var b in D.fill) if (D.fill[b] === word) delete D.fill[b];
        D.fill[D.selB] = word; D.selB = null;
        paintSutra();
      } else {
        D.selB = null;
        Array.prototype.forEach.call(document.querySelectorAll(".wchip"), function (x) {
          x.classList.toggle("sel", x.getAttribute("data-w") === word);
        });
        // 点词后自动挑第一个空位
        var firstEmpty = null;
        D.mode.blanks.forEach(function (bb, ii) { if (firstEmpty === null && !D.fill[ii]) firstEmpty = ii; });
        if (firstEmpty !== null) { D.fill[firstEmpty] = word; paintSutra(); }
      }
      return;
    }

    var wc = t.closest(".wcard .wh");
    if (wc) { wc.parentNode.classList.toggle("open"); return; }

    var act = t.closest("[data-act]");
    if (!act) return;
    var a = act.getAttribute("data-act");

    if (a === "back") { stopAll(); history.length > 1 ? history.back() : go(""); }
    else if (a === "stats") go("s");
    else if (a === "review") { if (D) go("r/" + D.sid + "/" + D.pid); }
    else if (a === "rate") {
      var rates = [1, 0.85, 1.15, 1.25], idx = rates.indexOf(cur.rate);
      cur.rate = rates[(idx + 1) % rates.length];
      A.playbackRate = cur.rate;
      act.textContent = cur.rate + "x";
      act.classList.toggle("on", cur.rate !== 1);
    }
    else if (a === "replay") { A.currentTime = 0; A.play().catch(function () { }); }
    else if (a === "replay-say") {
      var sg = D && D.lastSay;
      if (!sg || !(sg.en > sg.st)) return;
      var keepStop = cur.stop, keepCb = cur.cb, keepT = A.currentTime;
      if (keepCb) A.pause();                      // 正播着流程句：暂停，重放完再接着播
      playRange(sg.st, sg.en, function () {
        if (keepCb) {
          cur.stop = keepStop; cur.cb = keepCb;
          A.currentTime = keepT;
          A.play().catch(function () { });
        }
      });
    }
    else if (a === "rehear") {
      var ex = (D && D.examFrom) || (D && D.part && D.part.examAt) || 0;
      seekPlay(Math.max(0, ex - 0.5));
    }
    else if (a === "unveil") {
      var chatEl = document.getElementById("chat");
      if (!chatEl) return;
      chatEl.classList.toggle("veil");
      var on = !chatEl.classList.contains("veil");
      var vb = document.getElementById("veilbar");
      if (vb) {
        vb.firstChild.textContent = on ? "对话已展开 · 再点收起" : "对话已蒙上 · 做完再回看";
        vb.lastChild.textContent = on ? "收起" : "临时看";
      }
    }
    else if (a === "hidezh") {
      var zb = document.getElementById("zhbox"); if (!zb) return;
      zb.hidden = !zb.hidden; act.classList.toggle("on", !zb.hidden);
    }
    else if (a === "rand") {
      var pool = [];
      SETS.forEach(function (s) { s.parts.forEach(function (p) { if (!pState(s.id, p.i)) pool.push([s.id, p.i]); }); });
      if (!pool.length) SETS.forEach(function (s) { s.parts.forEach(function (p) { pool.push([s.id, p.i]); }); });
      var one = pool[Math.floor(Math.random() * pool.length)];
      openPart(one[0], one[1]);
    }
    else if (a === "checksutra") checkSutra();
    else if (a === "stay") { var r = document.querySelector(".result"); if (r) r.remove(); }
    else if (a === "toReview") { var r2 = document.querySelector(".result"); if (r2) r2.remove(); go("r/" + D.sid + "/" + D.pid); }
    else if (a === "next") {
      var r3 = document.querySelector(".result"); if (r3) r3.remove();
      var set5 = setById(D.sid), nxt = D.pid + 1;
      if (nxt > set5.parts.length) { go(""); return; }
      openPart(set5.id, nxt);
    }
  });

  function openPart(sid, pid) {
    var set = setById(sid); if (!set) return;
    var part = partOf(set, pid); if (!part) return;
    go(routeOf(part) + "/" + sid + "/" + pid);
  }

  render();

  if (/[?&]debug=1/.test(location.search)) {
    window.__dojo = { A: A, cur: cur, getD: function () { return D; }, sents: sentsOf };
  }
})();
