/* 小工具启动护盾：环境兜底 + 错误可视化 + new Audio() → WebAudio(base64) */
(function () {
  var LITE = "en-US";
  var ERR = (window.__MF_ERRS = window.__MF_ERRS || []);

  /* ---------- 0. 错误收集与可视化（真机上唯一的线索） ---------- */
  function renderErr() {
    try {
      var d = document.getElementById("__mfErr");
      if (!d) {
        d = document.createElement("div");
        d.id = "__mfErr";
        d.setAttribute("style", "position:fixed;left:0;right:0;bottom:0;z-index:9999;background:rgba(120,12,24,.94);color:#fff;font:12px/1.5 -apple-system,BlinkMacSystemFont,'PingFang SC',sans-serif;padding:8px 12px;max-height:38%;overflow:auto;white-space:pre-wrap;word-break:break-all");
        d.addEventListener("click", function () { d.style.display = "none"; });
        (document.body || document.documentElement).appendChild(d);
      }
      d.style.display = "block";
      var last = ERR[ERR.length - 1];
      d.textContent = "⚠ 运行出错（点这里关闭）\n" + last.k + ": " + last.m +
        (ERR.length > 1 ? "\n…共 " + ERR.length + " 条" : "");
    } catch (e) {}
  }
  function pushErr(kind, msg, quiet) {
    try {
      ERR.push({ k: kind, m: String(msg == null ? "" : (msg.message || msg)).slice(0, 240), t: Date.now(), q: !!quiet });
      if (ERR.length > 8) ERR.shift();
      if (!quiet) renderErr();
    } catch (e) {}
  }
  window.addEventListener("error", function (e) {
    pushErr("error", (e && (e.message || (e.error && e.error.message))) || "unknown");
  });
  window.addEventListener("unhandledrejection", function (e) {
    var r = e && e.reason;
    pushErr("promise", (r && (r.message || r)) || "rejected");
  });
  // 资源加载错误不冒泡，用捕获阶段收：音频分包加载失败只静默记录（玩法有无音频兜底）
  window.addEventListener("error", function (e) {
    var t = e && e.target;
    if (t && t.tagName === "SCRIPT" && /audiod+.js/.test(t.src || "")) {
      pushErr("audio-script", String(t.src).split("/").pop() + " 加载失败", true);
    }
  }, true);

  /* ---------- 1. 存档兜底：被禁用时退到内存，别让 loadStore 炸掉启动 ---------- */
  (function () {
    try {
      window.localStorage.setItem("__mf_probe", "1");
      window.localStorage.removeItem("__mf_probe");
    } catch (e) {
      var MEM = {};
      var shim = {
        getItem: function (k) { return Object.prototype.hasOwnProperty.call(MEM, k) ? MEM[k] : null; },
        setItem: function (k, v) { MEM[k] = String(v); },
        removeItem: function (k) { delete MEM[k]; },
        clear: function () { MEM = {}; },
        key: function (i) { var ks = Object.keys(MEM); return ks[i] || null; }
      };
      Object.defineProperty(shim, "length", { get: function () { return Object.keys(MEM).length; } });
      try { Object.defineProperty(window, "localStorage", { configurable: true, get: function () { return shim; } }); } catch (e2) {}
      window.__MF_STORE_MEM = true;
      pushErr("storage", "存档不可用，已改用内存存档", true);   // 静默降级，不打扰玩家
    }
  })();

  /* ---------- 2. 语音合成兜底：缺接口 / 接口残缺 / getVoices 抛错都算不可用 ---------- */
  (function () {
    function define(k, v) {
      try { Object.defineProperty(window, k, { configurable: true, writable: true, value: v }); }
      catch (e) { try { window[k] = v; } catch (e2) {} }
    }
    function usable() {
      var ss = window.speechSynthesis;
      if (!ss || typeof ss.getVoices !== "function" || typeof ss.speak !== "function") return false;
      try { ss.getVoices(); } catch (e) { return false; }
      return true;
    }
    function stub() {
      define("speechSynthesis", {
        getVoices: function () { return []; },
        speak: function (u) {
          // 静音但有节奏：给剧情留一口气，别让流程卡住
          setTimeout(function () { try { u.onend && u.onend(); } catch (e) {} }, 1100);
        },
        cancel: function () {}, pause: function () {}, resume: function () {},
        paused: false, speaking: false, pending: false, onvoiceschanged: null
      });
    }
    if (!usable()) { stub(); window.__MF_TTS = "stub"; } else { window.__MF_TTS = "native"; }
    if (typeof window.SpeechSynthesisUtterance !== "function") {
      define("SpeechSynthesisUtterance", function (t) {
        this.text = String(t == null ? "" : t); this.lang = LITE; this.rate = 0.95;
        this.pitch = 1; this.volume = 1; this.voice = null; this.onend = null; this.onerror = null;
      });
    }
  })();

  /* ---------- 3. 音频：new Audio() → WebAudio + atob(base64) ---------- */
  var AU = { node: null, timer: null, src: "", rate: 1, muted: false, attrs: {}, ctx: null, broken: false };
  function actx() {
    if (AU.ctx) return AU.ctx;
    var C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    try { AU.ctx = new C(); } catch (e) { AU.broken = true; return null; }
    return AU.ctx;
  }
  function stop() {
    if (AU.timer) { clearTimeout(AU.timer); AU.timer = null; }
    if (AU.node) { var n = AU.node; AU.node = null; try { n.onended = null; n.stop(0); } catch (e) {} }
  }

  function FakeAudio() {
    this.onended = null; this.onerror = null;
    this.volume = 1; this.loop = false; this.crossOrigin = null;
    this._l = { ended: [], error: [], canplay: [], loadedmetadata: [] };
    this._text = "";
  }
  FakeAudio.prototype.addEventListener = function (t, fn) {
    if (!fn) return;
    (this._l[t] = this._l[t] || []).push(fn);
  };
  FakeAudio.prototype.removeEventListener = function (t, fn) {
    var a = this._l[t] || [], i = a.indexOf(fn);
    if (i >= 0) a.splice(i, 1);
  };
  FakeAudio.prototype.dispatch = function (t) {
    var a = this._l[t] || [], i;
    for (i = 0; i < a.length; i++) { try { a[i].call(this, { type: t }); } catch (e) {} }
    if (t === "ended" && typeof this.onended === "function") { try { this.onended(); } catch (e) {} }
  };
  Object.defineProperty(FakeAudio.prototype, "preload", { get: function () { return "metadata"; }, set: function () {} });
  Object.defineProperty(FakeAudio.prototype, "currentTime", { get: function () { return 0; }, set: function (v) { if (v === 0 || v === "0") stop(); } });
  Object.defineProperty(FakeAudio.prototype, "muted", { get: function () { return AU.muted; }, set: function (v) { AU.muted = !!v; } });
  Object.defineProperty(FakeAudio.prototype, "playbackRate", { get: function () { return AU.rate; }, set: function (v) { AU.rate = v; } });
  Object.defineProperty(FakeAudio.prototype, "src", {
    get: function () { return AU.src; },
    set: function (v) { AU.src = String(v == null ? "" : v); }
  });
  Object.defineProperty(FakeAudio.prototype, "duration", { get: function () { return 0; } });
  Object.defineProperty(FakeAudio.prototype, "readyState", { get: function () { return 0; } });
  Object.defineProperty(FakeAudio.prototype, "networkState", { get: function () { return 0; } });
  Object.defineProperty(FakeAudio.prototype, "paused", { get: function () { return !AU.node; } });
  FakeAudio.prototype.load = function () {};
  FakeAudio.prototype.canPlayType = function () { return "maybe"; };
  FakeAudio.prototype.pause = function () { stop(); };
  FakeAudio.prototype.setAttribute = function (k, v) { AU.attrs[k] = String(v); };
  FakeAudio.prototype.getAttribute = function (k) { return AU.attrs[k] === undefined ? null : AU.attrs[k]; };
  FakeAudio.prototype.removeAttribute = function (k) { delete AU.attrs[k]; };
  // 没有语音包 / 解码失败 / 上下文不可用：不推进剧情（不派发 ended，让站点自己的
  // 计时器接管），只在界面报「播放失败」并给重试入口。
  FakeAudio.prototype.play = function () {
    var self = this;
    stop();
    psSet("prep");
    return new Promise(function (resolve) {
      var fail = function (why) {
        if (AU.timer) { clearTimeout(AU.timer); AU.timer = null; }
        AU.node = null;
        var c2 = null;
        try { c2 = actx(); } catch (e) {}
        psSet(c2 ? "fail" : "silent");
        psHint(true, why || "这段声音没放出来 · 点这里重试");
        resolve();
      };
      var f = "";
      try { f = String(AU.src).split("/").pop().split("?")[0]; } catch (e) {}
      var b64 = null;
      try { b64 = window.AUDIO && window.AUDIO[f]; } catch (e) {}
      var c = null;
      try { c = actx(); } catch (e) {}
      if (!b64) { AU.timer = setTimeout(function () { fail("本地没有这条语音（共 " + (window.AUDIO ? Object.keys(window.AUDIO).length : 0) + " 条可用）· 点这里重试"); }, 500); return; }
      if (!c) { AU.timer = setTimeout(function () { fail("这台设备放不了网页音频 · 可以先用「原文」看稿"); }, 500); return; }
      try {
        var bin = atob(b64), len = bin.length, ab = new ArrayBuffer(len), u8 = new Uint8Array(ab);
        for (var i = 0; i < len; i++) u8[i] = bin.charCodeAt(i);
        var done = false;
        var onBuf = function (buf) {
          if (done) return; done = true;
          if (AU.src.indexOf(f) < 0) { resolve(); return; }
          try {
            var s = c.createBufferSource();
            s.buffer = buf;
            s.playbackRate.value = Math.min(2, Math.max(0.5, AU.rate));
            s.connect(c.destination);
            AU.node = s;
            s.onended = function () { AU.node = null; psSet("done"); self.dispatch("ended"); resolve(); };
            s.start(0);
            psSet("play");
            psHint(false);
            AU.timer = setTimeout(function () {
              if (AU.node === s) { AU.node = null; psSet("done"); self.dispatch("ended"); resolve(); }
            }, (buf.duration || 0) * 1000 / (AU.rate || 1) + 2500);
          } catch (e) { fail("播放被系统拦住了 · 点这里重试"); }
        };
        var onBad = function () { if (done) return; done = true; fail("这段音频解不开 · 点这里重试"); };
        if (typeof c.decodeAudioData === "function") {
          try { c.decodeAudioData(ab, onBuf, onBad); } catch (e) { onBad(); }
        } else { onBad(); }
      } catch (e) { fail("这段音频解不开 · 点这里重试"); }
    });
  };
  window.Audio = FakeAudio;
  window.__mfAudioStop = stop;

  /* ---------- 4. 播放状态：设备带读数 + 纸面重试 + 内存存档提醒 ---------- */
  var PS = { el: null, dot: null, txt: null, hint: null, toast: null, lastBtn: null, state: "idle" };
  var PS_TONE = {
    idle: ["#5b6478", "待命"],
    prep: ["#e6b455", "准备中…"],
    play: ["#46e08a", "正在播放"],
    done: ["#5aa6ff", "可重听"],
    fail: ["#ff5f6d", "播放失败"],
    silent: ["#ffb648", "无声 · 点重试"]
  };
  function psInit() {
    if (PS.el) return true;
    var top = document.querySelector(".live-deck .ld-top");
    if (!top) return false;
    var sp = document.createElement("span");
    sp.id = "mfPlayState";
    sp.setAttribute("style", "display:inline-flex;align-items:center;gap:6px;margin-left:8px;padding:3px 9px;border-radius:999px;background:rgba(0,0,0,.4);border:1px solid rgba(255,255,255,.14);font:11px/1.2 -apple-system,BlinkMacSystemFont,sans-serif;color:#c7d2e5;white-space:nowrap");
    var dot = document.createElement("i");
    dot.setAttribute("style", "width:6px;height:6px;border-radius:50%;background:#5b6478");
    var txt = document.createElement("b");
    txt.setAttribute("style", "font-weight:600;letter-spacing:.05em");
    txt.textContent = "待命";
    sp.appendChild(dot); sp.appendChild(txt);
    top.appendChild(sp);
    PS.el = sp; PS.dot = dot; PS.txt = txt;
    return true;
  }
  function psSet(s) {
    PS.state = s;
    if (!psInit()) return;
    var t = PS_TONE[s] || PS_TONE.idle;
    PS.dot.style.background = t[0];
    PS.dot.style.boxShadow = "0 0 8px " + t[0];
    PS.txt.textContent = t[1];
  }
  function psHint(on, text) {
    var rep = document.getElementById("btnRep");
    if (!rep) return;
    if (!PS.repHtml) PS.repHtml = rep.innerHTML;
    if (on) {
      // 失败时把「重听」这一键就地改成重试入口：不新增布局，手机首屏的题和键组都不动
      rep.innerHTML = "⚠ 重试这段";
      rep.setAttribute("data-warn", "1");
      rep.style.borderColor = "rgba(255,120,120,.72)";
      rep.style.color = "#ffb3b3";
      rep.title = text || "这段声音没放出来，点这里再放一次";
      if (text) psToast("⚠ " + text, 3400);
    } else {
      rep.innerHTML = PS.repHtml;
      rep.removeAttribute("data-warn");
      rep.style.borderColor = "";
      rep.style.color = "";
      rep.title = "";
    }
  }
  function psToast(text, ms) {
    if (!PS.toast) {
      var d = document.createElement("div");
      d.id = "mfToast";
      d.setAttribute("style", "position:fixed;left:12px;right:12px;bottom:86px;z-index:9998;padding:9px 12px;border-radius:10px;background:rgba(24,20,14,.94);border:1px solid rgba(255,196,120,.5);color:#ffd9a3;font:12px/1.5 -apple-system,sans-serif;box-shadow:0 8px 22px rgba(0,0,0,.4);display:none");
      d.addEventListener("click", function () { d.style.display = "none"; });
      (document.body || document.documentElement).appendChild(d);
      PS.toast = d;
    }
    PS.toast.textContent = text;
    PS.toast.style.display = "block";
    if (PS.timer) clearTimeout(PS.timer);
    PS.timer = setTimeout(function () { PS.toast.style.display = "none"; }, ms || 3200);
  }
  // 记住玩家点的播放键，失败重试时原样再按一次
  document.addEventListener("click", function (e) {
    var b = e.target && e.target.closest && e.target.closest(".cbtn,#replayLine,#btnPlayL");
    if (b) PS.lastBtn = b;
  }, true);
  // 矮屏（约 780 高）收紧稿纸与键组，保证当前题与三个操作键同屏
  function fitTune() {
    if (document.getElementById("mfFitTune")) return;
    var s = document.createElement("style");
    s.id = "mfFitTune";
    s.textContent = "@media (max-height:820px){" +
      // 短屏把窗带整条让掉：题面和操作优先，设备带仍在
      ".live-booth .live-win{display:none !important}" +

      ".live-body{padding:9px 11px 4px !important;gap:6px !important}" +
      ".paper{padding:9px 10px !important}" +
      ".paper .choice{padding:7px 9px !important;font-size:12.5px !important;line-height:1.42 !important}" +
      ".paper .script{font-size:13px !important;line-height:1.55 !important}" +
      ".tile{padding:6px 10px !important;font-size:12.5px !important}" +
      ".paper{max-height:calc(100vh - 350px) !important;overflow:auto !important}" +
      ".keypad{gap:6px !important}" +
      ".key{padding:8px !important}" +
      ".kbd-hint{display:none !important}" +
      ".danmu{display:none !important}" +
      ".toast{bottom:4px !important;padding:5px 10px !important;font-size:11.5px !important;line-height:1.3 !important;max-width:88vw !important}" +
      "#mfToast{bottom:6px !important}" +
      "}" +
      // 845 左右（小红书常见高度）不压缩排版，只给稿纸一个高度上限，长文/来信也不会把键组顶出首屏
      "@media (min-height:821px) and (max-height:900px){" +
      ".paper{max-height:calc(100vh - 400px) !important;overflow:auto !important}" +
      "}";
    (document.head || document.documentElement).appendChild(s);
  }
  // 只能内存存档时，下播前提醒：关闭后进度可能丢
  // 用冒泡委托：下播键万一被重渲染换掉节点也不会丢监听
  document.addEventListener("click", function (e) {
    var t = e.target;
    while (t && t !== document) {
      if (t.id === "btnStop") {
        if (window.__MF_STORE_MEM) psToast("⚠ 存档不可用：这一期只记在内存里，关掉页面后进度会丢", 4200);
        return;
      }
      t = t.parentNode;
    }
  }, true);
  document.addEventListener("DOMContentLoaded", function () {
    fitTune();
    psInit();
  });
  window.addEventListener("resize", fitTune);

  /* ---------- 5. 给真机留的自检口：只报能力状态与错误类别 ---------- */
  window.__MF_DIAG = function () {
    var cats = {};
    for (var i = 0; i < ERR.length; i++) cats[ERR[i].k] = (cats[ERR[i].k] || 0) + 1;
    var caps = { store: window.__MF_STORE_MEM ? "memory" : "persist", play: PS.state, clips: -1, tts: "no", webaudio: "no" };
    try { caps.clips = Object.keys(window.AUDIO || {}).length; } catch (e) {}
    caps.tts = window.__MF_TTS || ((window.speechSynthesis && typeof window.speechSynthesis.speak === "function") ? "native" : "missing");
    try {
      var c = actx();
      caps.webaudio = c ? (c.state || "ok") : "missing";
    } catch (e) { caps.webaudio = "broken"; }
    var out = JSON.stringify({ caps: caps, errors: cats });
    try { console.log("[MF_DIAG] " + out); } catch (e) {}
    return out;
  };
})();
