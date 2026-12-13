/* ===========================================================
   词潮 · CET-6 打字战
   闯关模式：1037 词固定分组，一关 20~35 个词，走杀戮尖塔式分支地图。
   深渊模式：无关卡，房间一直往下开。
   =========================================================== */

(function () {
  "use strict";

  var STORE_KEY = "wordtide.v5";
  var STORE_VER = 6;
  var ENEMY_H = 88;
  /* 出生点：原来 -94（整张卡在战场外），玩家看不见的那 94px 等于白扔了。
     抬到 -48：卡片顶边刚露出战场，滑入感还在，可见下落行程明显变长。 */
  var SPAWN_Y = -48;
  var SEED = 20261110;
  var WORDS_PER_ROOM = 4;

  /* 开发开关（不碰规则）：
     ?seed=123   固定地图生成用的随机源，同一张图可以反复对照；
     ?terrain=0  关掉新地形层与「现在/下一站」标记，回到上一版外观，用来做同种子 A/B。 */
  var MAP_SEED = (function () {
    var m = /[?&]seed=(\d+)/.exec(location.search);
    return m ? parseInt(m[1], 10) : 0;
  })();
  var TERRAIN_ON = !/[?&]terrain=0(?:&|$)/.test(location.search);
  /* ?zone=lava 只换地图美术，不动节点/连线/规则，用同一种子做地貌样板对照 */
  var FORCE_ZONE = (function () {
    var m = /[?&]zone=(moss|lava|fog|void)(?:&|$)/.exec(location.search);
    return m ? m[1] : "";
  })();

  var $ = function (id) { return document.getElementById(id); };

  /* 往 innerHTML 里塞词句（例句里有引号、破折号）时先转义，别让内容当标签跑 */
  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* ---------------- 存档 ---------------- */

  function blank() {
    return {
      v: STORE_VER,
      cards: {},
      levels: {},
      progress: { round: 1, unlocked: 1, gold: 0 },
      stats: { kills: 0, leaked: 0, rounds: 0, best: 0 },
      endless: null,
      daily: null,
      /* 结算时挑好、等着带进下一关的那一件遗物（用掉就清）
         —— 存在存档里，所以中途回首页、关掉页面再回来也不会白拿 */
      carry: null,
      ach: {},
      title: "",
      titleSet: 0,
      tut: 0,
      /* 0 = 静音（音效和发音都停），1 = 有声 */
      sound: 1,
      /* 画风：neon 霓虹地牢（默认）/ pixel 像素地牢 */
      skin: "neon",
      /* 记忆点：复习认对攒下来，每词每天封顶，只换图鉴装饰，不进战力 */
      mem: { n: 0, day: "", today: 0 },
      /* 错词本整批复完攒下的护盾，下一场开场消耗 1 枚 */
      reviewBuff: 0,
      /* 日结：今天的战绩，跨天自动清零。
         wrong = 今天答错的次数；bkRev/bkWrong = 只算从错词本里练的；
         loop = 循环拼写打了多少轮。 */
      today: { day: "", kills: 0, reviewed: 0, right: 0, wrong: 0, bkRev: 0, bkWrong: 0, loop: 0, buffN: 0 },
      /* 复习日志：按天存档（最近 30 天），错词本里画成一条条横条 */
      revLog: {},
      /* 语境房的出题顺序：先把 26 套轮一遍，不靠随机重复同一篇 */
      ctxQueue: [],
      ctxLast: "",
      /* 自定义词单：只存 [词, 词性, 释义, 音标] 四元组，不打散 */
      custom: [],
      /* 上次按什么关数切的关卡：关数变了就把关卡星级清掉（词已经不是那批） */
      lvCount: 0,
      /* 触摸退格按钮：默认关，手机上没有物理退格键时由玩家自己打开 */
      touchBack: 0,
      /* 关卡中途存档：站在地图上的那一刻，进度/金币/遗物/技能全记下来 */
      levelRun: null,
      /* 战斗中记进错词本的词：先攒着，回地图/首页再提 */
      bkPending: null
    };
  }

  var store = (function () {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return blank();
      var d = JSON.parse(raw);
      var b = blank();
      var out = {
        v: STORE_VER,
        cards: d.cards || b.cards,
        levels: d.levels || b.levels,
        progress: Object.assign(b.progress, d.progress || {}),
        stats: Object.assign(b.stats, d.stats || {}),
        endless: d.endless || null,
        daily: d.daily || null,
        carry: d.carry || null,
        ach: d.ach || {},
        title: d.title || "",
        titleSet: d.titleSet ? 1 : 0,
        tut: d.tut ? 1 : 0,
        /* 老存档没有这个字段：默认 1（有声），别让升级把人静音了 */
        sound: d.sound === 0 ? 0 : 1,
        /* 老存档没有画风字段：默认霓虹，升级不换皮 */
        skin: d.skin === "pixel" ? "pixel" : "neon",
        mem: (function () {
          var m = d.mem || {};
          return { n: Math.max(0, m.n | 0), day: m.day || "", today: Math.max(0, m.today | 0) };
        })(),
        today: (function () {
          var t = d.today || {};
          return {
            day: t.day || "", kills: Math.max(0, t.kills | 0),
            reviewed: Math.max(0, t.reviewed | 0), right: Math.max(0, t.right | 0),
            wrong: Math.max(0, t.wrong | 0), bkRev: Math.max(0, t.bkRev | 0),
            bkWrong: Math.max(0, t.bkWrong | 0), loop: Math.max(0, t.loop | 0),
            buffN: Math.min(2, Math.max(0, t.buffN | 0))
          };
        })(),
        /* 复习日志：老存档没有就是空的；只认 YYYY-MM-DD 的键，最多留 30 天 */
        revLog: (function () {
          var src = d.revLog && typeof d.revLog === "object" ? d.revLog : {};
          var out = {}, keys = Object.keys(src).filter(function (k) { return /^\d{4}-\d{2}-\d{2}$/.test(k); }).sort().slice(-30);
          keys.forEach(function (k) {
            var e = src[k] || {};
            out[k] = { r: Math.max(0, e.r | 0), w: Math.max(0, e.w | 0), b: Math.max(0, e.b | 0), bw: Math.max(0, e.bw | 0) };
          });
          return out;
        })(),
        reviewBuff: Math.max(0, d.reviewBuff | 0),
        ctxQueue: Array.isArray(d.ctxQueue) ? d.ctxQueue.filter(function (x) { return typeof x === "string"; }).slice(0, 200) : [],
        ctxLast: typeof d.ctxLast === "string" ? d.ctxLast : "",
        custom: Array.isArray(d.custom) ? d.custom.filter(function (r) {
          return r && typeof r[0] === "string" && r[0];
        }).slice(0, 500).map(function (r) {
          return [String(r[0]), String(r[1] || ""), String(r[2] || ""), String(r[3] || "")];
        }) : [],
        lvCount: Math.max(0, d.lvCount | 0),
        /* 老存档没有这个字段：默认 0（触摸退格关着），保持原有手感 */
        touchBack: d.touchBack ? 1 : 0,
        /* 关卡中途存档：没有就不显示「继续」入口；结构不全的脏数据直接丢掉 */
        levelRun: (d.levelRun && d.levelRun.dg && d.levelRun.dg.map &&
          d.levelRun.dg.map.floors && d.levelRun.dg.map.floors.length &&
          (d.levelRun.level | 0) >= 1) ? d.levelRun : null,
        /* 战斗中攒下、还没来得及在地图/首页提一句的错词 */
        bkPending: (d.bkPending && d.bkPending.words instanceof Array)
          ? { words: d.bkPending.words.slice(0, 20).map(String) } : null
      };
      /* 关卡分组变了：每关的星级/分数对应的是旧分组，只能清掉；
         但词库掌握度、统计、金币和已解锁进度都保留 */
      if (d.v !== STORE_VER) {
        out.levels = {};
      }
      return out;
    } catch (e) { return blank(); }
  })();

  var saveTimer = null;
  function save() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (e) {}
      if (window.WordTideCloud) window.WordTideCloud.pushSoon(store);
    }, 300);
  }
  window.addEventListener("pagehide", function () {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (e) {}
  });

  /* ---------------- 词库与分组 ---------------- */

  var BASE_WORDS = window.DECKS.cet6.words.map(function (r) {
    return { w: r[0], p: r[1], m: r[2], ipa: r[3] || "" };
  });
  /* 自建词单直接拼在词库后面：战斗、复习、图鉴、统计都走同一份 WORDS */
  function customToWord(r) {
    return { w: r[0], p: r[1] || "", m: r[2] || "", ipa: r[3] || "", custom: true };
  }
  var WORDS = BASE_WORDS.concat((store.custom || []).map(customToWord));

  /* 这个词现在还在不在词库里。
     词库换过几版、自建词单也删得掉，但 store.cards 里的记忆记录不会跟着消失：
     于是会留下「有卡、没词」的孤儿词（没有词性、没有释义）。
     它们进复习就会出一张空白选项卡、状态行也念不出释义，
     复习取词时统一用这一条挡掉，记录本身不删（错词本照旧留着）。 */
  function deckHas(w) {
    for (var i = 0; i < WORDS.length; i++) if (WORDS[i].w === w) return true;
    return false;
  }

  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function shuffle(arr, rng) {
    var r = rng || Math.random;
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(r() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  /* 只在 buildMap 期间把 Math.random 换成固定种子，
     生成完立刻还原——词序、掉落、动画都不受影响。 */
  function withMapSeed(fn) {
    if (!MAP_SEED) return fn();
    var old = Math.random;
    Math.random = mulberry32(MAP_SEED);
    try { return fn(); }
    finally { Math.random = old; }
  }

  /* 关卡阶梯：固定 30 词一关（1037 词约 35 关）。
     不再按考试日期/剩余天数重排——那种排法每天都会变，一变就把关卡星级清空。 */
  var LV_DEFAULT_WORDS = 30;
  var START_GOLD = 12;
  function levelWordTarget() { return LV_DEFAULT_WORDS; }
  /* 把打散后的词表按关数均分，尾巴摊到前面几关 */
  function splitDeck(list, n) {
    n = Math.max(1, n);
    var baseSize = Math.floor(list.length / n), extra = list.length % n;
    var out = [], k = 0;
    for (var i = 0; i < n; i++) {
      var s = baseSize + (i < extra ? 1 : 0);
      out.push(list.slice(k, k + s));
      k += s;
    }
    return out;
  }
  function buildLevels() {
    var rng = mulberry32(SEED);
    var list = shuffle(WORDS.slice(), rng);
    var n = Math.max(1, Math.ceil(list.length / LV_DEFAULT_WORDS));
    return splitDeck(list, n);
  }
  var LEVELS = buildLevels();

  /* 关数变了（切回固定排法、导词）→ 旧星级按「词重叠最多」搬到新关卡，星级/分数取高者。
     关卡重排不等于进度清零：玩家打过的关，词只要还在这关里占多数，星就跟着走。 */
  function remapStars(oldCount) {
    var old = store.levels || {};
    var keys = Object.keys(old);
    if (!keys.length || oldCount < 1) return {};
    var rng = mulberry32(SEED);
    var oldGroups = splitDeck(shuffle(WORDS.slice(), rng), oldCount);
    var out = {};
    keys.forEach(function (k) {
      var rec = old[k];
      if (!rec || !(rec.stars > 0)) return;
      var g = oldGroups[(parseInt(k, 10) | 0) - 1];
      if (!g || !g.length) return;
      var best = -1, bestHit = 0;
      for (var i = 0; i < LEVELS.length; i++) {
        var set = {};
        LEVELS[i].forEach(function (w) { set[w.w] = 1; });
        var hit = 0;
        g.forEach(function (w) { if (set[w.w]) hit++; });
        if (hit > bestHit) { bestHit = hit; best = i; }
      }
      if (best < 0 || !bestHit) return;
      var nk = best + 1, cur = out[nk] || { score: 0, stars: 0 };
      out[nk] = { score: Math.max(cur.score, rec.score || 0), stars: Math.max(cur.stars, rec.stars || 0) };
    });
    return out;
  }
  function syncLevelShape() {
    if (store.lvCount !== LEVELS.length) {
      store.levels = remapStars(store.lvCount);
      store.lvCount = LEVELS.length;
    }
    if (store.progress.unlocked > LEVELS.length) store.progress.unlocked = LEVELS.length;
    if (store.progress.unlocked < 1) store.progress.unlocked = 1;
  }
  syncLevelShape();
  save();

  function card(w) {
    var c = store.cards[w];
    if (!c) c = store.cards[w] = { seen: 0, ok: 0, lapses: 0, master: 0, last: 0, due: 0, miss: 0 };
    return c;
  }

  /* 六档间隔 + 难词罚一档：master 6 从 21 天再走一遍，不再无限拉长 */
  var INTERVALS = [0, 3600e3, 8 * 3600e3, 864e5, 3 * 864e5, 7 * 864e5, 21 * 864e5];
  var MASTER_MAX = 6;
  /* 漏过三次以上的词按低一档排，别按它「拼对过 N 次」的账走 */
  function intervalFor(master, lapses) {
    var m = Math.max(0, Math.min(MASTER_MAX, master | 0));
    if ((lapses | 0) >= 3 && m >= 2) m -= 1;
    return INTERVALS[m];
  }

  /* 发音：以前每次开口前先 cancel()，连打两个词时前一句被打断、后一句
     在 Chrome 里有概率被吞掉，就出现「击毁了却没读」。改成排队播放。

     Chrome 的语音队列还有几处老毛病，这里一起兜住，之前「有时没声音」就是它们：
       · utterance 被垃圾回收 → 声音直接不出（用 liveUtt 保住引用）
       · 播过一阵后引擎静默僵死（paused/speaking 状态错乱）→ 每次开口前 resume()
       · onend 偶发不触发 → 按词长兜底放行（不再固定 2.2 秒）
       · getVoices() 还没加载完时只给 lang，Chrome 会静默丢弃整句
         → 等 voiceschanged 后挑一个英文嗓子固定用 */
  /* 队列元素是 {w, src, pri}。pri 越大越靠后：玩家刚打死的那一个词永远
     排在最前面，技能群杀、溅射补念、漏词正确答案依次往后。
     以前队列里只有单词字符串、谁先入队谁先读，连打三个词时「普通击杀」
     会被技能的一串词堵在后面，听起来就是「我打死的那个没读」。 */
  var SPEAK_PRI = { replay: 0, kill: 1, leak: 2, room: 2, aoe: 3, indirect: 3 };
  var speakQ = [];
  var speakBusy = false;
  var speakNow = "";           /* 正在读的那个词，用来去重 */
  var speakNowSrc = "";
  var speakNowAt = 0;
  var liveUtt = [];            /* 保住 utterance 引用，防 GC */
  var lastSpeakAt = 0;
  var SPEAK_QMAX = 4;
  /* 开口等待：冷引擎实测 300ms~4.4s 都可能，1.4 秒就判死会把好嗓子拉黑，
     然后一句都出不来。热机 2.4 秒，冷启动（刚开声/刚切回来）给到 4.6 秒。 */
  var SPEAK_START_WAIT = 2400;
  var SPEAK_START_COLD = 4600;
  var SPEAK_RETRY_MAX = 2;     /* 同一个词最多换几次嗓子 */
  var SPEAK_MERGE_MS = 280;    /* 群杀 / 溅射的合并窗口：这段时间内的一串词只读第一个 */
  var SPEAK_STUCK_MS = 7000;   /* 引擎停摆判定：开口后 7 秒既没结束也没报错 */
  var SPEAK_VOICE_WAIT = 1300; /* 嗓子表还没加载出来时先等一会儿再开口 */

  var voicePick = null;        /* 已经确认能出声的嗓子，之后一直用它 */
  /* h 版：把「本机只有中文音色、拿它读英文」这件事做成可见的本地降级，
     而不是悄悄换成网络嗓（网络嗓首句能慢到 10 秒、离线还不响）。 */
  var speakVoiceName = "";
  var speakDegraded = false;
  var speakHinted = false;
  var voiceBad = {};           /* 试过、不出声的嗓子，别再挑 */
  var voiceMiss = {};          /* 同一嗓子连续没开口的次数：一次可能只是引擎慢 */
  var speakWarm = false;         /* 引擎还没成功开口过：按冷启动给更长等待 */
  var speakToken = 0;          /* 每次开口一个令牌，作废过期的回调 */
  var speakRetry = 0;
  var speechDead = false;      /* 连默认嗓子都叫不醒，就别每句话再等 1.4 秒 */
  var speechDeadCount = 0;
  var voiceSeen = false;       /* 嗓子表到底加载出来过没有 */
  var voiceWaitUntil = 0;      /* 还没加载出来时，最多等到这个时刻就开始硬念 */
  var burstBuf = [];
  var burstTimer = 0;

  /* ---------------- 发音事件日志 ----------------
     用户要的是「可验证的反馈」：一次朗读必须能分成
        request 请求了 → start 真的开口 → end 正常读完
                              ↘ error 失败（含没开口、引擎停摆）
        skip 被跳过（静音 / 重复 / 没接口）· merged 被合并进另一句
     四段分开记，定时器和队列才有意义。日志只存内存，面板和自动化脚本都读它。 */
  var speakLog = [];
  var SPEAK_LOG_MAX = 500;
  var speakTally = { request: 0, start: 0, end: 0, error: 0, skip: 0, merged: 0, dropped: 0, retry: 0, reset: 0 };
  var speakSeq = 0;

  function speakNote(word, phase, extra) {
    var rec = {
      i: ++speakSeq,
      t: Math.round(performance.now()),
      phase: phase,
      w: word || "",
      src: "",
      why: ""
    };
    if (extra) for (var k in extra) if (extra.hasOwnProperty(k) && extra[k] != null) rec[k] = extra[k];
    if (speakTally[phase] != null && phase !== "reset") speakTally[phase]++;
    if (phase === "reset") speakTally.reset++;
    speakLog.push(rec);
    if (speakLog.length > SPEAK_LOG_MAX) speakLog.shift();
    return rec;
  }

  function speakReport() {
    return {
      tally: JSON.parse(JSON.stringify(speakTally)),
      busy: speakBusy,
      now: speakNow,
      queue: speakQ.map(function (x) { return x.w + ":" + x.src; }),
      dead: speechDead,
      voice: voicePick ? voicePick.name : "",
      voiceName: speakVoiceName,
      degraded: speakDegraded,   /* true = 本机没有英文嗓，用中文音色读英文（离线可用） */
      voices: (window.speechSynthesis && window.speechSynthesis.getVoices && window.speechSynthesis.getVoices().length) || 0,
      voiceSeen: voiceSeen,
      sound: store.sound !== 0,
      log: speakLog.slice()
    };
  }
  window.__wtSpeak = {
    report: speakReport,
    log: speakLog,
    tally: speakTally,
    clear: function () { speakLog.length = 0; for (var k in speakTally) speakTally[k] = 0; speakSeq = 0; },
    replay: function (w) { speak(w, "replay"); }
  };

  /* ---------------- 战斗区重听 ----------------
     刚打过的词在战场底下留一条，点一下重念。群杀 / 连打里被合并掉的
     那些词也在这里补回来 —— 这是「合并处理」不丢信息的另一半。 */
  var RECENT_MAX = 4;

  function noteRecent(w) {
    if (!w) return;
    if (!G.recent) G.recent = [];
    G.recent = G.recent.filter(function (x) { return x !== w; });
    G.recent.push(w);
    if (G.recent.length > RECENT_MAX) G.recent.shift();
    paintReplay();
  }

  function paintReplay() {
    var bar = $("replayBar");
    if (!bar) return;
    var list = (G.recent || []).slice().reverse();
    if (!list.length) {
      bar.hidden = true;
      bar.innerHTML = "";
      return;
    }
    bar.hidden = false;
    bar.innerHTML = "";
    var lab = document.createElement("span");
    lab.className = "replay-label";
    lab.textContent = "重听";
    bar.appendChild(lab);
    list.forEach(function (w) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "replay-chip";
      b.textContent = w;
      b.title = "点一下重听 " + w;
      b.addEventListener("click", function () { speak(w, "replay"); });
      bar.appendChild(b);
    });
  }

  /* 嗓子排队：本地英文 → 网络英文 → 本地中文 → 其他本地。
     为什么这么排：Windows 上的 Chrome 常常只有「Google US English」这一个
     英文嗓子，而它是**网络音源**（localService=false）。拿不到 Google 的
     接口时它不报错、也不出声，整句就那么卡在队列里 —— 这正是之前「一句
     都听不见」的原因。本地中文嗓子（微软 Huihui 等）念英文带口音，但至少
     是真能出声的兜底。 */
  function voicePlan() {
    var SS = window.speechSynthesis;
    var vs = (SS && SS.getVoices && SS.getVoices()) || [];
    var localEn = [], netEn = [], localZh = [], localOther = [];
    for (var i = 0; i < vs.length; i++) {
      var v = vs[i];
      if (!v || voiceBad[v.name]) continue;
      var l = String(v.lang || "").toLowerCase().replace("_", "-");
      var en = l.indexOf("en") === 0;
      if (en && v.localService) localEn.push(v);
      else if (en) netEn.push(v);
      else if (v.localService && l.indexOf("zh") === 0) localZh.push(v);
      else if (v.localService) localOther.push(v);
    }
    /* 实测（本机 Chrome）：网络嗓子 Google US English 第一次开口根本不出声，
       要 cancel 之后重开才响；本地微软嗓（中文嗓念英文）310ms 就开口。
       所以顺序改成 本地英文 → 本地其他 → 网络英文：先求「一定有声」，
       本地没有英文嗓时宁可用中文嗓念英文（带口音但立刻响、离线也响）。
       网络英文只当最后兜底。 */
    return localEn.concat(localZh, localOther, netEn);
  }

  if (window.speechSynthesis) {
    try { window.speechSynthesis.getVoices(); } catch (e) {}   /* 踢一脚让它开始加载 */
    /* 音色加载慢：Chrome 首屏 getVoices() 常常是空数组，等一秒才有。
       记录下来，开口前先等它一下；真等不到（无网络音源的环境）再退回只给 lang。 */
    var onVoices = function () {
      var vs = [];
      try { vs = window.speechSynthesis.getVoices() || []; } catch (e) {}
      if (vs.length) {
        voiceSeen = true;
        voiceWaitUntil = 0;
      }
    };
    if (window.speechSynthesis.addEventListener) {
      window.speechSynthesis.addEventListener("voiceschanged", onVoices);
    } else {
      window.speechSynthesis.onvoiceschanged = onVoices;
    }
    setTimeout(onVoices, 60);
    setTimeout(onVoices, 400);
    if (!voiceSeen) voiceWaitUntil = performance.now() + SPEAK_VOICE_WAIT;
    speakWarm = false;      /* 首屏引擎一定是冷的：第一次开口按 4.6 秒等 */
    /* 叫醒引擎：不少机器上「本次页面第一次开口」要等好几秒才真出声，
       先 0 音量念一声把音频链路通开，之后打词就是几百毫秒的事。 */
    setTimeout(warmEngine, 900);
  }

  function warmEngine() {
    var SS = window.speechSynthesis;
    if (!SS || !window.SpeechSynthesisUtterance || store.sound === 0) return;
    var plan = voicePlan();
    var v = plan[0];
    if (!v) return;                    /* 连嗓子都没有就别折腾 */
    try {
      var u = new window.SpeechSynthesisUtterance("a");
      u.volume = 0;
      u.rate = 1.2;
      u.voice = v;
      u.lang = v.lang || "en-US";
      liveUtt.push(u);
      if (liveUtt.length > 6) liveUtt.splice(0, liveUtt.length - 6);
      SS.speak(u);
      speakNote("", "warm", { voice: v.name });
    } catch (e) {}
  }

  function speak(word, src, force) {
    src = src || "kill";
    var w = String(word == null ? "" : word);
    speakNote(w, "request", { src: src, pri: SPEAK_PRI[src] });
    if (!w) { speakNote(w, "skip", { src: src, why: "empty" }); return; }
    /* 静音是真静音：连发音队列都不进，省得回来开声时一堆积压的词排队念 */
    if (store.sound === 0) { speakNote(w, "skip", { src: src, why: "muted" }); return; }
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
      if (netTTSAvailable()) { enqueueSpeak(w, src); return; }
      speakNote(w, "skip", { src: src, why: "no-api" });
      return;
    }
    /* 群杀和溅射不进主队列：先进合并窗口，一串词只念一句 */
    if (src === "aoe" || src === "indirect") { speakBurst(w, src); return; }
    if (!force && w === speakNow) { speakNote(w, "skip", { src: src, why: "already-speaking" }); return; }
    if (!force) {
      for (var i = 0; i < speakQ.length; i++) {
        if (speakQ[i].w === w) { speakNote(w, "skip", { src: src, why: "queued" }); return; }
      }
    }
    enqueueSpeak(w, src);
  }

  function enqueueSpeak(w, src) {
    var pri = SPEAK_PRI[src] != null ? SPEAK_PRI[src] : 9;
    var item = { w: w, src: src, pri: pri, at: performance.now() };
    /* 插队：找到第一个比自己优先级低的，插在它前面；同级保持先来先念 */
    var at = speakQ.length;
    for (var i = 0; i < speakQ.length; i++) {
      if (speakQ[i].pri > pri) { at = i; break; }
    }
    speakQ.splice(at, 0, item);
    while (speakQ.length > SPEAK_QMAX) {
      var d = speakQ.pop();
      speakNote(d.w, "dropped", { src: d.src, why: "overflow" });
    }
    pumpSpeak();
  }

  /* 群杀 / 溅射的合并窗口：0.28 秒内的一串词算「一次技能打出来的一堆」，
     只念一句。优先念玩家当前锁定的那个（他眼睛正盯着它），没锁定就念
     最先死的那一个；其余记 merged，写清被谁代表了，队列里不积压。 */
  function speakBurst(w, src) {
    burstBuf.push({ w: w, src: src });
    if (!burstTimer) burstTimer = setTimeout(flushBurst, SPEAK_MERGE_MS);
  }

  function flushBurst() {
    burstTimer = 0;
    var list = burstBuf;
    burstBuf = [];
    if (!list.length) return;
    var lead = list[0].w, leadSrc = list[0].src;
    var lk = G.locked && !G.locked.dead ? G.locked.word : "";
    if (lk) {
      for (var i = 0; i < list.length; i++) {
        if (list[i].w === lk) { lead = lk; leadSrc = list[i].src; break; }
      }
    }
    for (var j = 0; j < list.length; j++) {
      if (list[j].w === lead) continue;
      speakNote(list[j].w, "merged", { src: list[j].src, into: lead });
    }
    speakNote(lead, "merge-lead", { src: leadSrc, n: list.length });
    enqueueSpeak(lead, leadSrc);
  }

  function pumpSpeak() {
    if (store.sound === 0) {
      while (speakQ.length) {
        var q = speakQ.shift();
        speakNote(q.w, "skip", { src: q.src, why: "muted-flush" });
      }
      return;
    }
    if (!speakQ.length) return;
    var SS = window.speechSynthesis;
    if (!SS) {
      if (netTTSAvailable()) {
        var only = speakQ.shift();
        while (speakQ.length) { var dq = speakQ.shift(); speakNote(dq.w, "dropped", { src: dq.src, why: "overflow" }); }
        speakBusy = true; speakNow = only.w; speakNowSrc = only.src; lastSpeakAt = performance.now();
        fireNetSpeak(only.w, only.src);
        return;
      }
      speakQ.length = 0; return;
    }
    if (speechDead) {
      while (speakQ.length) {
        var dd = speakQ.shift();
        speakNote(dd.w, "skip", { src: dd.src, why: "engine-dead" });
      }
      return;
    }

    if (speakBusy) {
      /* 自愈：标记说还在读，但引擎其实已经空闲（onend 丢了）→ 立刻放行。
         刚开口 400ms 内不判，免得 speak() 还没来得及把 speaking 置 true。 */
      if (!SS.speaking && !SS.pending && performance.now() - lastSpeakAt > 400) {
        speakNote(speakNow, "end", {
          src: speakNowSrc, why: "engine-idle", assumed: true,
          dur: Math.round(performance.now() - speakNowAt)
        });
        speakBusy = false;
        speakNow = "";
      } else {
        return;
      }
    }

    var item = speakQ.shift();
    speakBusy = true;
    speakNow = item.w;
    speakNowSrc = item.src;
    lastSpeakAt = performance.now();
    speakRetry = 0;
    fireSpeak(item.w, item.src);
  }

  /* 念一个词，两层定时：
     · 1.4 秒还没开口（onstart 不来）→ 这句其实没念。把这个嗓子拉黑、
       cancel 掉、词塞回队头换个嗓子重来。这是「全哑」的解药：以前只靠
       总兜底，一句卡死之后新词全排在一具尸体后面，于是整局都没声。
     · 总兜底 = 2.6 秒 + 词长×120ms，纯防 onend 丢失，保证队列往前走。 */
  function fireSpeak(w, src) {
    var SS = window.speechSynthesis;
    if (!SS) {
      if (netTTSAvailable()) { fireNetSpeak(w, src); return; }
      speakBusy = false;
      speakNote(w, "skip", { src: src, why: "no-api" });
      return;
    }

    /* 音色加载慢：嗓子表还没出来时先别急着念。Chrome 在 voices 为空时
       只给 lang，句子会被静默丢掉（既不 onstart 也不 onerror）。
       这里最多等到 voiceWaitUntil；等不到就按 lang 硬念 —— 失败也会记一条
       error，不会像以前那样「什么都没发生」。 */
    var plan0 = voicePlan();
    if (!plan0.length && !voiceSeen && performance.now() < voiceWaitUntil) {
      speakQ.unshift({
        w: w, src: src,
        pri: SPEAK_PRI[src] != null ? SPEAK_PRI[src] : 9,
        at: performance.now()
      });
      speakBusy = false;
      speakNow = "";
      speakNote(w, "wait", { src: src, why: "voices-loading" });
      setTimeout(pumpSpeak, 220);
      return;
    }

    var plan = voicePlan();
    /* 一个嗓子都没有：小红书 / 微信这类内嵌 WebView 很常见。
       本地朗读必定哑，改走网络 mp3 —— 词至少能念出来。 */
    if (!plan.length && netTTSAvailable()) { fireNetSpeak(w, src); return; }
    var v = (voicePick && plan.indexOf(voicePick) >= 0) ? voicePick : (plan[0] || null);
    var token = ++speakToken;
    var started = false;
    var firedAt = performance.now();
    speakNowAt = firedAt;

    /* 兜底：冷启动开口本来就要几秒，兜底也要跟着放宽，否则会先被记成「超时结束」 */
    var guard = setTimeout(function () {
      if (token !== speakToken) return;
      speakNote(w, "end", {
        src: src, why: "guard-timeout", assumed: true,
        dur: Math.round(performance.now() - firedAt)
      });
      dropSpeak(w);
    }, (speakWarm ? 2600 : 6000) + String(w).length * 120);

    var startWatch = setTimeout(function () {
      if (token !== speakToken || started) return;
      speakToken++;                             /* 作废这一枪的所有回调 */
      speakNote(w, "error", {
        src: src, why: "no-start",
        voice: v ? v.name : "(lang only)",
        wait: Math.round(performance.now() - firedAt)
      });
      if (v) {
        /* 一次没开口多半是引擎慢（冷启动实测能拖到 4 秒多），
           同一嗓子连续两次才算真的不响，免得把唯一的好嗓子拉黑。 */
        voiceMiss[v.name] = (voiceMiss[v.name] || 0) + 1;
        if (voiceMiss[v.name] >= 2) voiceBad[v.name] = 1;
        if (voicePick === v) voicePick = null;
      } else {
        speechDeadCount++;
        if (speechDeadCount >= 2) speechDead = true;   /* 连默认嗓子都不响，闭嘴算了 */
      }
      try { SS.pause(); } catch (e1) {}
      try { SS.cancel(); } catch (e2) {}
      clearTimeout(guard);
      if (speakRetry < SPEAK_RETRY_MAX && !speechDead) {
        speakRetry++;
        speakNote(w, "retry", { src: src, n: speakRetry, voice: v ? v.name : "(lang only)" });
        speakQ.unshift({                      /* 这句还得读，塞回队头换嗓子 */
          w: w, src: src,
          pri: SPEAK_PRI[src] != null ? SPEAK_PRI[src] : 9,
          at: performance.now()
        });
      }
      dropSpeak(w);
    }, speakWarm ? SPEAK_START_WAIT : SPEAK_START_COLD);

    try {
      try { if (SS.paused) SS.resume(); } catch (e0) {}   /* 僵死自愈 */
      var u = new window.SpeechSynthesisUtterance(String(w));
      /* 语言跟着嗓子走：只装了中文嗓子的 Windows（SAPI 只有 Huihui 这类）上，
         voice=中文嗓 + lang=en-US 会让 Chrome 直接丢掉整句。宁可带口音也要出声。 */
      u.lang = (v && v.lang) ? v.lang : "en-US";
      u.rate = 0.9;
      u.volume = 1;
      if (v) u.voice = v;

      var settle = function (phase, info) {
        clearTimeout(startWatch);
        clearTimeout(guard);
        var at = liveUtt.indexOf(u);
        if (at >= 0) liveUtt.splice(at, 1);
        if (token !== speakToken) return;     /* 已被重试接管，别二次改状态 */
        speakNote(w, phase, info);
        dropSpeak(w);
      };

      u.onstart = function () {
        if (token !== speakToken) return;
        started = true;
        speechDeadCount = 0;
        clearTimeout(startWatch);
        speakWarm = true;                             /* 引擎醒了一次，后面按热机等待 */
        if (v) { voicePick = v; voiceMiss[v.name] = 0; }   /* 这个嗓子能出声，记住它 */
        if (v) {
          speakVoiceName = v.name;
          speakDegraded = !/^en/i.test(v.lang || "");
          /* 第一次真的出声时说明一次：本机没有英文嗓，用中文音色读英文，离线可用 */
          if (speakDegraded && !speakHinted) {
            speakHinted = true;
            if (typeof skillFlash === "function") skillFlash("语音：本机中文音色读英文 · 离线可用");
            /* 音色名和降级状态是开口之后才知道的，这里补一次画，别让 title 停在「本机音色」 */
            if (typeof paintSound === "function") paintSound();
          }
        }
        lastSpeakAt = performance.now();
        speakNote(w, "start", {
          src: src, voice: v ? v.name : "(lang only)",
          wait: Math.round(lastSpeakAt - firedAt)
        });
      };
      u.onend = function () {
        settle("end", {
          src: src, voice: v ? v.name : "(lang only)",
          dur: Math.round(performance.now() - firedAt)
        });
      };
      u.onerror = function (ev) {
        var code = (ev && ev.error) || "unknown";
        /* interrupted / canceled 是我们自己 cancel 掉的，不算失败 */
        var benign = code === "interrupted" || code === "canceled" || code === "Canceled";
        if (!benign && v) {
          voiceBad[v.name] = 1;
          if (voicePick === v) voicePick = null;
        }
        settle(benign ? "end" : "error", {
          src: src, why: code, voice: v ? v.name : "(lang only)",
          dur: Math.round(performance.now() - firedAt)
        });
      };
      liveUtt.push(u);
      if (liveUtt.length > 8) liveUtt.shift();
      SS.speak(u);
    } catch (e) {
      clearTimeout(startWatch);
      clearTimeout(guard);
      speakNote(w, "error", { src: src, why: "throw", msg: String(e && e.message || e) });
      dropSpeak(w);
    }
  }

  function dropSpeak(w) {
    speakBusy = false;
    if (speakNow === w) { speakNow = ""; speakNowSrc = ""; }
    pumpSpeak();
  }

  /* ---------------- 网络发音兜底 ----------------
     本机一个语音嗓子都没有时（手机内嵌 WebView 的常态），
     speechSynthesis 会「不报错也不出声」。这里用词典的 mp3 顶上：
     体积 10KB 上下，只在没有嗓子时启用；断网或取不到就照旧记 error，
     听音房还有「跳过」兜底，不会把人卡死。 */
  var NET_TTS = "https://dict.youdao.com/dictvoice?type=2&audio=";
  var netAudioEl = null, netTTSDead = false, netUnlocked = false;

  function netTTSAvailable() {
    if (netTTSDead) return false;
    if (!window.Audio) return false;
    if (navigator.onLine === false) return false;
    return true;
  }

  function fireNetSpeak(w, src) {
    if (store.sound === 0) {
      speakBusy = false;
      speakNote(w, "skip", { src: src, why: "muted" });
      return;
    }
    /* 上一句还在念就停掉：连点「再听一遍」不该两个词叠在一起 */
    if (netAudioEl) {
      try { netAudioEl.pause(); netAudioEl.currentTime = 0; } catch (e) {}
    }
    var token = ++speakToken;
    var firedAt = performance.now();
    var started = false;
    speakNowAt = firedAt;
    var el;
    try { el = new Audio(NET_TTS + encodeURIComponent(String(w))); } catch (e) {
      speakNote(w, "error", { src: src, why: "net-create" });
      dropSpeak(w);
      return;
    }
    netAudioEl = el;
    var guard = setTimeout(function () {
      if (token !== speakToken) return;
      speakNote(w, "end", { src: src, why: "net-guard", assumed: true, dur: Math.round(performance.now() - firedAt) });
      dropSpeak(w);
    }, 6000);
    var startWatch = setTimeout(function () {
      if (token !== speakToken || started) return;
      speakNote(w, "error", { src: src, why: "net-no-start" });
      clearTimeout(guard);
      dropSpeak(w);
    }, 3200);
    el.addEventListener("playing", function () {
      if (token !== speakToken) return;
      started = true;
      clearTimeout(startWatch);
      speakWarm = true;
      speakNote(w, "start", { src: src, voice: "net" });
    });
    el.addEventListener("ended", function () {
      if (token !== speakToken) return;
      clearTimeout(startWatch); clearTimeout(guard);
      speakNote(w, "end", { src: src, voice: "net", dur: Math.round(performance.now() - firedAt) });
      dropSpeak(w);
    });
    el.addEventListener("error", function () {
      if (token !== speakToken) return;
      clearTimeout(startWatch); clearTimeout(guard);
      speakNote(w, "error", { src: src, why: "net-error" });
      dropSpeak(w);
    });
    var p = el.play();
    if (p && p.catch) p.catch(function (e) {
      if (token !== speakToken) return;
      /* 还没被手势解锁：记一条，等玩家下一次点按会自然重试 */
      speakNote(w, "error", { src: src, why: "net-blocked", msg: String(e && e.name || e) });
      clearTimeout(startWatch); clearTimeout(guard);
      dropSpeak(w);
    });
  }

  /* 首次点按：把 AudioContext 和 <audio> 一起解锁（iOS / 内嵌 WebView 都要求手势） */
  function unlockMedia() {
    /* 静音状态下什么都不建：AudioContext 和探测音频都省掉 */
    if (store.sound === 0) return;
    audio();
    try { if (window.speechSynthesis && !voiceSeen) warmEngine(); } catch (e) {}
    if (netUnlocked) return;
    netUnlocked = true;
    try {
      var a = new Audio(NET_TTS + "a");
      a.volume = 0;
      var pp = a.play();
      if (pp && pp.then) pp.then(function () { try { a.pause(); } catch (e) {} }).catch(function () {});
    } catch (e) {}
  }
  document.addEventListener("pointerdown", unlockMedia, { passive: true });
  document.addEventListener("touchstart", unlockMedia, { passive: true });

  /* 离开战斗 / 切屏时清空待读队列，回来别再念旧词。
     grace > 0 时先不 cancel：刚打死（或刚漏掉）这一关最后一个词的那一刻，
     结算流程会立刻调这里，直接 cancel 会把刚开口的那一句活活掐掉，
     玩家听起来就是「单词没了、但没读」。 */
  var hushTimer = 0;
  function hushSpeak(grace) {
    speakQ.length = 0;
    burstBuf.length = 0;
    if (burstTimer) { clearTimeout(burstTimer); burstTimer = 0; }
    clearTimeout(hushTimer);
    if (netAudioEl) { try { netAudioEl.pause(); netAudioEl.currentTime = 0; } catch (e) {} }
    var SS = window.speechSynthesis;
    if (!SS) return;
    var shut = function () {
      speakToken++;               /* 在途的那一枪作废，别把队列又拉起来 */
      speakBusy = false;
      speakNow = "";
      speakNowSrc = "";
      liveUtt.length = 0;
      if (speechDead) return;
      try { SS.cancel(); } catch (e) {}
    };
    if (grace > 0) hushTimer = setTimeout(shut, grace);
    else shut();
  }

  /* 恢复发音：静音后再开声、切后台回来、音色换了、引擎停摆，全走这一条。
     把「以为坏了」的状态全部清掉（拉黑名单、一次性令牌、卡住的 busy），
     再重新开闸。队列里的词不动 —— 那正是玩家等着听的。 */
  function resetSpeech(reason) {
    speakToken++;
    speakBusy = false;
    speakNow = "";
    speakNowSrc = "";
    if (burstTimer) { clearTimeout(burstTimer); burstTimer = 0; }
    for (var i = 0; i < burstBuf.length; i++) {
      speakNote(burstBuf[i].w, "dropped", { src: burstBuf[i].src, why: "reset:" + reason });
    }
    burstBuf.length = 0;
    liveUtt.length = 0;
    speechDead = false;
    speechDeadCount = 0;
    voiceBad = {};
    voiceMiss = {};
    voicePick = null;
    speakWarm = false;
    var SS = window.speechSynthesis;
    try {
      if (SS) {
        SS.cancel();
        if (SS.paused) SS.resume();
      }
    } catch (e) {}
    speakNote("", "reset", { why: reason });
    pumpSpeak();
  }
  window.__wtSpeak.reset = resetSpeech;

  /* 引擎停摆看门狗：开口后 7 秒既没有 end 也没有 error，说明引擎把自己锁死了。
     这是「整局无声」最典型的形态 —— 队列里第一个词永远显示「在读」，
     后面的全排着不动，玩家怎么打都没声。这里作废当前这句重开一枪，
     最多丢一个词，不会整局哑。 */
  setInterval(function () {
    if (!speakBusy) return;
    if (performance.now() - lastSpeakAt < SPEAK_STUCK_MS) return;
    speakNote(speakNow, "error", {
      src: speakNowSrc, why: "engine-stuck",
      dur: Math.round(performance.now() - lastSpeakAt)
    });
    resetSpeech("engine-stuck");
  }, 1000);

  /* 切后台再回来：Chrome 会把 speechSynthesis 挂起，回来之后 paused 还是 true，
     speak() 照收不出声。visible 时统一重开一枪，保证不会整局无声。 */
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) { speakNote("", "hide", {}); return; }
    if (store.sound === 0) return;
    resetSpeech("visible");
  });
  window.addEventListener("pageshow", function (ev) {
    if (ev && ev.persisted && store.sound !== 0) resetSpeech("pageshow");
  });
  window.addEventListener("focus", function () {
    if (store.sound !== 0 && !speakBusy && speakQ.length) pumpSpeak();
  });

  function review(word, ok) {
    var c = card(word);
    c.seen++;
    c.last = Date.now();
    if (ok) {
      c.ok++;
      /* 学者：一次打对按两次复习算 */
      c.master = Math.min(MASTER_MAX, c.master + (hasRelic("scholar") ? 2 : 1));
      /* 这一次打对了：这一次遭遇里攒的打错数清零，下次遇到从头算 */
      c.missRun = 0;
    }
    else { c.lapses++; c.master = Math.max(0, c.master - 1); }
    c.due = Date.now() + intervalFor(c.master, c.lapses);
    save();
  }

  function pickWord(used) {
    var now = Date.now();
    var best = null, bestKey = Infinity;
    for (var i = 0; i < WORDS.length; i++) {
      var item = WORDS[i];
      if (used[item.w]) continue;
      var c = store.cards[item.w];
      var key;
      if (!c) key = 1e15 + Math.random();
      else if (c.due <= now) key = -1e15 + c.master * 1e9 + c.last;
      else key = c.last + (5 - c.master) * 1e6;
      if (key < bestKey) { bestKey = key; best = item; }
    }
    return best || WORDS[Math.floor(Math.random() * WORDS.length)];
  }

  /* ---------------- 遗物 ---------------- */

  var RELIC_KIND = { dmg: "输出", life: "生存", info: "情报", gold: "资源" };

  var RELICS = [
    /* —— 输出 —— */
    { id: "sharp", name: "锐利", icon: "🗡️", kind: "dmg", desc: "所有词的伤害 +25%" },
    { id: "short", name: "速记", icon: "✍️", kind: "dmg", desc: "6 个字母以内的词，伤害翻倍" },
    { id: "long", name: "长句", icon: "📏", kind: "dmg", desc: "9 个字母以上的词，伤害翻倍" },
    { id: "frenzy", name: "狂怒", icon: "🔥", kind: "dmg", desc: "连击到 8 之后，伤害再 +60%" },
    { id: "last", name: "背水", icon: "🩸", kind: "dmg", rare: true, desc: "血量只剩 2 格以内时，伤害 +80%" },
    { id: "hunter", name: "猎手", icon: "🎯", kind: "dmg", desc: "精英和守关受到的伤害 +60%" },
    { id: "splash", name: "溅射", icon: "💥", kind: "dmg", rare: true, desc: "击毁一个词时，离它最近的敌人也挨一次同样大的伤害" },

    /* —— 生存 —— */
    { id: "iron", name: "铁心", icon: "🧱", kind: "life", desc: "血量上限 +2，并立刻回满" },
    { id: "vamp", name: "汲取", icon: "🧛", kind: "life", desc: "每次击毁回 1 格血" },
    { id: "shield", name: "护盾", icon: "🔰", kind: "life", rare: true, desc: "每 6 连击叠 1 层护盾（最多 3），漏词时替你挡一次" },
    { id: "bomb", name: "爆裂", icon: "💣", kind: "life", rare: true, desc: "漏词时，场上普通词直接炸碎，精英守关掉 20 血" },
    { id: "anchor", name: "铁锚", icon: "⚓", kind: "life", desc: "每次漏词，场上敌人被推回去 140 像素" },

    /* —— 情报 —— */
    { id: "calm", name: "静水", icon: "🌊", kind: "info", desc: "敌人下落速度降低 20%" },
    { id: "omen", name: "预兆", icon: "👁️", kind: "info", desc: "开局就显示首字母（过半场后人人都有）" },
    { id: "hint2", name: "明示", icon: "🔎", kind: "info", rare: true, desc: "开局就显示前两个字母" },
    { id: "lamp", name: "提灯", icon: "🔦", kind: "info", desc: "额外显示单词的最后一个字母" },
    { id: "echo", name: "余韵", icon: "🌀", kind: "info", desc: "打错字母不再清空连击" },

    /* —— 资源与成长 —— */
    { id: "greed", name: "拾荒", icon: "🧺", kind: "gold", desc: "获得的金币 +50%" },
    { id: "rebate", name: "精算", icon: "🧮", kind: "gold", desc: "每击毁一个词，额外 +1 金币" },
    { id: "purse", name: "钱袋", icon: "👛", kind: "gold", desc: "立刻获得 40 金币" },
    { id: "debt", name: "借债", icon: "💳", kind: "gold", rare: true, desc: "立刻拿 80 金币，之后每过一个房间还 6 枚" },
    { id: "friend", name: "熟人", icon: "🤝", kind: "gold", desc: "商人价格 -30%，而且多摆一件货" },
    { id: "chain", name: "连锁", icon: "🔗", kind: "gold", desc: "连击加分翻倍" },
    { id: "scholar", name: "学者", icon: "📚", kind: "gold", rare: true, desc: "打对一个词熟练度 +2，词库涨得更快" }
  ];

  /* ---------------- 主动技能 ----------------
     打字充能：敲对字母 +2，击毁 +12，整词零失误再 +8，满 100 释放。
     词魔在场时所有充能 ×1.6，打掉它召的小怪再 +6。
     每关开局先选一个带进本关，通关不继承（下一关重新选）。 */
  var SKILL_ENERGY = 100;

  /* 每个技能两级：开局三选一给 Lv.1，宝库有机会刷出它的强化版（Lv.2）顶替上去。
     强化版只是同一个技能换个名字、数值更狠，所以 RUN.skill 存 id，等级单独存 RUN.skillLv。 */
  var SKILLS = [
    { id: "freeze",  name: "凝滞", icon: "❄️",
      desc: "时停 3 秒：所有词原地静止，你随便打",
      up: { name: "静界", icon: "🌨️",
        desc: "时停 5 秒，而且时停期间打出的伤害 +60%" } },

    { id: "bolt",    name: "雷殛", icon: "⚡",
      desc: "场上每个词挨 25 点伤害，普通词和精英直接带走",
      up: { name: "雷狱", icon: "🌩️",
        desc: "全场改吃 45 点伤害，词魔也照打；每劈死一个词额外 +6 金" } },

    { id: "insight", name: "顿悟", icon: "💡",
      desc: "把当前锁定的词自动打完；没锁定就先锁最靠下的那个",
      up: { name: "洞见", icon: "🔮",
        desc: "先打完锁定的词，紧接着再白打掉场上最靠下的另一个词" } },

    { id: "aegis",   name: "壁垒", icon: "🛡️",
      desc: "立刻叠 2 层护盾，再回 1 格血",
      up: { name: "城垣", icon: "🏰",
        desc: "护盾直接叠满 3 层、回 2 格血，并且本关剩下的时间伤害 +15%" } },

    { id: "rewind",  name: "回溯", icon: "⏪",
      desc: "救急：把场上所有词推回顶端，重新往下掉一趟，买回几秒",
      up: { name: "逆潮", icon: "🌊",
        desc: "推回顶端 + 每个词当场挨 20 点伤害，落地后还缓 1.6 秒" } },

    { id: "reap",    name: "收割", icon: "☠️",
      desc: "直接抹掉场上血量最少的两张词卡，精英也算",
      up: { name: "处刑", icon: "⚔️",
        desc: "抹掉血量最少的三张，每抹掉一张额外 +6 金" } },

    { id: "slow",    name: "缓流", icon: "⏳",
      desc: "所有词的下压速度减半，持续 8 秒",
      up: { name: "凝时", icon: "🕰️",
        desc: "下压速度只剩四分之一，持续 12 秒" } },

    { id: "gold",    name: "金雨", icon: "💰",
      desc: "当场捡 25 金，本关金币收益再 +50%",
      up: { name: "点石", icon: "✨",
        desc: "当场 60 金，本关金币收益翻倍，之后每击毁一个词再多 +2 金" } },

    /* --- 第二批：四个方向各补一个，免得全是「一键清场」的伤害技 --- */

    { id: "chain",   name: "链雷", icon: "🌩️",
      desc: "先劈锁定的词，再跳向最近的 2 张，每跳衰减 30%",
      up: { name: "雷网", icon: "🕸️",
        desc: "跳到 4 张，而且第二跳不衰减 —— 专治血厚的守卫和词魔" } },

    { id: "purify",  name: "净化", icon: "🕊️",
      desc: "撤掉场上所有变异词条，顺手清掉本关诅咒",
      up: { name: "圣域", icon: "🌟",
        desc: "再叠 1 层盾，全场首字母高亮 5 秒" } },

    { id: "magnet",  name: "磁引", icon: "🧲",
      desc: "瞄准：把锁定的词和附近同组词横向拉成一条，标出 1→n 的连打顺序",
      up: { name: "引力井", icon: "🕳️",
        desc: "聚得更紧、连打窗口 6 秒；窗口内按标记顺序打掉，伤害 +30%" } },

    { id: "ignite",  name: "燃血", icon: "🩸",
      desc: "烧掉自己 1 格血，全场吃 40 伤，回 30 充能",
      up: { name: "焚身", icon: "🔥",
        desc: "全场吃 60 伤、回 40 充能；有护盾时改扣盾，不扣血" } }
  ];

  function skillById(id) {
    for (var i = 0; i < SKILLS.length; i++) if (SKILLS[i].id === id) return SKILLS[i];
    return null;
  }

  function skillLv() {
    return RUN.skillLv === 2 ? 2 : 1;
  }

  function skTitle(sk, lv) {
    return (lv === 2 && sk.up) ? sk.up.name : sk.name;
  }

  function skIcon(sk, lv) {
    return (lv === 2 && sk.up) ? sk.up.icon : sk.icon;
  }

  function skDesc(sk, lv) {
    return (lv === 2 && sk.up) ? sk.up.desc : sk.desc;
  }

  /* ---------------- 熔炼 ----------------
     两件遗物在商人处能熔成一件：两边的效果都保留，但只占一个遗物位。
     存成 "fuse:a+b" 这种 id，hasRelic 拆开看成分，所以所有既有判定不用改。 */

  function isFused(id) {
    return typeof id === "string" && id.indexOf("fuse:") === 0;
  }

  function fuseParts(id) {
    return isFused(id) ? id.slice(5).split("+") : [];
  }

  function rawRelic(id) {
    for (var i = 0; i < RELICS.length; i++) if (RELICS[i].id === id) return RELICS[i];
    return null;
  }

  function relicById(id) {
    if (isFused(id)) {
      var parts = fuseParts(id);
      var a = rawRelic(parts[0]), b = rawRelic(parts[1]);
      if (!a || !b) return null;
      return {
        id: id, fused: true, kind: a.kind, rare: true,
        name: a.name + "·" + b.name,
        icon: a.icon,
        desc: "熔炼而成 —— " + a.desc + "；" + b.desc,
        parts: parts
      };
    }
    return rawRelic(id);
  }

  function hasRelic(id) {
    for (var i = 0; i < RUN.relics.length; i++) {
      var x = RUN.relics[i];
      if (x === id) return true;
      if (isFused(x) && x.slice(5).split("+").indexOf(id) >= 0) return true;
    }
    return false;
  }

  /* ---------------- 音效 ---------------- */

  var actx = null;
  function audio() {
    if (!actx) {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      actx = new C();
    }
    if (actx.state === "suspended") actx.resume();
    return actx;
  }

  function tone(freq, dur, type, vol, delay) {
    if (store.sound === 0) return;   /* 静音时连 AudioContext 都不建 */
    var ctx = audio();
    if (!ctx) return;
    var t0 = ctx.currentTime + (delay || 0);
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.05, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  var sfx = {
    /* 敲每个字母的音高跟着字母表走：a 低、z 高。
       于是打一个词就是在弹一小段旋律，单词越长音程越大，
       手指会先于脑子记住「这个词的音」。 */
    key: function (ch) {
      var i = ch ? ch.charCodeAt(0) - 97 : 12;
      var f = 620 + Math.max(0, Math.min(25, i)) * 27 + (Math.random() * 10 - 5);
      tone(f, 0.032, "square", 0.012, 0);
    },
    hit: function () { tone(330, 0.07, "square", 0.03, 0); },
    /* 击毁的音阶随连击往上爬，到 26 连击封顶；
       高连击再补一个八度上的第三音，听觉上像「越打越亮」。 */
    kill: function (combo) {
      var c = Math.min(combo, 26);
      var b = 500 + c * 26;
      tone(b, 0.075, "sine", 0.05, 0);
      tone(b * 1.5, 0.12, "sine", 0.035, 0.045);
      if (combo >= 8) tone(b * 2, 0.09, "triangle", 0.022, 0.09);
    },
    err: function () { tone(150, 0.12, "square", 0.035, 0); },
    shield: function () { tone(760, 0.09, "sine", 0.04, 0); tone(1140, 0.14, "sine", 0.03, 0.06); },
    shieldBreak: function () { tone(520, 0.1, "triangle", 0.05, 0); tone(300, 0.18, "triangle", 0.04, 0.05); },
    leak: function () { tone(120, 0.26, "triangle", 0.06, 0); tone(80, 0.3, "triangle", 0.05, 0.09); },
    win: function () { [523, 659, 784].forEach(function (f, i) { tone(f, 0.2, "sine", 0.045, i * 0.08); }); },
    over: function () { [440, 330, 247, 175].forEach(function (f, i) { tone(f, 0.26, "sine", 0.05, i * 0.11); }); }
  };

  /* ---------------- 运行时 ---------------- */

  var RUN = {
    mode: "levels",
    active: false,
    level: 1,
    hp: 3,
    maxHp: 3,
    shield: 0,
    relics: [],
    relicCap: 3,
    carryRelic: null,
    carried: null,
    carryFrom: 0,
    carryInit: false,
    skill: null,
    skillLv: 1,
    skillDmg: 0,
    goldBuff: 0,
    goldKill: 0,
    energy: 0,
    gold: 0,
    kills: 0,
    leaked: 0,
    score: 0,
    maxCombo: 0,
    times: [],
    leaks: [],
    missed: [],   /* 拼错的词（没掉下去但敲错了）：结算页一起回顾、一起带进下一关重考 */
    levelTotal: 0,
    carry: [],
    hpBonus: 0,
    curse: null,
    boons: [],
    buffs: { dmg: 1, hint2: false, slowUntil: 0 },
    dg: null
  };

  var G = {
    running: false,
    raf: 0,
    lastT: 0,
    enemies: [],
    locked: null,
    typed: "",
    energyCredit: 0,   /* 当前目标已经给过能量的前缀长度，防止退格重敲反复刷能量 */
    combo: 0,
    pending: [],
    fieldW: 0,
    fieldH: 0,
    maxOnField: 4,
    errInWord: false,
    spawnTimer: 0,
    spawnGap: 2000,
    endless: false,
    freeze: 0,
    freezeBuff: false,
    slowUntil: 0,
    slowMul: 1,
    boss: null,
    curse: null,
    bossCast: null,
    bossNext: 0,
    rageUntil: 0,
    blackoutUntil: 0,
    afterResult: "next"
  };

  var field = $("field");
  var typebar = $("typebar");
  var tbText = $("tbText");
  var ghost = $("ghost");

  /* ---------------- 尺寸 ---------------- */

  function measure() {
    var oldH = G.fieldH;
    G.fieldW = field.clientWidth;
    G.fieldH = field.clientHeight;

    /* 战场高度突变（手机软键盘弹起、地址栏收起、旋屏）：场上词按比例挪回去。
       不然「掉到一半」会突然变成「全部掉出屏幕」，一口气扣掉好几格血。 */
    if (oldH > 0 && G.fieldH > 0 && oldH !== G.fieldH && G.enemies && G.enemies.length) {
      var k = G.fieldH / oldH;
      for (var gi = 0; gi < G.enemies.length; gi++) {
        var ge = G.enemies[gi];
        ge.y = Math.max(-(ge.h || ENEMY_H), ge.y * k);
        if (ge.el) ge.el.style.transform = "translate3d(" + ge.x + "px," + ge.y + "px,0)";
      }
    }

    var cols = Math.max(1, Math.floor((G.fieldW - 16) / 190));
    G.maxOnField = Math.max(2, Math.min(4, cols + 1));
    if (G.curse === "swarm") G.maxOnField += 1;
    /* 深渊越往下，场上同时允许出现的词多一点（最多 +2）：量上去了，但单张卡掉得慢，
       是「多打几个词」而不是「一片卡片一起砸下来」。 */
    if (RUN.dg && RUN.dg.endless) {
      var ed = Math.max(0, Math.min(12, RUN.dg.depth || 0));
      G.maxOnField = Math.min(6, G.maxOnField + Math.min(2, Math.floor(ed / 3)));
    }
  }

  if (window.ResizeObserver) new ResizeObserver(measure).observe(field);
  else window.addEventListener("resize", measure);

  window.addEventListener("resize", function () {
    if ($("s-dungeon").classList.contains("is-active") && RUN.dg && RUN.dg.map) renderMap();
  });

  /* ---------------- 手机软键盘 ----------------
     Android/Chrome 支持 VirtualKeyboard API 时让键盘覆盖布局、由我们自己让位：
     把键盘高度写进 --kb-inset，s-game 底部留出这段，战场跟着变矮，
     ResizeObserver 会把场上的词按比例往回挪，卡片不会藏到键盘后面。
     不支持的环境（iOS Safari 等）沿用浏览器自带的 resize，只用 visualViewport
     补一次 measure，不做二次收缩，避免「键盘一弹战场缩两次」。 */
  (function () {
    var root = document.documentElement;
    var vk = navigator.virtualKeyboard;
    if (vk) {
      try { vk.overlaysContent = true; } catch (e) {}
      var syncKb = function () {
        var h = (vk.boundingRect && vk.boundingRect.height) || 0;
        root.style.setProperty("--kb-inset", h + "px");
        root.classList.toggle("kb-open", h > 0);
        measure();
      };
      if (vk.addEventListener) vk.addEventListener("geometrychange", syncKb);
      syncKb();
      return;
    }
    if (window.visualViewport && window.visualViewport.addEventListener) {
      /* iOS Safari 不缩 layout viewport：用 visualViewport 与 innerHeight 的差值
         估键盘高度，写进同一个 --kb-inset；只有输入框聚焦时才补，避免地址栏伸缩误判。 */
      var syncVv = function () {
        var vv = window.visualViewport;
        var gap = Math.max(0, Math.round(window.innerHeight - vv.height));
        var typing = !!(document.activeElement && document.activeElement.tagName === "INPUT");
        var inset = typing && gap > 80 ? gap : 0;
        root.style.setProperty("--kb-inset", inset + "px");
        root.classList.toggle("kb-open", inset > 0);
        measure();
      };
      window.visualViewport.addEventListener("resize", syncVv);
      document.addEventListener("focusin", syncVv);
      document.addEventListener("focusout", function () { setTimeout(syncVv, 120); });
      syncVv();
    }
  })();

  /* ---------------- 战斗数值 ---------------- */

  var KINDS = {
    normal: { hp: 12, speed: 1, cls: "" },
    elite: { hp: 22, speed: 0.78, cls: "elite" },
    boss: { hp: 64, speed: 0.6, cls: "boss" },
    guard: { hp: 30, speed: 0.72, cls: "boss" },
    /* 词魔 110 → 88：血薄一点，别让一关守关拖成硬磨；
       换来的压力放在「召小怪」上，场上有东西敲、技能攒得也快。 */
    demon: { hp: 88, speed: 0.44, cls: "boss demon" }
  };

  /* ---------------- 变异词 ----------------
     普通卡偶尔带一个词条，让同一场战斗出现不同的读法。
     词条只加在普通卡上，精英和 Boss 保持干净。 */
  var MODS = {
    swift:    { tag: "疾行", cls: "mod-swift",    desc: "掉得快，击毁多给 3 金" },
    veiled:   { tag: "蒙面", cls: "mod-veiled",   desc: "全程不亮首字母，击毁多给 6 分" },
    twin:     { tag: "双生", cls: "mod-twin",     desc: "同一个词刷两张" },
    volatile: { tag: "易爆", cls: "mod-volatile", desc: "漏掉扣 2 血，击毁多给 8 分" },
    /* 后两个考的是「怎么打」，不是「记住没」：
       护甲逼你先花一下敲开它，再生逼你把它排在前面处理。 */
    armored:  { tag: "护甲", cls: "mod-armored",  desc: "首字母要敲两下破甲，之后正常拼写" },
    regen:    { tag: "再生", cls: "mod-regen",    desc: "出生 6 秒内没打死就回满血一次" }
  };

  function rollMod() {
    var r = Math.random();
    if (r < 0.09) return "swift";
    if (r < 0.16) return "veiled";
    if (r < 0.22) return "twin";
    if (r < 0.28) return "volatile";
    if (r < 0.34) return "armored";
    if (r < 0.38) return "regen";
    return null;
  }

  /* 词魔招式：蓄势 1.3 秒后放出，给玩家抢打的时间 */
  var BOSS_MOVE = {
    haste:    { name: "疾风", line: "词魔 · 疾风来袭" },
    blackout: { name: "熄灯", line: "词魔 · 提示被吹灭" },
    scramble: { name: "夺词", line: "词魔 · 夺走了你的输入" },
    summon:   { name: "召仆", line: "词魔 · 唤出三只小怪" },
    /* 熄灯是遮首字母（还能看释义），墨渍反过来遮释义（还能看音标和首字母）。
       两条路都留了一半信息，玩家不会掉进「什么都看不见」的死局。 */
    ink:      { name: "墨渍", line: "词魔 · 两团墨泼上了释义" }
  };

  function damageFor(word, kind) {
    var d = word.length * 2;
    if (hasRelic("sharp")) d *= 1.25;
    if (hasRelic("short") && word.length <= 6) d *= 2;
    if (hasRelic("long") && word.length >= 9) d *= 2;
    if (hasRelic("frenzy") && G.combo >= 8) d *= 1.6;
    if (hasRelic("last") && RUN.hp <= 2) d *= 1.8;
    if (hasRelic("hunter") && (kind === "elite" || kind === "guard" || kind === "boss" || kind === "demon")) d *= 1.6;
    if (hasBoon("overclock")) d *= 1.3;
    if (RUN.skillDmg) d *= 1 + RUN.skillDmg;                       /* 城垣：本关伤害 +15% */
    if (G.freezeBuff && G.freeze && performance.now() < G.freeze) d *= 1.6;  /* 静界：时停里 +60% */
    if (RUN.buffs && RUN.buffs.dmg) d *= RUN.buffs.dmg;
    return Math.round(d);
  }

  function gainGold(n) {
    var mul = (hasRelic("greed") ? 1.5 : 1) * (1 + (RUN.goldBuff || 0));
    var g = Math.round(n * mul);
    RUN.gold += g;
    return g;
  }

  function comboMul() {
    var step = hasRelic("chain") ? 0.16 : 0.08;
    return 1 + Math.min(G.combo - 1, 10) * step;
  }

  function hintPrefix(e) {
    if (!e) return "";
    if (G.blackoutUntil && performance.now() < G.blackoutUntil) return "";
    if (G.curse === "blind") return "";
    if (e.mod === "veiled") return "";   /* 蒙面词不给首字母 */
    var n = hasRelic("hint2") ? 2 : 1;
    if (RUN.buffs && RUN.buffs.hint2) n = 2;
    if (RUN.buffs && RUN.buffs.hint3) n = 3;
    var allowed = e.revealed || hasRelic("omen") || hasRelic("hint2") ||
      (RUN.buffs && (RUN.buffs.hint2 || RUN.buffs.hint3));
    if (!allowed) return "";
    return e.word.slice(0, Math.min(n, e.word.length));
  }

  function runRound() {
    return RUN.mode === "daily" ? 1 : store.progress.round;
  }

  function roundSpeedMul() {
    return Math.min(1.75, 1 + (runRound() - 1) * 0.12);
  }

  /* ---------------- 敌人 ---------------- */

  /* ---------------- 小怪兽皮肤 ----------------
     每只怪的长相由单词本身决定：FNV-1a 哈希取种子，再用现成的
     mulberry32 拆成体型 / 配色 / 眼神 / 嘴 / 犄角几个特征。
     同一个词永远长同一张脸，reroll 换词时整张脸也跟着换。
     纯数据 + 纯 CSS，没有任何外部图片资源。 */

  var MZ_PALETTES = [
    { a: "rgba(94, 234, 212, .22)",  bd: "rgba(94, 234, 212, .42)",  b: "linear-gradient(158deg,#8ff3e2,#34c2ad)", s: "#5eead4", ink: "#04211d" }, /* 薄荷 */
    { a: "rgba(139, 124, 246, .24)", bd: "rgba(139, 124, 246, .46)", b: "linear-gradient(158deg,#b3a8ff,#6c5bf0)", s: "#8b7cf6", ink: "#150f2e" }, /* 紫罗兰 */
    { a: "rgba(251, 191, 36, .20)",  bd: "rgba(251, 191, 36, .40)",  b: "linear-gradient(158deg,#ffe08a,#e8a41c)", s: "#fbbf24", ink: "#2a1c02" }, /* 琥珀 */
    { a: "rgba(248, 113, 113, .24)", bd: "rgba(248, 113, 113, .46)", b: "linear-gradient(158deg,#ffb0a8,#e2555d)", s: "#f87171", ink: "#2c0709" }, /* 蔷薇 */
    { a: "rgba(96, 165, 250, .24)",  bd: "rgba(96, 165, 250, .44)",  b: "linear-gradient(158deg,#a9ccff,#4d8ff0)", s: "#60a5fa", ink: "#0a1730" }, /* 天青 */
    { a: "rgba(163, 230, 53, .20)",  bd: "rgba(163, 230, 53, .40)",  b: "linear-gradient(158deg,#d3f57f,#8fca25)", s: "#a3e635", ink: "#1b2605" }  /* 柠檬 */
  ];

  function wordSeed(w) {
    var h = 2166136261;
    var s = String(w || "");
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  /* 精英 / Boss / 词魔强制血色系，变形房强制天青，保住原有的辨识度 */
  var MZ_KIND_PAL = { elite: 3, boss: 3, guard: 3, demon: 3, form: 4 };

  function monsterSkin(word, kind) {
    var seed = wordSeed(word);
    var r = mulberry32(seed);
    var pal = Math.floor(r() * MZ_PALETTES.length);
    var body = Math.floor(r() * 4) + 1;
    var eyes = Math.floor(r() * 4) + 1;
    var mouth = Math.floor(r() * 4) + 1;
    var horn = Math.floor(r() * 3);
    if (MZ_KIND_PAL[kind] !== undefined) pal = MZ_KIND_PAL[kind];
    return { pal: MZ_PALETTES[pal], body: body, eyes: eyes, mouth: mouth, horn: horn, seed: seed };
  }

  function applyMonsterSkin(el, word, kind, mod) {
    var sk = monsterSkin(word, kind);
    el.classList.remove("mz-b1", "mz-b2", "mz-b3", "mz-b4",
                        "mz-e1", "mz-e2", "mz-e3", "mz-e4",
                        "mz-m1", "mz-m2", "mz-m3", "mz-m4",
                        "mz-h0", "mz-h1", "mz-h2");
    el.classList.add("mz-b" + sk.body, "mz-e" + sk.eyes, "mz-m" + sk.mouth, "mz-h" + sk.horn);
    el.style.setProperty("--mz-a", sk.pal.a);
    el.style.setProperty("--mz-b", sk.pal.b);
    el.style.setProperty("--mz-s", sk.pal.s);
    el.style.setProperty("--mz-bd", sk.pal.bd);
    el.style.setProperty("--mz-ink", sk.pal.ink);
    /* 每只怪眨眼节奏错开，不然一整排同时眨很假 */
    el.style.setProperty("--mz-d", (sk.seed % 5600) + "ms");
    el.classList.toggle("mz-veiled", mod === "veiled");
    /* 词条除了标签，卡片本体也带一类，好让护甲的钢边、再生的绿边一进场地就认得出来 */
    for (var key in MODS) el.classList.remove(MODS[key].cls);
    if (mod && MODS[mod]) el.classList.add(MODS[mod].cls);
    paintMonSprite(el, word, kind);
  }

  var MON_ROWS = {
    slime: [
      "................",
      "................",
      "................",
      "................",
      ".....bbbbbb.....",
      "...bbbbbbbbbb...",
      "..bbbbbbbbbbbb..",
      "..bbbbbbbbbbbb..",
      "..bbbbbbbbbbbb..",
      "..bbbbbbbbbbbb..",
      "..bbbbbbbbbbbb..",
      "..bbbbbbbbbbbb..",
      "...bbbbbbbbbb...",
      "...ff....ff.....",
      "................",
      "................"
    ],
    imp: [
      "................",
      "..hh........hh..",
      "..hh........hh..",
      "..hh........hh..",
      "..hhhbbbbbbhhh..",
      "...bbbbbbbbbb...",
      "..bbbbbbbbbbbb..",
      "..bbbbbbbbbbbb..",
      "..bbbbbbbbbbbb..",
      "..bbbbbbbbbbbb..",
      "..bbbbbbbbbbbb..",
      "..bbbbbbbbbbbb..",
      "...bbbbbbbbbb...",
      "...ff....ff.....",
      "................",
      "................"
    ],
    brute: [
      "................",
      "..hh........hh..",
      "..hh........hh..",
      "..hhh......hhh..",
      "..hbbbbbbbbbbh..",
      ".bbbbbbbbbbbbbb.",
      "hbbbbbbbbbbbbbbh",
      "hbbbbbbbbbbbbbbh",
      "hbbbbbbbbbbbbbbh",
      ".bbbbbbbbbbbbbb.",
      ".bbbbbbbbbbbbbb.",
      "..bbbbbbbbbbbb..",
      "...bbbbbbbbbb...",
      "...ff....ff.....",
      "................",
      "................"
    ],
    boss: [
      "................",
      ".h...h..h...h...",
      ".hh.hhh.hhh.hh..",
      ".hhhhhhhhhhhhhh.",
      "..bbbbbbbbbbbb..",
      ".bbbbbbbbbbbbbb.",
      ".bbbbbbbbbbbbbb.",
      "hbbbbbbbbbbbbbbh",
      "hbbbbbbbbbbbbbbh",
      "hbbbbbbbbbbbbbbh",
      ".bbbbbbbbbbbbbb.",
      ".bbbbbbbbbbbbbb.",
      "..bbbbbbbbbbbb..",
      "..ff......ff....",
      "................",
      "................"
    ],
    wisp: [
      "................",
      "................",
      "................",
      "....bbbbbbbb....",
      "...bbbbbbbbbb...",
      "..bbbbbbbbbbbb..",
      "..bbbbbbbbbbbb..",
      "..bbbbbbbbbbbb..",
      "..bbbbbbbbbbbb..",
      "..bbbbbbbbbbbb..",
      "...bbbbbbbbbb...",
      "...b.bb.bb.b....",
      "..bb..bb..bb....",
      "..b...bb...b....",
      "................",
      "................"
    ],
    /* 词灵四阶：卵 / 幼体 / 成体 / 闪光，和战斗怪同一套点阵语言 */
    egg: [
      "................",
      "................",
      "......bbbb......",
      ".....bbbbbb.....",
      "....bbbbbbbb....",
      "...bbbdbbbbbb...",
      "...bbbbbbbdbb...",
      "...bbbbbbbbbb...",
      "...bbdbbbbbdb...",
      "...bbbbbbbbbb...",
      "....bbbbbkkb....",
      "....bbbbkbkb....",
      ".....bbbbkb.....",
      "......kkkk......",
      "................",
      "................"
    ],
    baby: [
      "................",
      "................",
      "................",
      "................",
      ".....bbbbbb.....",
      "...bbbbbbbbbb...",
      "..bbbbbbbbbbbb..",
      "..bbbbbbbbbbbb..",
      "..bbbbbbbbbbbb..",
      "..bbbbbbbbbbbb..",
      "..bbbbbbbbbbbb..",
      "...bbbbbbbbbb...",
      "...ff....ff.....",
      "................",
      "................",
      "................"
    ],
    adult: [
      "................",
      "...h........h...",
      "..hh........hh..",
      "..hb........bh..",
      "..bbbbbbbbbbbb..",
      ".bbbbbbbbbbbbbb.",
      "bbbbbbbbbbbbbbbb",
      "bbbbbbbbbbbbbbbb",
      "bbbbbbbbbbbbbbbb",
      ".bbbbbbbbbbbbbb.",
      "..bbbbbbbbbbbb..",
      "...bbbbbbbbbb...",
      "...ff......ff...",
      "................",
      "................",
      "................"
    ],
    shiny: [
      "....g...g...g...",
      "....g...g...g...",
      "....gggggggg....",
      "...bbbbbbbbbb...",
      "..bbbbbbbbbbbb..",
      ".bbbbbbbbbbbbbb.",
      "gbbbbbbbbbbbbbbg",
      ".bbbbbbbbbbbbbb.",
      ".bbbbbbbbbbbbbb.",
      "..bbbbbbbbbbbb..",
      "...bbbbbbbbbb...",
      "...bbbbbbbbbb...",
      "...ff......ff...",
      "................",
      "................",
      "................"
    ]
  };

  /* 五官：双眼统一 3×3 眼白 + 2×2 瞳仁；卵没有脸 */
  var MON_FACE = {
    slime: { eye: [4, 6], gap: 5, mouth: [7, 10, 2] },
    imp:   { eye: [4, 6], gap: 5, mouth: [7, 10, 2] },
    brute: { eye: [3, 6], gap: 7, mouth: [6, 10, 4], fangs: [[6, 10], [9, 10]] },
    boss:  { eye: [3, 7], gap: 7, mouth: [6, 11, 4], fangs: [[6, 11], [9, 11]] },
    wisp:  { eye: [4, 6], gap: 5, mouth: [7, 10, 4], fangs: [[7, 10], [10, 10]] },
    egg:   { none: true },
    baby:  { eye: [4, 7], gap: 5, mouth: [7, 10, 2] },
    adult: { eye: [4, 6], gap: 6, mouth: [7, 10, 4], fangs: [[7, 10], [9, 10]] },
    shiny: { eye: [4, 6], gap: 6, mouth: [7, 10, 4], fangs: [[7, 10], [9, 10]] }
  };

  function monKindOf(kind) {
    if (kind === "boss" || kind === "guard") return "boss";
    if (kind === "demon") return "wisp";
    if (kind === "elite") return "brute";
    return "slime";
  }

  function monHex2rgb(h) {
    h = String(h || "#8b7cf6").replace("#", "");
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function monMix(hex, target, k) {
    var a = monHex2rgb(hex), b = monHex2rgb(target), o = [];
    for (var i = 0; i < 3; i++) o.push(Math.max(0, Math.min(255, Math.round(a[i] + (b[i] - a[i]) * k))));
    return "#" + o.map(function (v) { return (v < 16 ? "0" : "") + v.toString(16); }).join("");
  }

  /* 把点阵画进 canvas：只存 16×16 原始像素，交给 CSS 放大整数倍。
     opt.blink 眨眼（眼睛压成一条线）、opt.accent 闪光点的颜色 */
  function monPaint(cv, shape, color, opt) {
    if (!cv) return;
    opt = opt || {};
    var S = 16;
    cv.width = S;
    cv.height = S;
    var ctx = cv.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, S, S);
    var INK = "#0b1020", EYE = "#f7f3e6";
    var body = color || "#8b7cf6";
    var dark = monMix(body, "#0b1020", .40);
    var lite = monMix(body, "#ffffff", .34);
    var spot = monMix(body, "#0b1020", .26);
    var deep = monMix(body, "#0b1020", .58);
    var glow = opt.accent || "#ffe9a8";
    var rows = MON_ROWS[shape] || MON_ROWS.slime;
    var grid = [], solid = [], x, y, bottom = 0;
    for (y = 0; y < S; y++) {
      grid.push([]);
      for (x = 0; x < S; x++) {
        var ch = (rows[y] || "")[x];
        grid[y].push(ch === "b" ? body : ch === "h" ? dark : ch === "f" ? INK :
                     ch === "d" ? spot : ch === "k" ? deep : ch === "g" ? glow : null);
        if (ch === "b") bottom = y;
      }
    }
    /* 底两行压暗，做出落地阴影 */
    for (y = 0; y < S; y++) for (x = 0; x < S; x++) {
      if (grid[y][x] === body && y >= bottom - 1) grid[y][x] = dark;
    }
    /* 描边：实心像素的四邻留空就补一格深色 */
    for (y = 0; y < S; y++) { solid.push([]); for (x = 0; x < S; x++) solid[y].push(!!grid[y][x]); }
    for (y = 0; y < S; y++) for (x = 0; x < S; x++) {
      if (solid[y][x]) continue;
      if ((y > 0 && solid[y - 1][x]) || (y < S - 1 && solid[y + 1][x]) ||
          (x > 0 && solid[y][x - 1]) || (x < S - 1 && solid[y][x + 1])) grid[y][x] = INK;
    }
    var f = MON_FACE[shape] || MON_FACE.slime;
    if (!f.none) {
      /* 额头一条高光，平涂也有体积 */
      for (x = f.eye[0]; x < f.eye[0] + 5; x++) {
        if (grid[bottom - 7] && grid[bottom - 7][x] === body) grid[bottom - 7][x] = lite;
      }
      /* 眼睛：眨眼时压成一条 3×1 的线，闭合感比缩小瞳孔更清楚 */
      function drawEye(ex, ey, size) {
        if (opt.blink) {
          for (var b = 0; b < size; b++) grid[ey + 1][ex + b] = INK;
          return;
        }
        for (var j = 0; j < size; j++) for (var i = 0; i < size; i++) grid[ey + j][ex + i] = EYE;
        for (var j2 = 1; j2 < size; j2++) for (var i2 = 1; i2 < size; i2++) grid[ey + j2][ex + i2] = INK;
      }
      drawEye(f.eye[0], f.eye[1], 3);
      drawEye(f.eye[0] + f.gap, f.eye[1], 3);
      /* 嘴 + 獠牙 */
      for (var m = 0; m < f.mouth[2]; m++) grid[f.mouth[1]][f.mouth[0] + m] = INK;
      (f.fangs || []).forEach(function (t) { grid[t[1]][t[0]] = EYE; });
    }
    for (y = 0; y < S; y++) for (x = 0; x < S; x++) {
      if (!grid[y][x]) continue;
      ctx.fillStyle = grid[y][x];
      ctx.fillRect(x, y, 1, 1);
    }
  }

  /* 眨眼：一个共用的慢节拍，只重画场上的 .mz-px，场上没有就自己停 */
  var MON_TICK = null;
  function monTick() {
    /* 系统开了「减弱动态效果」就不眨眼，和 CSS 那边一致 */
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var nodes = document.querySelectorAll(".mz-px");
    if (!nodes.length) {
      clearInterval(MON_TICK);
      MON_TICK = null;
      return;
    }
    var blink = (Date.now() % 3400) < 170;
    for (var i = 0; i < nodes.length; i++) {
      var cv = nodes[i];
      if (!cv.dataset.shape) continue;
      var want = blink ? "1" : "0";
      if (cv.dataset.blink === want) continue;
      cv.dataset.blink = want;
      monPaint(cv, cv.dataset.shape, cv.dataset.color, { blink: blink, accent: cv.dataset.accent });
    }
  }
  function monTickStart() {
    if (MON_TICK) return;
    MON_TICK = setInterval(monTick, 120);
  }

  function paintMonSprite(el, word, kind) {
    var cv = el.querySelector(".mz-px");
    if (!cv) return;
    var shape = monKindOf(kind);
    if (shape === "slime" && wordSeed(word) % 3 === 0) shape = "imp";
    var pal = monsterSkin(word, kind).pal;
    cv.dataset.shape = shape;
    cv.dataset.color = pal.s;
    cv.dataset.accent = monMix(pal.s, "#fff3c4", .62);
    cv.dataset.blink = "0";
    monPaint(cv, shape, pal.s, { accent: cv.dataset.accent });
    monTickStart();
  }

  function makeEnemyEl(kindName) {
    var el = document.createElement("div");
    el.className = "enemy" + (KINDS[kindName] && KINDS[kindName].cls ? " " + KINDS[kindName].cls : "");

    /* 肚子色：静态一层，垫在正文下面 */
    var belly = document.createElement("span");
    belly.className = "enemy-belly";

    /* 上排：脸 + 词性。词性挪到右上角，脸不占正文的行宽 */
    var top = document.createElement("div");
    top.className = "enemy-top";

    var mz = document.createElement("span");
    mz.className = "mz";
    ["l", "r"].forEach(function (side) {
      var horn = document.createElement("span");
      horn.className = "mz-horn " + side;
      mz.appendChild(horn);
    });
    var face = document.createElement("span");
    face.className = "mz-face";
    ["l", "r"].forEach(function (side) {
      var eye = document.createElement("span");
      eye.className = "mz-eye " + side;
      face.appendChild(eye);
    });
    var mouth = document.createElement("span");
    mouth.className = "mz-mouth";
    face.appendChild(mouth);
    mz.appendChild(face);

    /* 两只小脚，从肚子底下探出来（只是装饰，不影响布局） */
    var feet = document.createElement("span");
    feet.className = "mz-feet";
    ["l", "r"].forEach(function (side) {
      var foot = document.createElement("span");
      foot.className = "mz-foot " + side;
      feet.appendChild(foot);
    });
    el.appendChild(feet);

    /* 像素风的头：圆脸保留，改用直角/方形五官，见 styles.css「像素皮肤 · 游戏内」 */

    var pos = document.createElement("span");
    pos.className = "enemy-pos";

    /* 像素皮肤用的点阵怪：和 CSS 圆脸二选一，见 styles.css */
    var mzPx = document.createElement("canvas");
    mzPx.className = "mz-px";
    mzPx.setAttribute("aria-hidden", "true");

    top.appendChild(mzPx);
    top.appendChild(mz);
    top.appendChild(pos);

    var cn = document.createElement("div");
    cn.className = "enemy-cn";

    var hint = document.createElement("div");
    hint.className = "enemy-hint";

    var ipa = document.createElement("div");
    ipa.className = "enemy-ipa";

    var slots = document.createElement("div");
    slots.className = "enemy-slots";

    var hpBar = document.createElement("div");
    hpBar.className = "enemy-hp";
    var hpFill = document.createElement("i");
    hpBar.appendChild(hpFill);

    el.appendChild(belly);
    el.appendChild(top);
    el.appendChild(cn);
    el.appendChild(hint);
    el.appendChild(ipa);
    el.appendChild(slots);
    if (kindName !== "normal") el.appendChild(hpBar);

    return { el: el, pos: pos, cn: cn, hint: hint, ipa: ipa, slots: slots, hpFill: hpFill, hpBar: hpBar, mz: mz };
  }

  /* 首字母去撞车：场上一旦有两张同首字母的卡，敲第一下就只能打「最靠下」那张，
     想让上面那张先死也做不到。这里在出词时避开已经在场的首字母，
     队列里全撞就照常取队首（宁可撞，不能卡住出词）。 */
  function firstLetterBusy() {
    var busy = {};
    for (var i = 0; i < G.enemies.length; i++) {
      var e = G.enemies[i];
      if (!e.dead && e.word) busy[e.word.charAt(0)] = 1;
    }
    return busy;
  }

  function takeJob() {
    if (!G.pending.length) return null;
    var busy = firstLetterBusy();
    var idx = 0;
    /* 带 force 的先走（双生的第二张），其余再按首字母避撞 */
    for (var f = 0; f < G.pending.length; f++) {
      if (G.pending[f] && G.pending[f].force) { idx = f; return G.pending.splice(idx, 1)[0]; }
    }
    for (var i = 0; i < G.pending.length; i++) {
      var j = G.pending[i];
      if (j && j.w && !busy[j.w.charAt(0)]) { idx = i; break; }
    }
    return G.pending.splice(idx, 1)[0];
  }

  function spawn() {
    if (G.enemies.length >= G.maxOnField) return;

    if (!G.pending.length) {
      if (!G.endless) return;
      var used = {};
      G.enemies.forEach(function (e) { used[e.word] = 1; });
      var w = pickWord(used);
      G.pending.push({ kind: "normal", w: w.w, m: w.m, p: w.p, ipa: w.ipa });
    }

    var job = takeJob();
    if (!job) return;
    if (G.nest) G.nest.spawns++;
    var kindName = job.kind;
    var kind = KINDS[kindName] || KINDS.normal;

    /* 卡片宽度必须和 styles.css 里的数值一一对上：宽屏那档字放大了，
       卡也跟着宽一截，否则落点算出来会偏、卡片还会越出右边界。 */
    var narrow = window.innerWidth <= 620;
    var cw = (kindName === "boss" || kindName === "demon") ? (narrow ? 212 : 280)
      : kindName === "elite" ? (narrow ? 166 : 214)
      : (narrow ? 150 : 190);

    /* 落点：随机横移 + 与场上每张卡做矩形互斥。
       旧的「按当前种类分列」有两套列格子（普通卡 150 宽、精英 166、boss 212），
       不同种类的卡横向会叠；速度也不一样（1.0 / 0.78 / 0.72），同列前后卡会追尾。
       这里落点只保证出生时不撞，行进中的分离由 separateEnemies 每帧兜底。 */
    var lo = 8, hi = Math.max(lo, G.fieldW - cw - 8);
    var y0 = SPAWN_Y;
    var hitAny = function (x) {
      for (var k = 0; k < G.enemies.length; k++) {
        var o = G.enemies[k];
        var ox = Math.min(x + cw, o.x + (o.w || cw)) - Math.max(x, o.x);
        if (ox <= 0) continue;
        var oy = Math.min(y0 + ENEMY_H + 90, o.y + (o.h || ENEMY_H)) - Math.max(y0, o.y);
        if (oy > 0) return true;
      }
      return false;
    };

    var x = lo, ok = false;
    for (var tries = 0; tries < 12 && !ok; tries++) {
      x = lo + Math.random() * (hi - lo);
      ok = !hitAny(x);
    }
    if (!ok) {
      /* 放不下：选横向重叠最小的位置，纵向交给分离兜底 */
      var best = lo, bestOv = Infinity;
      for (var s2 = 0; s2 < 12; s2++) {
        var cx = lo + Math.random() * (hi - lo), ov = 0;
        for (var k2 = 0; k2 < G.enemies.length; k2++) {
          var o2 = G.enemies[k2];
          var ox2 = Math.min(cx + cw, o2.x + (o2.w || cw)) - Math.max(cx, o2.x);
          if (ox2 > 0) ov += ox2;
        }
        if (ov < bestOv) { bestOv = ov; best = cx; }
      }
      x = best;
    }
    x = Math.round(x);

    /* 行程按真实位移算：从 SPAWN_Y 落到判漏线（fieldH - 卡片高）。
       旧公式用 fieldH + ENEMY_H + 10，比实际多算了 100 多像素，
       于是卡片没走完全程就提前到底，看着像「下落距离变短」。
       travel 同时放缓：首轮 18s → 20s，二周目下限 8s → 10s。 */
    var travel = Math.max(10000, 20000 - (runRound() - 1) * 1400);
    var fallDist = Math.max(120, G.fieldH - SPAWN_Y - ENEMY_H);
    var base = fallDist / (travel / 1000);
    var speed = base * kind.speed * (0.97 + Math.random() * 0.06) * roundSpeedMul();
    if (hasRelic("calm")) speed *= 0.8;
    if (RUN.buffs && RUN.buffs.slowUntil > performance.now()) speed *= 0.5;
    if (RUN.buffs && RUN.buffs.fastUntil > performance.now()) speed *= 1.3;

    /* 变形题考的是「拼得对不对」，不是拼血量：
       打对就死，也别给血条，速度放慢一点留出思考时间 */
    if (job.form) speed *= 0.78;
    if (job.mod === "swift") speed *= 1.55;
    if (job.minion) speed *= 1.12;   /* 小怪走得比普通词快一点，逼你顺手清掉 */

    /* 速度上限：周目倍率、迅捷词条、加速 buff 会一层层往上叠，深渊后半段
       单张卡只剩三四秒就要落地，只能靠乱打。这里给一个硬上限：不管前面叠了多少
       倍率，卡片横穿全场都不短于 MIN_TRAVEL（变形题更慢，本来就要留思考时间）。 */
    var minTravel = job.form ? 11000 : 8000;
    var cappedSpeed = fallDist / (minTravel / 1000);
    if (speed > cappedSpeed) speed = cappedSpeed;

    /* 双生：同一个词再排一张，两张都打完才算清场 */
    if (job.mod === "twin" && !job.twinMade) {
      G.pending.unshift({
        kind: job.kind, w: job.w, m: job.m, p: job.p, ipa: job.ipa,
        mod: "twin", twinMade: true,
        /* 第二张必须紧跟着出场：同首字母会被去重挡下，等原词死才轮到它，
           「成对出现」就没了。force 让它跳过首字母检查。 */
        force: true
      });
    }

    var parts = makeEnemyEl(kindName);
    applyMonsterSkin(parts.el, job.w, kindName, job.mod);
    /* 词魔召的小怪：描一圈紫边、血条常亮。它们血薄，玩家需要看见还剩多少 */
    if (job.minion) {
      parts.el.classList.add("is-minion");
      parts.hpBar.classList.add("hp-visible");
      parts.el.appendChild(parts.hpBar);
    }
    /* 护甲 / 再生这两种词条会真的扣血、回血，普通卡也得把那根细血条亮出来，
       否则玩家只能靠「打了一下没死」猜。 */
    if (kindName === "normal" && (job.mod === "armored" || job.mod === "regen")) {
      parts.hpBar.classList.add("hp-visible");
      parts.el.appendChild(parts.hpBar);
    }
    if (job.form) {
      parts.el.classList.add("form");
      if (job.w.length >= 10) parts.el.classList.add("slots-long");
    }
    /* 小怪按普通词的血量打折：55%，最少 6 点，别让一只从词比守卫还难打 */
    var hpMax = job.form ? 1 : (job.minion ? Math.max(6, Math.round(kind.hp * MINION_HP_MUL)) : kind.hp);
    var enemy = {
      kind: kindName,
      form: job.form || null,
      mod: job.mod || null,
      word: job.w,
      meaning: job.m,
      pos: job.p,
      ipa: job.ipa || "",
      hp: hpMax,
      maxHp: hpMax,
      minion: !!job.minion,
      x: x,
      y: SPAWN_Y,
      w: cw,
      h: ENEMY_H,
      speed: speed,
      el: parts.el,
      cn: parts.cn,
      posEl: parts.pos,
      hintEl: parts.hint,
      ipaEl: parts.ipa,
      slots: parts.slots,
      hpFill: parts.hpFill,
      bornAt: performance.now(),
      hatchedAt: job.tHatchAt || 0,     /* 0 = 不是孵出来的，普通刷新 */
      lockAt: 0,
      revealed: false,
      dead: false,
      again: job.again || false,   /* 这是补打的那一遍，再漏就不再排了 */
      spoke: false
    };

    if (kindName !== "normal") parts.hpFill.style.width = "100%";
    if (enemy.minion) parts.hpFill.style.width = "100%";
    /* 雾港：开场两秒半，释义先被雾盖住，音标和首字母还能用 */
    if (G.fogUntil && performance.now() < G.fogUntil && !enemy.form) enemy.inkUntil = G.fogUntil;
    parts.el.style.transform = "translate3d(" + x + "px," + enemy.y + "px,0)";
    paintEnemyLabel(enemy);
    field.appendChild(parts.el);
    enemy.h = parts.el.offsetHeight || ENEMY_H;   /* 实际渲染高度（两行释义会更高） */
    /* 卡片实际比 ENEMY_H 高时，行程更短；按实际行程回算速度，保证名义 20 秒不会被提前吃掉。 */
    if (fallDist > 0) {
      var realFall = Math.max(120, G.fieldH - SPAWN_Y - enemy.h);
      enemy.speed = speed * (realFall / fallDist);
    }
    G.enemies.push(enemy);

    /* 孵化巢的第一枚蛋从「第一个可操作的词出现」开始计时：
       词真的站到场上、玩家能敲了，才起 8 秒。 */
    if (G.nest && !G.nest.armed) {
      G.nest.armed = true;
      G.nest.armedAt = performance.now();
      G.nest.nextAt = G.nest.armedAt + NEST_FIRST;
      paintNest("首枚 " + Math.round(NEST_FIRST / 1000) + " 秒后孵出");
    }

    /* 词魔登场：记下指针，让它开始算计放招的时间 */
    if (kindName === "demon") {
      G.boss = enemy;
      G.bossCast = null;
      G.bossNext = performance.now() + 9000;
      skillFlash("词魔现身 · 它会召小怪 · 充能 ×1.6");
      paintSkillBtn();
    }

    updateHud();
  }

  function paintEnemyLabel(e) {
    if (e.form) {
      /* 变形题：上面写「过去式」这类要求，中间写原形和释义，
         字母槽给的是变形后的答案长度，本身就是一个提示 */
      e.posEl.textContent = FORM_LABEL[e.form.type] || "变形";
      e.cn.textContent = e.form.base + " · " + e.meaning;
    } else {
      e.posEl.textContent = e.pos;
      if (e.mod && MODS[e.mod]) {
        var tag = document.createElement("i");
        tag.className = "enemy-mod " + MODS[e.mod].cls;
        if (e.mod === "armored" && e.armorBroken) {
          tag.className += " is-broken";
          tag.textContent = "已破";
        } else {
          tag.textContent = MODS[e.mod].tag;
        }
        e.posEl.appendChild(tag);
      }
      /* 墨渍：只盖释义，音标和首字母照旧。旁边挂着剩余秒数，别让人误以为卡死 */
      e.cn.classList.remove("inked");
      if (e.inkUntil && performance.now() < e.inkUntil) {
        e.cn.classList.add("inked");
        e.cn.innerHTML = '<span class="ink-word">墨渍</span><span class="ink-t"></span>';
        e.inkTEl = e.cn.querySelector(".ink-t");
        var left = Math.max(1, Math.ceil((e.inkUntil - performance.now()) / 1000));
        e.inkTEl.textContent = left + "s";
      } else {
        e.inkTEl = null;
        e.cn.textContent = e.meaning;
      }
    }
    var pre = hintPrefix(e);
    var txt = pre ? "从 " + pre + "… 开始" : "";
    if (hasRelic("lamp") && e.word.length > 2) {
      txt += (txt ? " · " : "") + "结尾 " + e.word.slice(-1);
    }
    e.hintEl.textContent = txt;
    e.hintEl.classList.toggle("on", !!txt);
    e.ipaEl.textContent = e.ipa ? "/" + e.ipa + "/" : "";
  }

  /* ---------------- 词魔 ----------------

     蓄势 1.3 秒 → 放招 → 冷却 15 秒。蓄势期间卡片会闪，玩家可以抢着把它打掉
     （打掉就直接跳过这次招式）。 */

  function bossTick(t) {
    var b = G.boss;
    if (!b || b.dead) return;

    if (G.bossCast && t >= G.bossCast.at) {
      castBossMove(G.bossCast.id);
      G.bossCast = null;
      b.el.classList.remove("casting");
      G.bossNext = t + 15000;
      return;
    }

    if (!G.bossCast && t >= G.bossNext) {
      /* 召仆权重翻倍：词魔本来就是「一边躲招一边清小怪」的关，别一轮轮空放 */
      var bag = ["haste", "blackout", "scramble", "summon", "summon", "ink"];
      G.bossCast = { id: bag[Math.floor(Math.random() * bag.length)], at: t + 1300 };
      b.el.classList.add("casting");
      sfx.err();
      skillFlash(BOSS_MOVE[G.bossCast.id].line.replace("词魔 · ", "词魔蓄势 · "));
    }
  }

  function castBossMove(id) {
    var now = performance.now();

    if (id === "haste") {
      G.rageUntil = now + 5000;
      skillFlash(BOSS_MOVE.haste.line);

    } else if (id === "blackout") {
      G.blackoutUntil = now + 3500;
      skillFlash(BOSS_MOVE.blackout.line);
      G.enemies.forEach(function (x) {
        if (!x.dead) paintEnemyLabel(x);
      });

    } else if (id === "scramble") {
      if (G.locked) { unlock(); G.typed = ""; paintTyping(); }
      skillFlash(BOSS_MOVE.scramble.line);

    } else if (id === "ink") {
      /* 挑最靠下的两张（正压着你、最该被处理的那两张），遮 4 秒释义。
         遮的同时给倒计时，玩家知道还剩几秒，不会误以为卡死。 */
      var pool = G.enemies.filter(function (x) { return !x.dead && !x.form; });
      pool.sort(function (a, b) { return b.y - a.y; });
      var hit = pool.slice(0, 2);
      hit.forEach(function (x) {
        x.inkUntil = now + 4000;
        paintEnemyLabel(x);
      });
      skillFlash(BOSS_MOVE.ink.line + " · 4 秒");

    } else {
      bossSwarm("放招");
    }
    updateHud();
  }

  /* 词魔召小怪：一次三只，血量按普通词 55%、略快一点，打掉额外回 6 充能。
     随机放招和两条血线都走这里，提示语按 reason 换。 */
  var MINION_HP_MUL = 0.55;
  var MINION_ENERGY = 6;
  function bossSwarm(reason) {
    var used = {};
    G.enemies.forEach(function (x) { used[x.word] = 1; });
    for (var i = 0; i < 3; i++) {
      var w = pickWord(used);
      used[w.w] = 1;
      G.pending.push({ kind: "normal", w: w.w, m: w.m, p: w.p, ipa: w.ipa, minion: true });
    }
    G.spawnTimer = Math.min(G.spawnTimer, 220);
    skillFlash("词魔 · " + reason + " · 唤出 3 只小怪");
    if (G.boss && !G.boss.dead) {
      G.boss.el.classList.remove("casting");
      G.boss.el.classList.add("summoned");
      setTimeout(function () {
        if (G.boss && G.boss.el) G.boss.el.classList.remove("summoned");
      }, 900);
    }
  }

  /* ---------------- 纵向分离 ----------------
     横向有交叠的两张卡，上面的那张永远被顶在下面那张的头顶之上。
     速度差追尾、铁锚推回、混合宽度，全在这一处兜住，物理上不会叠。 */
  function separateEnemies() {
    if (G.enemies.length < 2) return;
    var list = G.enemies.slice().sort(function (a, b) { return a.y - b.y; });
    for (var i = list.length - 2; i >= 0; i--) {
      var a = list[i];
      if (a.dead) continue;
      var aw = a.w || 150, ah = a.h || ENEMY_H;
      for (var j = i + 1; j < list.length; j++) {
        var b = list[j];
        if (b.dead) continue;
        var bw = b.w || 150;
        /* 横向投影各收 4px，贴边不算交叠 */
        if (a.x + 4 >= b.x + bw - 4 || b.x + 4 >= a.x + aw - 4) continue;
        var limit = b.y - ah - 6;
        if (a.y > limit) {
          a.y = limit;
          a.el.style.transform = "translate3d(" + a.x + "px," + a.y + "px,0)";
        }
        break;   /* 最近的一张就是最紧的约束 */
      }
    }
  }

  /* ---------------- 主循环 ---------------- */

  function loop(t) {
    if (!G.running) return;

    if (G.freeze && t < G.freeze) {
      G.lastT = t;
      G.raf = requestAnimationFrame(loop);
      return;
    }
    if (G.freeze) { G.freeze = 0; G.lastT = t; }

    var dt = G.lastT ? Math.min(64, t - G.lastT) : 16;
    G.lastT = t;

    G.spawnTimer -= dt;
    if (G.spawnTimer <= 0) {
      /* 巢尾收束：蛋已经用光、场上只剩一个词、而且玩家确实踩碎过蛋，
         这时不再往场上补新的刷新（详见 nestTailClosed）。已有敌人照常结算。 */
      if (nestTailClosed()) {
        trimNestQueue();
        /* 已承诺（已孵出）的词还得上场：队列里还有就把下一次检查拉到 400ms，
           否则彻底停表。这里曾写成一律 60000，导致「场上 0 词 + 队列压着 2 个已孵出」
           直接卡死（探针 60 秒 en0/pend2），不要退回去。 */
        G.spawnTimer = G.pending.length ? 400 : 60000;
      } else {
        spawn();
        G.spawnTimer = G.spawnGap;
      }
    }

    bossTick(t);
    var spdMul = (G.rageUntil && t < G.rageUntil) ? 1.55 : 1;
    if (G.curse === "heavy") spdMul *= 1.25;
    if (G.slowUntil && t < G.slowUntil) spdMul *= (G.slowMul || 1);   /* 缓流 / 凝时 */

    for (var i = G.enemies.length - 1; i >= 0; i--) {
      var e = G.enemies[i];
      e.y += e.speed * spdMul * dt / 1000;
      e.el.style.transform = "translate3d(" + e.x + "px," + e.y + "px,0)";

      var rev = e.y + (e.h || ENEMY_H) / 2 >= G.fieldH / 2;
      if (rev !== e.revealed) {
        e.revealed = rev;
        e.el.classList.toggle("revealed", rev);
        paintEnemyLabel(e);
        if (G.locked === e) paintTyping();
      }

      /* 再生：出生满 6 秒还没被打死，回满一次（普通卡也可见血条，所以看得见它回满） */
      if (e.mod === "regen" && !e.regenDone && e.hp < e.maxHp && t - e.bornAt >= 6000) {
        e.regenDone = true;
        e.hp = e.maxHp;
        if (e.hpFill) e.hpFill.style.width = "100%";
        e.el.classList.remove("regen-pulse");
        void e.el.offsetWidth;
        e.el.classList.add("regen-pulse");
        e.el.classList.add("regen-done");
        floatText(e, "回满", "#86efac", 40, 18);
      }

      /* 墨渍：每秒刷一次剩余秒数，到期把释义还原 */
      if (e.inkUntil) {
        if (t >= e.inkUntil) {
          e.inkUntil = 0;
          paintEnemyLabel(e);
        } else if (e.inkTEl) {
          var leftS = Math.max(1, Math.ceil((e.inkUntil - t) / 1000));
          if (e.inkTEl.textContent !== leftS + "s") e.inkTEl.textContent = leftS + "s";
        }
      }

      /* 孵化巢：出过第一只词才开始计时，到点就孵。孵出来的词进 pending，
         照样得清完才能出房间 */
      if (G.nest) {
        if (G.nest.armed && G.nest.eggs > 0 && t >= G.nest.nextAt) {
          G.nest.nextAt = t + NEST_GAP;
          hatchNest();
        }
        paintNestTick(t);
      }

      /* 用卡片真实高度判定：两行释义的卡比 ENEMY_H 高，按 88 算会「还没碰到底就判漏」。
         fieldH 兜底：手机软键盘/地址栏变化会把战场量矮，这时不判漏，否则整场瞬间漏光。 */
      var eh = e.h || ENEMY_H;
      if (G.fieldH > eh * 1.05 && e.y + eh >= G.fieldH) { leak(e); if (!G.running) return; }
    }

    separateEnemies();

    if (G.running && !G.endless && !G.pending.length && !G.enemies.length) {
      roomWon();
      return;
    }

    G.raf = requestAnimationFrame(loop);
  }

  /* ---------------- 输入 ---------------- */

  function paintTyping() {
    var e = G.locked;
    if (!e) {
      tbText.textContent = isTouch ? "点首字母锁定目标" : "敲首字母锁定目标";
      typebar.classList.remove("is-active");
      updateKeyHint();
      return;
    }
    var typed = G.typed;
    var rest = e.revealed ? e.word.slice(typed.length) : "";

    e.slots.innerHTML = '<span class="t"></span><span class="r"></span>';
    e.slots.children[0].textContent = typed;
    e.slots.children[1].textContent = rest;

    tbText.innerHTML = '<span class="t"></span><span class="r"></span>';
    tbText.children[0].textContent = typed;
    if (rest) tbText.children[1].textContent = rest;
    else tbText.children[1].textContent = e.revealed ? "" : "…";
    typebar.classList.add("is-active");
    typebar.classList.remove("is-error");
    updateKeyHint();
  }

  function lock(e) {
    if (G.locked !== e) G.energyCredit = 0;
    G.locked = e;
    G.errInWord = false;
    e.el.classList.add("locked");
    e.lockAt = performance.now();
  }

  function unlock() {
    if (G.locked) G.locked.el.classList.remove("locked");
    G.locked = null;
    G.typed = "";
    G.energyCredit = 0;
  }

  /* 判断「这个单词会不会」不看漏没漏，而看你自己打错了多少次：
     同一个词在一次遭遇里错到第 4 次（超过 3 次）才算不会，
     这时才记漏、进结算回顾、进错词本；错 1~3 次最后打对了就不记。 */
  var TYPO_LIMIT = 4;
  function noteTypo(e) {
    if (!e || !e.word || e.dead) return;
    var base = e.form ? e.form.base : e.word;
    var c = card(base);
    c.miss = (c.miss | 0) + 1;
    e.misTypo = (e.misTypo | 0) + 1;
    if (e.misTypo < TYPO_LIMIT || e.missBad) { save(); return; }
    e.missBad = true;
    review(base, false);
    if (!RUN.missed.some(function (x) { return x.w === e.word; })) {
      RUN.missed.push({
        w: e.word, m: e.meaning, p: e.pos, ipa: e.ipa,
        form: e.form ? (FORM_LABEL[e.form.type] || "变形") : "",
        type: e.form ? e.form.type : "",
        base: e.form ? e.form.base : ""
      });
    }
    /* 战斗里不弹「记进错词本」的提示：打词打到一半被一行字盖住最烦。
       先攒着，回到地图/首页再提一句。 */
    bookPendingPush(e.word);
    save();
  }

  function mistake() {
    G.errInWord = true;
    /* 变形题拼错，先给原词记一次失误，出去会进漏词复习。
       首字母就敲错时还没锁定目标，那就记到最靠下的那张变形卡上
       （变形房里场上只有变形卡，不会认错人）。 */
    var bad = G.locked;
    if (!bad || !bad.form) {
      bad = null;
      G.enemies.forEach(function (x) {
        if (x.dead || !x.form) return;
        if (!bad || x.y > bad.y) bad = x;
      });
    }
    if (bad && bad.form && !bad.errMarked) {
      bad.errMarked = true;
      review(bad.form.base, false);
      /* 变形题拼错也要进结算回顾和重考名单；记录答案 w 和 form 类型，
         下一关才能重新考同一个变形，而不是退回原形。 */
      if (!RUN.missed.some(function (x) { return x.w === bad.word; })) {
        RUN.missed.push({
          w: bad.word, m: bad.meaning, p: bad.pos, ipa: bad.ipa,
          form: FORM_LABEL[bad.form.type] || "变形",
          type: bad.form.type, base: bad.form.base
        });
      }
    }

    /* 普通卡拼错：已经锁定就是那张；没锁定但场上只剩一张普通卡也能确定是谁。
       还有多张又没锁定就不记——宁可少记，也别把账记到别人头上。 */
    var solo = null;
    if (G.locked && !G.locked.form) solo = G.locked;
    else {
      var alive = [];
      G.enemies.forEach(function (x) { if (!x.dead && !x.form) alive.push(x); });
      if (alive.length === 1) solo = alive[0];
    }
    if (solo && solo.word) {
      /* 打错一次不再当场算「不会」。先只计数：同一个词在一次遭遇里
         错到第 4 次（超过 3 次）才 review(false)、进结算回顾和错词本；
         错 1~3 次但最后打对了，就按「会」处理，不给它记漏。 */
      noteTypo(solo);
    }

    sfx.err();
    if (!hasRelic("echo")) {
      if (G.combo) comboBroken(G.combo);
      G.combo = 0;
    }
    paintCombo();
    typebar.classList.add("is-error");
    var e = G.locked;
    if (e) {
      e.el.classList.remove("err");
      void e.el.offsetWidth;
      e.el.classList.add("err");
    }
    setTimeout(function () {
      typebar.classList.remove("is-error");
      if (e) e.el.classList.remove("err");
    }, 340);
  }

  function handleChar(ch) {
    if (!G.running) return;
    ch = String(ch).toLowerCase();
    if (!/^[a-z]$/.test(ch)) return;
    G.inputs = (G.inputs || 0) + 1;   /* 孵化巢用：「首枚孵化前敲了几次」 */

    var next = (G.locked ? G.typed : "") + ch;
    var cands = G.enemies.filter(function (e) {
      return e.word.lastIndexOf(next, 0) === 0;
    });
    if (!cands.length) { mistake(); return; }

    var target;
    if (G.locked && cands.indexOf(G.locked) >= 0) {
      target = G.locked;
    } else {
      cands.sort(function (a, b) { return b.y - a.y; });
      target = cands[0];
      if (G.locked) G.locked.el.classList.remove("locked");
      lock(target);
    }

    /* 护甲：第一下敲对只是把护甲敲开，这一下不推进拼写。
       反馈必须给足 —— 否则玩家会以为键盘卡了，直接放弃这个词。 */
    if (target.mod === "armored" && !target.armorBroken && G.typed === "") {
      target.armorBroken = true;
      gainEnergy(2);                  /* 破甲也算敲对一下，别让人白敲 */
      sfx.hit();
      target.el.classList.remove("armor-break");
      void target.el.offsetWidth;
      target.el.classList.add("armor-break");
      target.el.classList.add("armor-broken");
      sparks(target, "#cbd5e1");
      floatText(target, "护甲碎了", "#cbd5e1", 12, 26);
      paintEnemyLabel(target);
      paintTyping();
      return;
    }

    G.typed = next;
    /* 同一个前缀只计一次能量：退格再敲回来不再重复加分。 */
    if (G.typed.length > (G.energyCredit || 0)) {
      gainEnergy(2);
      G.energyCredit = G.typed.length;
    }
    sfx.key(ch);
    paintTyping();
    if (G.typed === target.word) strike(target);
  }

  /* 退格：只往回吞一个已敲对的字母，不扣血、不算错、不动能量。
     物理键和屏幕按钮必须走同一条路，不然两边手感会分叉。 */
  function backspace() {
    if (!G.running) return false;
    if (!G.locked || !G.typed) return false;
    G.typed = G.typed.slice(0, -1);
    paintTyping();
    return true;
  }

  /* ---------------- 判定 ---------------- */

  function strike(e) {
    if (e.dead) return;

    var dmg = damageFor(e.word, e.kind);
    /* 引力井的连打窗口：按磁引标出的顺序接着打，伤害额外加成。
       窗口外、或者不是那几张被标记的卡，一点都不给。 */
    if (RUN.magnetUntil && performance.now() < RUN.magnetUntil && e.magnetOrder) {
      dmg = Math.round(dmg * (RUN.magnetLv === 2 ? 1.3 : 1.15));
    }
    e.lastDmg = dmg;
    e.hp -= dmg;

    /* 词魔血线：跌到 2/3、1/3 各唤一波小怪，血越薄场上越热闹 */
    if (e.kind === "demon" && e.hp > 0) {
      var pct = e.hp / e.maxHp;
      if (!e.swarm66 && pct <= 0.66) { e.swarm66 = 1; bossSwarm("血跌到 2/3"); }
      else if (!e.swarm33 && pct <= 0.33) { e.swarm33 = 1; bossSwarm("血跌破 1/3"); }
    }

    RUN.kills++;
    G.combo++;
    RUN.maxCombo = Math.max(RUN.maxCombo, G.combo);
    store.stats.kills++;
    todayRoll().kills++;
    if (store.stats.kills === 1) checkAchievements({});   /* 首杀当场就弹 */
    gainEnergy(12);
    if (!G.errInWord) gainEnergy(8);   /* 整词零失误 */
    if (e.minion) gainEnergy(MINION_ENERGY);   /* 打掉词魔的小怪，额外回充能 */

    /* 护盾：每 6 连击叠一层，最多 3 层 */
    if (hasRelic("shield") && G.combo % 6 === 0 && RUN.shield < 3) {
      RUN.shield++;
      sfx.shield();
      updateShield();
    }

    var bonus = Math.round((Math.max(0, G.fieldH - e.y) / Math.max(1, G.fieldH)) * 60);
    var gain = Math.round((dmg * 3 + bonus) * comboMul());
    RUN.score += gain;
    store.stats.best = Math.max(store.stats.best, RUN.score);
    gainGold(1);
    bumpScore();
    paintCombo();

    /* 打错到 4 次时已经当场判过「不会」并记漏，这里别再按打对记一次 */
    if (!e.missBad) review(e.form ? e.form.base : e.word, true);
    speak(e.word, "kill");
    e.spoke = true;          /* 这个词已经读过，kill 里不再重复念 */
    noteRecent(e.word);
    RUN.times.push(performance.now() - (e.lockAt || e.bornAt));

    if (e.kind !== "normal") floatText(e, "-" + dmg, "#5eead4", 8, 34);

    /* 整词一口气打完（中间没错过）才给金环。不按「每个词都给」，
       因为大多数词本来就是一次打完的，每次都闪等于没闪。
       门槛放在长词（≥8 字母）和非普通怪身上。 */
    if (!G.errInWord && (e.word.length >= 8 || e.kind !== "normal")) {
      perfectRing(e);
      e.el.classList.remove("happy");
      void e.el.offsetWidth;
      e.el.classList.add("happy");
    }

    if (e.hp > 0) {
      hitstop(45);
      sfx.hit();
      e.hpFill.style.width = Math.max(0, (e.hp / e.maxHp) * 100) + "%";
      e.el.classList.remove("hurt");
      void e.el.offsetWidth;
      e.el.classList.add("hurt");
      unlock();
      reroll(e);
      paintTyping();
      updateHud();
      return;
    }

    kill(e, gain);
  }

  function reroll(e) {
    var used = {};
    G.enemies.forEach(function (x) { used[x.word] = 1; });
    used[e.word] = 1;

    var item;
    if (!G.endless && RUN.dg) {
      var pool = RUN.dg.group.filter(function (x) { return !used[x.w]; });
      item = pool.length ? pool[Math.floor(Math.random() * pool.length)] : pickWord(used);
    } else {
      item = pickWord(used);
    }

    e.word = item.w;
    e.meaning = item.m;
    e.pos = item.p;
    e.ipa = item.ipa || "";
    /* 换词了：打错计数、判不会标记、错词标记全部归零，不能让上一个词的账算到新词头上 */
    e.misTypo = 0;
    e.missBad = false;
    e.errMarked = false;
    e.missMarked = false;
    e.spoke = false;         /* 换词了，下次打中要重新念 */
    e.slots.innerHTML = "";
    applyMonsterSkin(e.el, e.word, e.kind, e.mod);
    paintEnemyLabel(e);
  }

  function kill(e, gain, viaSplash) {
    e.dead = true;
    var idx = G.enemies.indexOf(e);
    if (idx >= 0) G.enemies.splice(idx, 1);

    /* 间接击杀（溅射 / 爆裂 / 雷殛 / 收割）不走 strike，以前就一声不吭。
       这里补一次发音；打字打死的已经在 strike 里念过，靠 spoke 标记跳过。
       技能一发带走一串时标成 aoe，进合并窗口只念一句。 */
    if (!e.spoke && e.word) {
      e.spoke = true;
      speak(e.word, (performance.now() - (G.castAt || 0) < 500) ? "aoe" : "indirect");
      noteRecent(e.word);
    }

    sfx.kill(G.combo);
    if (gain) floatText(e, "+" + gain, "#8b7cf6");
    sparks(e, "#8b7cf6");
    letterBurst(e);
    wordPop(e, gain);
    /* 顿帧按「打多重」分档，别一律 80ms：
       普通词 80ms、精英 110ms、守卫/Boss 130ms、词魔 140ms。 */
    hitstop(e.kind === "demon" ? 140
      : (e.kind === "boss" || e.kind === "guard") ? 130
      : e.kind === "elite" ? 110 : 80);
    if (e.kind === "demon" || e.kind === "boss") quake(2);
    else if (e.kind === "elite" || e.kind === "guard") quake(1);

    if (e.kind === "elite") gainGold(4);
    if (e.kind === "guard") gainGold(6);
    if (e.kind === "demon") { gainGold(14); RUN.score += 300; paintSkillBtn(); }

    /* 词条奖励 */
    if (e.mod === "swift") gainGold(3);
    if (e.mod === "veiled") RUN.score += 6;
    if (e.mod === "volatile") RUN.score += 8;
    if (e.mod === "armored") RUN.score += 4;    /* 多敲了一下首字母，补回来 */
    if (e.mod === "regen") gainGold(3);
    crackNest(e);    /* 巢房里，打倒一个词就踩碎一枚蛋 */
    if (hasRelic("rebate")) RUN.gold += 1;
    if (RUN.goldKill) gainGold(RUN.goldKill);   /* 点石：每击毁一个词额外进账 */
    /* 吮血：每 3 个词回一格 */
    if (hasBoon("leech")) {
      RUN.boonKills = (RUN.boonKills || 0) + 1;
      if (RUN.boonKills % 3 === 0 && RUN.hp < RUN.maxHp) {
        RUN.hp++;
        updateHud();
      }
    }
    if (hasRelic("vamp") && RUN.hp < RUN.maxHp) {
      RUN.hp++;
      updateHud();
    }

    /* 溅射：离被击毁的词最近的敌人再挨一次同样大的伤害。
       被溅射炸死的不再触发下一次溅射——不然一个接一个连环爆，
       一瞬间全场清空，比技能还夸张。 */
    if (hasRelic("splash") && !viaSplash) {
      var other = null, near = -1;
      G.enemies.forEach(function (x) {
        if (x.dead) return;
        var dd = Math.abs(x.y - e.y);
        if (near < 0 || dd < near) { near = dd; other = x; }
      });
      if (other) {
        var base = e.lastDmg || damageFor(e.word, e.kind);
        var sp = Math.max(1, base);
        other.hp -= sp;
        other.lastDmg = sp;
        if (other.hpFill) other.hpFill.style.width = Math.max(0, (other.hp / other.maxHp) * 100) + "%";
        floatText(other, "-" + sp, "#c4bbff", 44, 16);
        if (other.hp <= 0) kill(other, 0, true);
      }
    }

    e.el.classList.add("dying");
    e.el.style.setProperty("--dx", "0px");
    e.el.style.setProperty("--dy", "-26px");
    setTimeout(function () { e.el.remove(); }, 300);

    unlock();
    paintTyping();
    updateHud();
  }

  function leak(e) {
    if (e.dead) return;
    e.dead = true;

    var idx = G.enemies.indexOf(e);
    if (idx >= 0) G.enemies.splice(idx, 1);

    /* 护盾先顶：有护盾就不掉血（遗物和技能给的盾都算） */
    var blocked = RUN.shield > 0;
    if (blocked) {
      RUN.shield--;
      updateShield();
    } else {
      RUN.hp--;
    }

    /* 易爆词：漏了再补一刀 */
    if (e.mod === "volatile" && !blocked) {
      RUN.hp--;
      floatText(e, "-2 血", "#ff8fa3", 14, 40);
    }

    /* 薄冰诅咒：这一场每个漏词都算两格 */
    if (G.curse === "brittle" && !blocked) {
      RUN.hp--;
      floatText(e, "-2 血", "#ff8fa3", 14, 58);
    }

    RUN.leaked++;
    if (G.combo) comboBroken(G.combo);
    G.combo = 0;
    store.stats.leaked++;
    /* 已经是「打错 4 次」判过的词，漏了不再记第二次 */
    if (!e.missBad) review(e.form ? e.form.base : e.word, false);
    /* 漏掉的词也念一遍：卡已经掉了，这是玩家唯一还能听到正确答案的机会 */
    if (!e.spoke) {
      e.spoke = true;
      speak(e.form ? e.form.base : e.word, "leak");
      noteRecent(e.form ? e.form.base : e.word);
    }
    RUN.leaks.push({
      w: e.word,
      m: e.meaning, p: e.pos, ipa: e.ipa,
      form: e.form ? FORM_LABEL[e.form.type] : "",
      type: e.form ? e.form.type : "",
      base: e.form ? e.form.base : ""
    });

    /* 漏掉的词回队列补打一遍。一关只有 4 个词，最后一个也被漏掉时
       enemies 和 pending 同时空，战斗会毫无预告地当场结束（血还剩一半
       也没用），玩起来像卡死了。补打之后：漏词只扣血，清场仍要靠打死。
       同一个词只补一次，二次再漏就真放它走，避免血厚时无限循环。 */
    if (!G.endless && !e.again) {
      G.pending.push({
        kind: e.kind,
        w: e.word, m: e.meaning, p: e.pos, ipa: e.ipa,
        form: e.form || null,
        mod: e.mod || null,
        twinMade: true,
        again: true
      });
      G.spawnTimer = Math.min(G.spawnTimer, 700);   /* 别让人干等 */
    }

    if (blocked) {
      sfx.shieldBreak();
      floatText(e, "护盾挡下", "#74e8d6", 14, 18);
    } else {
      sfx.leak();
      flashDamage();
      quake(1);   /* 漏词是真正该震的：掉了血、断了连击，得有点分量 */
    }
    paintCombo();

    /* 铁锚：漏词把全场敌人推回去一截 */
    if (hasRelic("anchor")) {
      G.enemies.forEach(function (x) {
        if (x.dead) return;
        x.y = Math.max(-ENEMY_H * 0.5, x.y - 140);
        x.el.style.transform = "translate3d(" + x.x + "px," + x.y + "px,0)";
      });
      separateEnemies();
    }

    /* 爆裂：漏词反而炸全场 */
    if (hasRelic("bomb")) {
      G.enemies.slice().forEach(function (x) {
        if (x.dead) return;
        var dm = x.kind === "normal" ? x.hp : 20;
        x.hp -= dm;
        x.lastDmg = dm;
        if (x.hpFill) x.hpFill.style.width = Math.max(0, (x.hp / x.maxHp) * 100) + "%";
        floatText(x, "-" + dm, "#f5cf7a", 44, 16);
        if (x.hp <= 0) kill(x, 0);
      });
    }

    e.el.classList.add("leak");
    e.el.style.setProperty("--dy", "26px");
    setTimeout(function () { e.el.remove(); }, 420);

    if (G.locked === e) { unlock(); paintTyping(); }
    updateHud();

    if (RUN.hp <= 0) { loseLevel(); return; }
    if (!G.endless && !G.pending.length && !G.enemies.length) roomWon();
  }

  /* ---------------- 特效 ---------------- */

  function hitstop(ms) {
    G.freeze = Math.max(G.freeze, performance.now() + ms);
  }

  /* 震屏不再每杀一个词都来一下。
     资料里那句说得很直白：什么都被震，三分钟后玩家就自动过滤掉了。
     普通词交给卡片自己的挤压和字母碎片，震屏留给精英以上、漏词和 Boss。 */
  function quake(power) {
    var cls = power >= 2 ? "quake-2" : "quake";
    field.classList.remove("quake", "quake-2");
    void field.offsetWidth;
    field.classList.add(cls);
    setTimeout(function () { field.classList.remove(cls); }, power >= 2 ? 320 : 200);
  }

  function wordPop(e, gain) {
    var d = document.createElement("div");
    d.className = "wordpop";
    d.innerHTML = "<b></b><i></i><span></span>";
    d.children[0].textContent = e.word;
    d.children[1].textContent = e.ipa ? "/" + e.ipa + "/" : "";
    d.children[2].textContent = gain ? "+" + gain : "";
    d.style.left = (e.x + (e.el.offsetWidth || 172) / 2) + "px";
    d.style.top = (e.y + 40) + "px";
    field.appendChild(d);
    setTimeout(function () { d.remove(); }, 640);
  }

  function paintCombo() {
    var c = $("hudCombo");
    if (G.combo >= 2) {
      c.textContent = "×" + G.combo;
      c.classList.add("on");
      /* 阈值按真实上限定：一场只有 4 个词，4 连就是「整房零失误」。
         以前的 hot=5 / blaze=10 在这个结构里永远亮不起来。 */
      c.classList.toggle("hot", G.combo >= 3);
      c.classList.toggle("blaze", G.combo >= 4);
      c.classList.remove("pop");
      void c.offsetWidth;
      c.classList.add("pop");
    } else {
      c.textContent = "";
      c.classList.remove("on", "hot", "blaze", "pop");
    }

    /* 词潮 Fever：2 连起潮、3 连涨潮、4 连满潮。
       只加表现不加数值 —— 金币和伤害乘区留到数值步骤统一调，
       免得这一步动到每日挑战的公平性。 */
    var lvl = G.combo >= 4 ? 3 : G.combo >= 3 ? 2 : G.combo >= 2 ? 1 : 0;
    field.classList.toggle("fever", lvl > 0);
    field.setAttribute("data-fever", String(lvl));
  }

  function bumpScore() {
    var s = $("hudScore");
    s.classList.remove("bump");
    void s.offsetWidth;
    s.classList.add("bump");
  }

  function flashDamage() {
    var v = $("vignette");
    v.classList.remove("flash");
    void v.offsetWidth;
    v.classList.add("flash");
    var h = $("hearts");
    h.classList.remove("hit");
    void h.offsetWidth;
    h.classList.add("hit");
  }

  function floatText(e, text, color, dx, dy) {
    var f = document.createElement("div");
    f.className = "float";
    f.textContent = text;
    f.style.color = color;
    f.style.left = (e.x + (dx === undefined ? 46 : dx)) + "px";
    f.style.top = (e.y + (dy === undefined ? 10 : dy)) + "px";
    field.appendChild(f);
    setTimeout(function () { f.remove(); }, 720);
  }

  function sparks(e, color) {
    var cx = e.x + 76, cy = e.y + 30;
    for (var i = 0; i < 7; i++) {
      var s = document.createElement("span");
      s.className = "spark";
      var a = (Math.PI * 2 * i) / 7 + Math.random() * 0.6;
      var d = 34 + Math.random() * 46;
      s.style.left = cx + "px";
      s.style.top = cy + "px";
      s.style.background = color;
      s.style.setProperty("--dx", Math.cos(a) * d + "px");
      s.style.setProperty("--dy", Math.sin(a) * d + "px");
      field.appendChild(s);
      (function (n) { setTimeout(function () { n.remove(); }, 600); })(s);
    }
  }

  /* 击毁时把单词拆成字母炸开。
     不只是好看：每个字母带着自己的形状往外飞一圈，比整词整体消失更容易留下拼写印象。
     起步时按单词原有顺序横排（读起来还是那个词），然后各自向上炸开——
     所有字母从同一个点喷出来的话，12 个字母会糊成一坨，什么也读不出来。
     碎片用怪兽自己的实色 --mz-s，跟卡片配色串在一起，不会像一堆外挂元素。 */
  function letterBurst(e) {
    var w = (e.word || "").toUpperCase();
    if (!w) return;
    var cw = e.el.offsetWidth || 150;
    var ch = e.el.offsetHeight || ENEMY_H;
    var cx = e.x + cw / 2;
    var n = w.length;
    var tone = e.el.style.getPropertyValue("--mz-s") || "#c4bbff";
    var step = Math.min(13, Math.max(8, (cw - 30) / Math.max(1, n)));
    var mid = (n - 1) / 2;

    /* 从卡片「下沿」起爆，往下方空地里散开；下方被战线挡住了就从卡片上沿往上散。
       起点放在卡片内部的话，字母会压在中文释义上，一片糊。 */
    var below = (e.y + ch) < (G.fieldH - 78);
    var cy = e.y + (below ? ch - 8 : 10);
    var dirY = below ? 1 : -1;

    for (var i = 0; i < n; i++) {
      var s = document.createElement("span");
      s.className = "frag";
      s.textContent = w.charAt(i);
      s.style.left = (cx + (i - mid) * step) + "px";
      s.style.top = cy + "px";
      s.style.color = tone;
      /* 沿单词的横向排布往两边散开，纵向统一朝有空间的一侧 */
      s.style.setProperty("--dx", ((i - mid) * (11 + Math.random() * 9)).toFixed(2) + "px");
      s.style.setProperty("--dy", (dirY * (20 + Math.random() * 22)).toFixed(2) + "px");
      s.style.setProperty("--rot", ((Math.random() - .5) * 30 + (i - mid) * 5).toFixed(1) + "deg");
      s.style.animationDelay = (Math.abs(i - mid) * 18) + "ms";   /* 从中间向两端依次炸 */
      field.appendChild(s);
      (function (node) { setTimeout(function () { node.remove(); }, 820); })(s);
    }
  }

  /* 整词零失误才有的金环，替卡片闪一下 */
  function perfectRing(e) {
    var r = document.createElement("span");
    r.className = "perfect-ring";
    var cw = e.el.offsetWidth || 150;
    var ch = e.el.offsetHeight || ENEMY_H;
    r.style.left = (e.x + cw / 2) + "px";
    r.style.top = (e.y + ch / 2) + "px";
    r.style.width = cw + "px";
    r.style.height = ch + "px";
    field.appendChild(r);
    setTimeout(function () { r.remove(); }, 520);
  }

  /* 连击断掉也要给个明确的句号，否则玩家只会觉得「数字怎么突然没了」 */
  function comboBroken(prev) {
    if (prev < 3) return;
    var el = document.createElement("div");
    el.className = "combo-break";
    el.textContent = "×" + prev + " 断了";
    field.appendChild(el);
    setTimeout(function () { el.remove(); }, 900);
  }

  /* 技能通用的一击：扣血、飘字、血条、死亡结算都走同一条路，
     免得每个技能各写一份、以后改平衡要改四处。 */
  function hitEnemy(x, dmg, color) {
    if (!x || x.dead) return false;
    x.hp -= dmg;
    x.lastDmg = dmg;
    if (x.hpFill) x.hpFill.style.width = Math.max(0, (x.hp / x.maxHp) * 100) + "%";
    floatText(x, "-" + dmg, color || "#5eead4", 44, 16);
    if (x.hp <= 0) { kill(x, 0); return true; }
    x.el.classList.remove("hurt");
    void x.el.offsetWidth;
    x.el.classList.add("hurt");
    return false;
  }

  /* 首字母高亮：给场上所有卡挂个类，到点统一撤掉 */
  function litAll(ms) {
    G.enemies.forEach(function (x) { if (!x.dead) x.el.classList.add("lit"); });
    clearTimeout(litAll.h);
    litAll.h = setTimeout(function () {
      G.enemies.forEach(function (x) { if (x.el) x.el.classList.remove("lit"); });
    }, ms);
  }

  /* ---------------- HUD ---------------- */

  function updateHud() {
    $("hudScore").textContent = RUN.score;

    var hearts = $("hearts");
    var n = Math.max(1, RUN.maxHp);
    if (hearts.children.length !== n) {
      hearts.innerHTML = "";
      for (var i = 0; i < n; i++) {
        var s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        s.setAttribute("viewBox", "0 0 24 24");
        s.setAttribute("class", "heart");
        s.innerHTML = '<path d="M12 20.5S4.5 15.6 3 10.8A4.8 4.8 0 0 1 12 8a4.8 4.8 0 0 1 9 2.8c-1.5 4.8-9 9.7-9 9.7z" fill="currentColor"/>';
        hearts.appendChild(s);
      }
    }
    Array.prototype.forEach.call(hearts.children, function (el, i) {
      el.classList.toggle("off", i >= RUN.hp);
    });
    hearts.classList.toggle("low", RUN.hp <= Math.max(1, Math.floor(RUN.maxHp * 0.3)));

    $("hudGold").textContent = RUN.gold;
    updateShield();
  }

  function updateShield() {
    var el = $("hudShield");
    if (!el) return;
    var on = RUN.shield > 0;
    el.hidden = !on;
    el.classList.toggle("has", on && RUN.shield > 0);
    el.querySelector("b").textContent = RUN.shield;
  }

  function renderRelicBar(el, withHint) {
    if (!el) return;
    el.innerHTML = "";
    if (!RUN.relics.length) {
      if (withHint) el.innerHTML = '<span class="hint-empty">还没有遗物</span>';
      return;
    }
    RUN.relics.forEach(function (id) {
      var r = relicById(id);
      if (!r) return;
      var d = document.createElement("span");
      d.className = "relic-dot kind-" + (r.kind || "dmg") + (r.rare ? " rare" : "");
      if (r.fused) d.className += " fused";
      if (RUN.carried === id) {
        d.className += " carried";
        d.title = r.name + "（上一关带来的）：" + r.desc;
      } else {
        d.title = r.name + "：" + r.desc;
      }
      d.textContent = r.icon;
      el.appendChild(d);
    });
  }

  /* ---------------- 遗物一览 ----------------
     点地图底部的遗物条就能看：每件叫什么、什么类型、具体在干什么。
     战斗中打开会先把这一局暂停住，关掉再接着打。 */
  var relicPaused = false;

  function paintRelicSheet() {
    var list = $("rsList");
    if (!list) return;

    $("rsCount").textContent = RUN.relics.length + "/" + RUN.relicCap;
    var boonTxt = "";
    if ((RUN.boons || []).length) {
      boonTxt = " · 深层 " + RUN.boons.map(function (id) {
        var b = null;
        BOONS.forEach(function (x) { if (x.id === id) b = x; });
        return b ? b.name : id;
      }).join("、");
    }

    $("rsSub").textContent = RUN.relics.length
      ? (RUN.mode === "endless"
          ? "深渊里攒下的，每一件都在生效" + boonTxt
          : "第 " + RUN.level + " 关带着的 · 通关只能带一件去下一关")
      : "空的 —— 宝库、事件、商人那里都能拿到";

    list.innerHTML = "";

    if (!RUN.relics.length) {
      var empty = document.createElement("p");
      empty.className = "rs-empty";
      empty.textContent = "这一关还没有遗物。打赢战斗房间、进宝库、碰商人，都有机会拿到。";
      list.appendChild(empty);
      return;
    }

    RUN.relics.forEach(function (id) {
      var r = relicById(id);
      if (!r) return;

      var row = document.createElement("div");
      row.className = "rs-item kind-" + (r.kind || "dmg") + (r.rare ? " rare" : "");

      var ic = document.createElement("span");
      ic.className = "rs-icon";
      ic.textContent = r.icon;

      var body = document.createElement("div");
      body.className = "rs-body";

      var top = document.createElement("div");
      top.className = "rs-top";
      var nm = document.createElement("b");
      nm.textContent = r.name;
      var tag = document.createElement("span");
      tag.className = "rs-tag";
      tag.textContent = r.fused ? "熔炼" : (r.rare ? "稀有" : (RELIC_KIND[r.kind] || "遗物"));
      top.appendChild(nm);
      top.appendChild(tag);
      if (RUN.carried === id) {
        var carry = document.createElement("span");
        carry.className = "rs-carry";
        carry.textContent = "上一关带来";
        top.appendChild(carry);
      }

      var desc = document.createElement("p");
      desc.textContent = r.desc;

      body.appendChild(top);
      body.appendChild(desc);
      row.appendChild(ic);
      row.appendChild(body);
      list.appendChild(row);
    });
  }

  function openRelics() {
    var box = $("modalRelics");
    if (!box || !box.hidden) return;
    paintRelicSheet();
    box.hidden = false;
    relicPaused = pauseBattle();
  }

  function closeRelics() {
    var box = $("modalRelics");
    if (!box) return;
    box.hidden = true;
    if (relicPaused) {
      relicPaused = false;
      resumeBattle();
    }
  }

  /* ---------------- 主动技能 ---------------- */

  function gainEnergy(n) {
    if (!RUN.skill) return;
    if (hasBoon("surge")) n = n * 1.5;
    /* 词魔在场：所有充能 ×1.6。守关本来要敲的字母就多，
       这一档让技能在词魔战里滚得起来，不用攒一整场才放一次。 */
    if (G.boss && !G.boss.dead) n = n * 1.6;
    n = Math.round(n * 10) / 10;
    var before = RUN.energy;
    RUN.energy = Math.min(SKILL_ENERGY, RUN.energy + n);
    if (RUN.energy >= SKILL_ENERGY && before < SKILL_ENERGY) sfx.shield();
    paintSkillBtn();
  }

  function paintSkillBtn() {
    var dock = $("skillDock");
    if (!dock) return;
    var sk = RUN.skill ? skillById(RUN.skill) : null;
    if (!sk || !RUN.active) { dock.hidden = true; return; }
    dock.hidden = false;
    var lv = skillLv();
    $("skIcon").textContent = skIcon(sk, lv);
    $("skName").textContent = skTitle(sk, lv);
    var badge = $("skLv");
    if (badge) badge.hidden = lv !== 2;
    var bossOn = !!(G.boss && !G.boss.dead);
    $("skHint").textContent = bossOn
      ? "词魔战 · 充能 ×1.6"
      : (isTouch ? "点这里释放" : "Tab / 回车");
    dock.classList.toggle("boss-charge", bossOn);
    $("skFill").style.width = Math.min(100, RUN.energy) + "%";
    $("skillBtn").classList.toggle("ready", RUN.energy >= SKILL_ENERGY);
    dock.classList.toggle("is-up", lv === 2);
  }

  /* 地图底部那一行：写着这关带的技能和它到底在干什么，点开是完整说明书。
     战斗里不放这些字，只留图标 + 名字 + 充能条，免得挡住视线。 */
  function paintMapSkill() {
    var bar = $("btnSkillBook");
    if (!bar) return;
    var sk = RUN.skill ? skillById(RUN.skill) : null;
    if (!sk) { bar.hidden = true; return; }
    var lv = skillLv();
    bar.hidden = false;
    bar.classList.toggle("is-up", lv === 2);
    $("dgsIcon").textContent = skIcon(sk, lv);
    $("dgsName").textContent = skTitle(sk, lv);
    $("dgsDesc").textContent = skDesc(sk, lv);
    var b = $("dgsLv");
    if (b) b.hidden = lv !== 2;
  }

  /* 技能说明书：战斗中想看技能到底在干什么，点右上角那个「?」。
     和遗物面板一样，打开先把这一局暂停，关掉接着打。 */
  var skillPaused = false;

  function paintSkillSheet() {
    var sk = RUN.skill ? skillById(RUN.skill) : null;
    if (!sk) return;
    var lv = skillLv();
    $("msIcon").textContent = skIcon(sk, lv);
    $("msName").textContent = skTitle(sk, lv);
    $("msLv").textContent = lv === 2 ? "强化 Lv.2" : "Lv.1";
    $("msLv").classList.toggle("up", lv === 2);
    $("msDesc").textContent = skDesc(sk, lv);
    $("msNext").textContent = (lv === 2 || !sk.up)
      ? "已经是强化版了 —— 这一关不会再被顶掉"
      : "强化版「" + sk.up.name + "」：" + sk.up.desc + "（进宝库有机会刷出来）";
    $("msEnergy").textContent = Math.floor(Math.min(SKILL_ENERGY, RUN.energy)) + " / " + SKILL_ENERGY;
  }

  function openSkillSheet() {
    var box = $("modalSkill");
    if (!box || !box.hidden || !RUN.skill) return;
    paintSkillSheet();
    box.hidden = false;
    skillPaused = pauseBattle();
  }

  function closeSkillSheet() {
    var box = $("modalSkill");
    if (!box || box.hidden) return;
    box.hidden = true;
    if (skillPaused) {
      skillPaused = false;
      resumeBattle();
    }
  }

  function skillFlash(text) {
    var el = document.createElement("div");
    el.className = "skill-flash";
    el.textContent = text;
    field.appendChild(el);
    setTimeout(function () { el.remove(); }, 1000);
  }

  /* 把一个词从头到尾替你敲完（顿悟 / 洞见用） */
  function autoTypeWord(e) {
    if (!e || e.dead) return;
    if (G.locked !== e) {
      if (G.locked) G.locked.el.classList.remove("locked");
      G.typed = "";
      lock(e);
    }
    var rest = e.word.slice(G.typed.length);
    for (var i = 0; i < rest.length; i++) handleChar(rest.charAt(i));
  }

  function lowestAlive(skip) {
    var list = G.enemies.filter(function (x) { return !x.dead && x !== skip; });
    if (!list.length) return null;
    return list.sort(function (a, b) { return b.y - a.y; })[0];
  }

  /* 能量没满 / 暂时不能放的时候给个明确反应，别让人以为按键坏了 */
  function nudgeSkill() {
    var btn = $("skillBtn");
    if (!btn) return false;
    btn.classList.remove("not-ready");
    void btn.offsetWidth;
    btn.classList.add("not-ready");
    clearTimeout(nudgeSkill.t);
    nudgeSkill.t = setTimeout(function () { btn.classList.remove("not-ready"); }, 620);

    var hint = $("skHint");
    if (hint) {
      var gap = Math.ceil(SKILL_ENERGY - RUN.energy);
      hint.textContent = gap > 0 ? "还差 " + gap + " 能量" : "现在放不了";
      clearTimeout(nudgeSkill.h);
      nudgeSkill.h = setTimeout(function () { paintSkillBtn(); }, 900);
    }
    return false;
  }

  function castSkill() {
    if (!RUN.skill) return false;
    if (!G.running) return false;
    if (RUN.energy < SKILL_ENERGY) return nudgeSkill();
    var sk = skillById(RUN.skill);
    var lv = skillLv();
    RUN.energy = 0;
    G.castAt = performance.now();   /* 这一枪打死的一串词算「技能群杀」 */
    paintSkillBtn();
    sfx.win();

    if (sk.id === "freeze") {
      /* 时停：主循环直接冻结，打字照常 */
      var ms = lv === 2 ? 5000 : 3000;
      G.freeze = performance.now() + ms;
      G.freezeBuff = lv === 2;
      skillFlash(lv === 2 ? "静界 · 时停 5 秒，伤害 +60%" : "凝滞 · 时停 3 秒");

    } else if (sk.id === "bolt") {
      var boltDmg = lv === 2 ? 45 : 25;
      skillFlash(lv === 2 ? "雷狱" : "雷殛");
      G.enemies.slice().forEach(function (x) {
        if (x.dead) return;
        x.hp -= boltDmg;
        x.lastDmg = boltDmg;
        if (x.hpFill) x.hpFill.style.width = Math.max(0, (x.hp / x.maxHp) * 100) + "%";
        floatText(x, "-" + boltDmg, "#5eead4", 44, 16);
        if (x.hp <= 0) {
          kill(x, 0);
          if (lv === 2) gainGold(6);   /* 雷狱：劈死一个 +6 金 */
        } else {
          x.el.classList.remove("hurt");
          void x.el.offsetWidth;
          x.el.classList.add("hurt");
        }
      });
      updateHud();

    } else if (sk.id === "insight") {
      skillFlash(lv === 2 ? "洞见" : "顿悟");
      var e = G.locked || lowestAlive(null);
      if (e) {
        autoTypeWord(e);
        if (lv === 2) {
          /* 洞见：顺手带走场上最靠下的另一个词 */
          var nx = lowestAlive(null);
          if (nx) autoTypeWord(nx);
        }
      }

    } else if (sk.id === "aegis") {
      if (lv === 2) {
        RUN.shield = 3;
        RUN.hp = Math.min(RUN.maxHp, RUN.hp + 2);
        RUN.skillDmg = 0.15;   /* 本关剩下的时间伤害 +15% */
        skillFlash("城垣 · 满盾 +2 血 · 伤害 +15%");
      } else {
        RUN.shield = Math.min(3, RUN.shield + 2);
        RUN.hp = Math.min(RUN.maxHp, RUN.hp + 1);
        skillFlash("壁垒 · +2 护盾 +1 血");
      }
      updateShield();
      updateHud();

    } else if (sk.id === "rewind") {
      /* 回溯 = 救急：顺序不变，整列贴回顶端重新落。它唯一的卖点是「把
         已经压到判漏线的词推回去，重新买一段下落时间」，所以这里只做
         纵向复位，不做任何横向动作（横向着陆是磁引的活）。
         Lv2「逆潮」在复位之上保留 20 伤，并让落地后的 1.6 秒慢 40%，
         缓冲更长——但它仍然不是瞄准工具。 */
      skillFlash(lv === 2 ? "逆潮 · 推回顶端 + 20 伤 + 1.6 秒缓冲" : "回溯 · 全部推回顶端");
      var col = G.enemies.slice().sort(function (a, b) { return a.y - b.y; });
      if (lv === 2) {
        col = col.filter(function (x) {
          if (x.dead) return false;
          x.hp -= 20;
          x.lastDmg = 20;
          if (x.hpFill) x.hpFill.style.width = Math.max(0, (x.hp / x.maxHp) * 100) + "%";
          floatText(x, "-20", "#5eead4", 44, 16);
          if (x.hp <= 0) { kill(x, 0); return false; }
          x.el.classList.remove("hurt");
          void x.el.offsetWidth;
          x.el.classList.add("hurt");
          return true;
        });
      } else {
        col = col.filter(function (x) { return !x.dead; });
      }
      /* 排布：真的贴到顶端。以前是「整列按比例铺满战场高度」——4 张卡就有
         3 张还挂在半腰，玩家看着像「没推回顶端」。现在从顶部往下码：
         横向不撞就放同一行，行高按该行最高的卡算，所有词挤在顶部一小块，
         重新落下来才有整段距离。卡多到塞不下时才等比压一下。 */
      var topY = 6, rowGap = 8;
      var byX = col.slice().sort(function (a, b) { return a.x - b.x; });
      var rows = [];
      byX.forEach(function (x) {
        var w = x.w || 150;
        var row = null;
        for (var i = 0; i < rows.length; i++) {
          var clash = false;
          for (var j = 0; j < rows[i].items.length; j++) {
            var o = rows[i].items[j];
            if (x.x + 4 < o.x + (o.w || 150) - 4 && o.x + 4 < x.x + w - 4) { clash = true; break; }
          }
          if (!clash) { row = rows[i]; break; }
        }
        if (!row) { row = { items: [], h: 0 }; rows.push(row); }
        row.items.push(x);
        row.h = Math.max(row.h, x.h || ENEMY_H);
      });

      var totalH = 0;
      rows.forEach(function (r) { totalH += r.h + rowGap; });
      var room = Math.max(120, G.fieldH - 30);
      var squeeze = totalH > room ? Math.max(0.35, room / totalH) : 1;
      var acc = topY;
      rows.forEach(function (r) {
        r.items.forEach(function (x) {
          x.y = Math.round(acc);
          x.el.style.transform = "translate3d(" + Math.round(x.x) + "px," + x.y + "px,0)";
        });
        acc += (r.h + rowGap) * squeeze;
      });
      /* 定住 0.3 秒再松手：让「被推回顶端」这一下看得见 */
      G.freeze = Math.max(G.freeze || 0, performance.now() + 320);
      if (lv === 2) {
        /* 延长缓冲：落回之后 1.6 秒内全场 0.6 倍速 */
        G.slowUntil = Math.max(G.slowUntil || 0, performance.now() + 1600);
        G.slowMul = Math.min(G.slowMul || 1, 0.6);
      }
      separateEnemies();
      updateHud();

    } else if (sk.id === "reap") {
      /* 收割：挑血量最少的直接抹掉，词魔不吃这套 */
      var nReap = lv === 2 ? 3 : 2;
      var pool = G.enemies.filter(function (x) { return !x.dead && x.kind !== "demon"; });
      pool.sort(function (a, b) { return a.hp - b.hp; });
      var picked = pool.slice(0, nReap);
      if (picked.length) {
        skillFlash(lv === 2 ? "处刑 · 抹掉 " + picked.length + " 张" : "收割");
        picked.forEach(function (x) {
          floatText(x, "斩", "#f0cf82", 42, 16);
          if (lv === 2) gainGold(6);
          kill(x, 0);
        });
      } else {
        /* 场上只剩词魔：改成硬劈一刀 */
        var dm = G.enemies.filter(function (x) { return !x.dead && x.kind === "demon"; })[0];
        if (dm) {
          skillFlash("收割 · 词魔不吃秒杀，改劈 40");
          dm.hp -= 40;
          dm.lastDmg = 40;
          if (dm.hpFill) dm.hpFill.style.width = Math.max(0, (dm.hp / dm.maxHp) * 100) + "%";
          floatText(dm, "-40", "#f0cf82", 42, 16);
        } else {
          skillFlash("场上没词可收");
        }
      }
      updateHud();

    } else if (sk.id === "slow") {
      var msSlow = lv === 2 ? 12000 : 8000;
      G.slowUntil = performance.now() + msSlow;
      G.slowMul = lv === 2 ? 0.25 : 0.5;
      skillFlash(lv === 2 ? "凝时 · 速度只剩 1/4，12 秒" : "缓流 · 速度减半，8 秒");

    } else if (sk.id === "gold") {
      if (lv === 2) {
        gainGold(60);
        RUN.goldBuff = Math.max(RUN.goldBuff || 0, 1);
        RUN.goldKill = Math.max(RUN.goldKill || 0, 2);
        skillFlash("点石 · +60 金 · 本关金币翻倍");
      } else {
        gainGold(25);
        RUN.goldBuff = Math.max(RUN.goldBuff || 0, 0.5);
        skillFlash("金雨 · +25 金 · 本关金币 +50%");
      }
      updateHud();

    } else if (sk.id === "chain") {
      /* 链雷：先劈你锁定的那张，然后按距离跳到下一张。
         衰减是故意的 —— 不衰减的话它就是一个「点一下就清场」的按钮，
         跟收割没区别；衰减之后它是「专治血厚」的那一把。 */
      var chainDmg = lv === 2 ? [46, 46, 32, 22] : [34, 24, 17];
      var hitSet = [];
      var cur = (G.locked && !G.locked.dead) ? G.locked : lowestAlive(null);
      skillFlash(lv === 2 ? "雷网 · 四段跳" : "链雷 · 三段跳");
      for (var ci = 0; ci < chainDmg.length && cur; ci++) {
        hitSet.push(cur);
        hitEnemy(cur, chainDmg[ci], "#a5b4fc");
        var from = cur, next = null, best = -1;
        G.enemies.forEach(function (x) {
          if (x.dead || hitSet.indexOf(x) >= 0) return;
          /* 纵向差值是主依据（词是往下掉的），横向只当微调 */
          var d = Math.abs(x.y - from.y) + Math.abs(x.x - from.x) * 0.5;
          if (best < 0 || d < best) { best = d; next = x; }
        });
        cur = next;
      }
      updateHud();

    } else if (sk.id === "purify") {
      var cleared = 0;
      G.enemies.slice().forEach(function (x) {
        if (x.dead || !x.mod) return;
        x.mod = null;
        cleared++;
        applyMonsterSkin(x.el, x.word, x.kind, null);   /* 蒙面/疾行这些外观一起恢复 */
        paintEnemyLabel(x);
      });
      RUN.curse = null;
      G.curse = null;
      if (lv === 2) {
        RUN.shield = Math.min(3, RUN.shield + 1);
        litAll(5000);
        skillFlash("圣域 · 清词条 " + cleared + " 条 · +1 盾 · 首字母高亮");
      } else {
        skillFlash(cleared ? "净化 · 清掉 " + cleared + " 条变异词条" : "净化 · 场上本来就是干净的");
      }
      updateShield();
      updateHud();

    } else if (sk.id === "magnet") {
      /* 磁引 = 瞄准：只做横向。把「已锁定的那张 + 离它最近的同组词」拉成
         一条横排，标上 1→n 的连打顺序，让一串词变成一次连打。
         以前它是「全场上吸 120/200px」——那是回溯的纵向复位，两个技能
         战术重叠、按哪个都一样。现在上推归回溯，聚拢归磁引。 */
      var mAny = G.enemies.filter(function (x) { return !x.dead; });
      /* 只拉「场上看得见」的词：还在上面排队的词 y 是负的，把它算进来
         会让锚点落到屏幕外，整排被顶到最上面（也等于隔着屏幕吸空气）。 */
      var mAlive = mAny.filter(function (x) {
        return x.y > -2;   /* 还没落进场（y 是负的）就先不算，免得锚点跑到屏幕外 */
      });
      if (!mAlive.length) mAlive = mAny;
      if (!mAlive.length) {
        skillFlash("磁引 · 场上没词可聚");
        updateHud();
        return;
      }
      var mLead = (G.locked && !G.locked.dead && mAlive.indexOf(G.locked) >= 0) ? G.locked
        : mAlive.slice().sort(function (a, b) { return b.y - a.y; })[0];
      var mRest = mAlive.filter(function (x) { return x !== mLead; });
      mRest.sort(function (a, b) {
        return (Math.abs(a.y - mLead.y) + Math.abs(a.x - mLead.x) * 0.45) -
               (Math.abs(b.y - mLead.y) + Math.abs(b.x - mLead.x) * 0.45);
      });
      var mCap = lv === 2 ? 4 : 3;
      var pack = [mLead].concat(mRest.slice(0, Math.max(0, mCap - 1)));

      /* 横排：按现有左右顺序排，先塞满一行再折到下一行 ——
         手机上一行放不下三张 150 宽的卡，硬排一行会直接顶出右边界。
         行内居中、行间只差一个卡高，整体还是一个紧凑的小块。
         纵向锚点取这一伙里**最高**那张（y 最小）：以前取最靠下的那张，
         结果不管原来在屏幕哪，一点磁引整排就掉到底下；现在从原来最高的
         那张开始往下列，位置只高不低，剩下的滑落时间也留得住。 */
      pack.sort(function (a, b) { return a.x - b.x; });
      var mGap = lv === 2 ? 6 : 14;
      var mMaxW = Math.max(120, G.fieldW - 12);
      var rows = [[]], rowW = 0;
      pack.forEach(function (x) {
        var w = x.w || 150;
        if (rowW > 0 && rowW + mGap + w > mMaxW) { rows.push([]); rowW = 0; }
        rows[rows.length - 1].push(x);
        rowW += (rowW ? mGap : 0) + w;
      });
      var rowH = Math.max.apply(null, pack.map(function (x) { return x.h || ENEMY_H; }));
      var blockH = rows.length * rowH + (rows.length - 1) * 8;
      var mRowY = Math.min.apply(null, pack.map(function (x) { return x.y; }));
      if (!isFinite(mRowY)) mRowY = 40;
      var topLimit = Math.max(2, G.fieldH - blockH - 10);
      var blockTop = Math.max(2, Math.min(Math.round(mRowY), topLimit));
      var mAt = performance.now();
      var mWin = lv === 2 ? 6000 : 4500;
      var order = 0;
      rows.forEach(function (row, ri) {
        var totalW = 0;
        row.forEach(function (x, i) { totalW += (x.w || 150) + (i ? mGap : 0); });
        var acc = Math.max(6, Math.round((G.fieldW - totalW) / 2));
        var y = Math.round(blockTop + ri * (rowH + 8));
        row.forEach(function (x) {
          x.x = Math.round(acc);
          x.y = y;
          acc += (x.w || 150) + mGap;
          x.el.style.transform = "translate3d(" + x.x + "px," + x.y + "px,0)";
          x.el.classList.add("magnet-on");
          x.magnetOrder = ++order;
          var tag = x.el.querySelector(".magnet-tag");
          if (!tag) {
            tag = document.createElement("i");
            tag.className = "magnet-tag";
            x.el.appendChild(tag);
          }
          tag.textContent = String(order);
        });
      });

      RUN.magnetUntil = mAt + mWin;
      RUN.magnetLv = lv;
      RUN.magnetWords = pack.map(function (x) { return x.word; });
      litAll(mWin);
      skillFlash(lv === 2
        ? "引力井 · 聚成一条 · 6 秒内按 1→" + pack.length + " 打掉伤害 +30%"
        : "磁引 · 聚成一条 · 首字母高亮");
      /* 窗口一到就把标记收掉，免得玩家以为还能接着连 */
      setTimeout(function () {
        pack.forEach(function (x) {
          if (x.el) x.el.classList.remove("magnet-on");
          var t = x.el && x.el.querySelector(".magnet-tag");
          if (t && t.parentNode) t.parentNode.removeChild(t);
          x.magnetOrder = 0;
        });
      }, mWin);
      /* 横排之间的间距按卡片宽度算好了，不会叠；主循环的纵向分离只在
         真出现横向交叠时才动手，所以这一排能站住。 */
      updateHud();

    } else if (sk.id === "ignite") {
      /* 燃血：唯一一个会伤到自己的技能，代价是真的 */
      var igDmg = lv === 2 ? 60 : 40;
      var igBack = lv === 2 ? 40 : 30;
      var tookShield = false;
      if (lv === 2 && RUN.shield > 0) {
        RUN.shield--;
        tookShield = true;
      } else if (RUN.hp > 1) {
        RUN.hp--;
      } else if (RUN.shield > 0) {
        RUN.shield--;
        tookShield = true;       /* 血见底时让护盾顶这一下，不然等于自杀按钮 */
      } else {
        RUN.energy = SKILL_ENERGY;   /* 放不出来就把充能退回去，别白扣 */
        paintSkillBtn();
        skillFlash("燃血 · 只剩 1 格血，放了会把自己烧死");
        return;
      }
      G.enemies.slice().forEach(function (x) {
        if (!x.dead) hitEnemy(x, igDmg, "#ff8fa3");
      });
      RUN.energy = Math.min(SKILL_ENERGY, igBack);
      paintSkillBtn();
      updateShield();
      updateHud();
      skillFlash((lv === 2 ? "焚身 · 全场 -" + igDmg : "燃血 · 全场 -" + igDmg)
        + (tookShield ? " · 扣盾不扣血" : " · 自损 1 血") + " · 回 " + igBack + " 充能");
    }
    paintSkillSheet();
  }

  /* 每关/每局开局：三选一带进本关 */
  var skillDone = null;

  /* 三选一不再纯随机：先把本局还没露过面的技能抽完，不够才从见过面的里补。
     12 个技能、每次给 3 个，四关之内必定全部见过一遍，不会出现「整局某几个技能一次都没见过」。
     规则简单、不引入跨局保底；每日挑战的 Math.random 已被日期种子接管，顺序同样可复现。 */
  function pickSkills(n) {
    if (!RUN.skillSeen) RUN.skillSeen = {};
    var unseen = [], seen = [];
    SKILLS.forEach(function (sk) {
      (RUN.skillSeen[sk.id] ? seen : unseen).push(sk);
    });
    /* 两边都洗一下：同样是「没见过的优先」，但每个人的顺序不完全一样 */
    shuffle(unseen);
    shuffle(seen);
    var out = unseen.slice(0, n);
    if (out.length < n) out = out.concat(seen.slice(0, n - out.length));
    out.forEach(function (sk) { RUN.skillSeen[sk.id] = 1; });
    return out;
  }

  function showSkillPick(done) {
    skillDone = done;
    $("rewardKicker").textContent = RUN.mode === "endless"
      ? "深入深渊 · 先选一个主动技能"
      : "第 " + RUN.level + " 关 · 先选一个主动技能";
    $("rewardTitle").textContent = "带哪个技能进本关";
    if ($("rewardSub")) {
      $("rewardSub").textContent = "打字充能：敲对字母 +2 · 击毁 +12 · 整词零失误 +8 · 满 100 释放；词魔在场时充能 ×1.6，打掉它召的小怪再 +6；进宝库有机会刷到强化版";
    }
    if ($("rewardSkip")) $("rewardSkip").hidden = true;

    var box = $("relicChoices");
    box.innerHTML = "";
    var picks = pickSkills(3);
    picks.forEach(function (sk) {
      var b = document.createElement("button");
      b.className = "relic-card kind-skill";
      b.type = "button";
      b.innerHTML =
        '<span class="rc-head">' +
          '<span class="rc-icon">' + sk.icon + "</span>" +
          '<span class="rc-tag">主动技能</span>' +
        "</span>" +
        '<span class="rc-name">' + sk.name + "</span>" +
        '<span class="rc-desc">' + sk.desc + "</span>" +
        (sk.up ? '<span class="rc-up">强化版 · ' + sk.up.name + "</span>" : "");
      b.addEventListener("click", function () { takeSkill(sk); });
      box.appendChild(b);
    });

    show("s-reward");
  }

  function takeSkill(sk) {
    RUN.skill = sk.id;
    RUN.skillLv = 1;
    RUN.energy = 0;
    sfx.win();
    var d = skillDone;
    skillDone = null;
    if (d) d();
  }

  /* ---------------- 宝库：更厉害的手艺 ----------------
     宝库不再只出遗物：有概率翻出一张强化版技能卡，换上去就顶掉现在这个。
     保底有你手上这个技能的强化版，另外两张是别的技能的强化版（想换流派也能换）。
     用「还是拿一件遗物」可以退回去走原来的三选一。 */

  var SKILL_UP_CHANCE = 0.35;
  var skillUpDone = null;
  var skillUpKicker = "";

  function skillUpChance() {
    return SKILL_UP_CHANCE + (RUN.mode === "endless" ? 0.1 : 0);
  }

  function rollSkillUpgrade() {
    if (!RUN.skill || !skillById(RUN.skill)) return false;
    if (!hasUpgrade()) return false;
    return Math.random() < skillUpChance();
  }

  function hasUpgrade() {
    if (!RUN.skill) return false;
    if (skillLv() < 2) return true;
    /* 自己已经强化过了，还能换别的技能的强化版 */
    return SKILLS.length > 1;
  }

  function showSkillUpgrade(kicker, done) {
    skillUpDone = done;
    skillUpKicker = kicker;
    var cur = skillById(RUN.skill);
    if (!cur) { showReward(kicker, done); return; }

    $("rewardKicker").textContent = kicker;
    $("rewardTitle").textContent = "更厉害的手艺";
    if ($("rewardSub")) {
      $("rewardSub").textContent = "宝库深处翻出来的强化版：换上去就顶掉现在这个，充能从 0 重新攒";
    }

    var cards = [];
    if (skillLv() < 2) cards.push(cur);
    shuffle(SKILLS.filter(function (s) { return s.id !== cur.id; })).forEach(function (s) {
      if (cards.length < 3) cards.push(s);
    });

    var box = $("relicChoices");
    box.innerHTML = "";
    cards.forEach(function (s) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "relic-card kind-skill up" + (s.id === cur.id ? " cur" : "");
      var from = s.id === cur.id
        ? "把「" + cur.name + "」升到 Lv.2"
        : "换掉「" + cur.name + "」· 这是「" + s.name + "」的 Lv.2";
      b.innerHTML =
        '<span class="rc-head">' +
          '<span class="rc-icon">' + s.up.icon + "</span>" +
          '<span class="rc-tag">强化</span>' +
        "</span>" +
        '<span class="rc-name">' + s.up.name + "</span>" +
        '<span class="rc-desc">' + s.up.desc + "</span>" +
        '<span class="rc-up">' + from + "</span>";
      b.addEventListener("click", function () { takeSkillUp(s); });
      box.appendChild(b);
    });

    var skip = $("rewardSkip");
    if (skip) {
      skip.hidden = false;
      skip.textContent = "算了，还是拿一件遗物";
    }
    show("s-reward");
  }

  function takeSkillUp(s) {
    RUN.skill = s.id;
    RUN.skillLv = 2;
    RUN.energy = 0;
    paintSkillBtn();
    sfx.win();
    var skip = $("rewardSkip");
    if (skip) skip.hidden = true;
    var d = skillUpDone;
    skillUpDone = null;
    if (d) d();
  }

  /* 「算了，还是拿遗物」：退回原来的三选一 */
  function skipSkillUpgrade() {
    var d = skillUpDone;
    var k = skillUpKicker;
    skillUpDone = null;
    if ($("rewardSkip")) $("rewardSkip").hidden = true;
    if (!d && !k) return;
    showReward(k, d);
  }

  /* ---------------- 成就与称号 ----------------

     条件全部读已经存下来的统计，不在主循环里跑，所以不会拖慢战斗。
     达成的瞬间会从顶部滑一条横幅出来，连击类成就优先在房间结算时判。 */

  var ACH = [
    { id: "first",   name: "第一次击毁", icon: "一", title: "初潮",
      desc: "打碎第一个词", test: function (c) { return c.kills >= 1; } },
    { id: "k100",    name: "百词斩", icon: "百", title: "",
      desc: "累计击毁 100 个词", test: function (c) { return c.kills >= 100; } },
    { id: "k1000",   name: "千词过手", icon: "千", title: "潮手",
      desc: "累计击毁 1000 个词", test: function (c) { return c.kills >= 1000; } },
    { id: "combo30", name: "三十连击", icon: "连", title: "",
      desc: "一局里连续打对 30 个词", test: function (c, e) { return (RUN.maxCombo || 0) >= 30; } },
    { id: "combo50", name: "疾书", icon: "疾", title: "铁指",
      desc: "一局里连续打对 50 个词", test: function (c, e) { return (RUN.maxCombo || 0) >= 50; } },
    { id: "clean",   name: "滴水不漏", icon: "净", title: "静水",
      desc: "一关零漏词通关", test: function (c, e) { return e.survived === true && e.clean === true; } },
    { id: "lv10",    name: "十关在手", icon: "十", title: "",
      desc: "通关 10 个关卡", test: function (c) { return c.cleared >= 10; } },
    { id: "round1",  name: "一轮打完", icon: "轮", title: "潮主",
      desc: "把一整轮的关卡全部通关", test: function (c, e) { return e.finishedRound === true; } },
    { id: "deep10",  name: "深渊十层", icon: "深", title: "深渊行者",
      desc: "在深渊里下潜到第 10 层", test: function (c) { return c.depth >= 10; } },
    { id: "deep20",  name: "深渊二十层", icon: "渊", title: "无底",
      desc: "在深渊里下潜到第 20 层", test: function (c) { return c.depth >= 20; } },
    { id: "m50",     name: "五十词入库", icon: "库", title: "",
      desc: "掌握 50 个词（复习到熟练）", test: function (c) { return c.mastered >= 50; } },
    { id: "m300",    name: "三百词在胸", icon: "胸", title: "词匠",
      desc: "掌握 300 个词", test: function (c) { return c.mastered >= 300; } },
    { id: "daily1",  name: "今日已打卡", icon: "卡", title: "打卡人",
      desc: "完成一次每日挑战", test: function (c) { return c.daily > 0; } }
  ];

  function achCtx() {
    var mastered = 0;
    WORDS.forEach(function (x) {
      var cc = store.cards[x.w];
      if (cc && cc.master >= 3) mastered++;
    });
    var cleared = 0;
    Object.keys(store.levels).forEach(function (k) {
      if (store.levels[k] && store.levels[k].stars > 0) cleared++;
    });
    var depth = Math.max(
      (store.endless && store.endless.dg && store.endless.dg.depth) || 0,
      (RUN.dg && RUN.dg.endless && RUN.dg.depth) || 0
    );
    return {
      kills: store.stats.kills || 0,
      mastered: mastered,
      cleared: cleared,
      depth: depth,
      daily: (store.daily && store.daily.runs) || 0
    };
  }

  function ownedTitle() {
    var t = store.title;
    if (t) {
      for (var i = 0; i < ACH.length; i++) {
        if (ACH[i].title === t && store.ach[ACH[i].id]) return t;
      }
    }
    return "初入词潮";
  }

  /* ---- 达成横幅 ---- */
  var achQueue = [], achBusy = false;

  function pumpAch() {
    if (achBusy || !achQueue.length) return;
    achBusy = true;
    var a = achQueue.shift();
    var box = $("achToast");
    if (!box) { achBusy = false; return; }
    $("achToastName").textContent = a.name;
    $("achToastDesc").textContent = a.title ? "解锁称号「" + a.title + "」" : a.desc;
    box.hidden = false;
    box.classList.remove("in");
    void box.offsetWidth;
    box.classList.add("in");
    sfx.win();
    setTimeout(function () {
      box.classList.remove("in");
      setTimeout(function () {
        box.hidden = true;
        achBusy = false;
        pumpAch();
      }, 280);
    }, 2300);
  }

  function checkAchievements(extra) {
    extra = extra || {};
    var c = achCtx(), got = [];
    ACH.forEach(function (a) {
      if (store.ach[a.id]) return;
      var hit = false;
      try { hit = !!a.test(c, extra); } catch (e) { hit = false; }
      if (!hit) return;
      store.ach[a.id] = Date.now();
      got.push(a);
    });
    if (got.length) {
      /* 第一次拿到的称号直接戴上，省一步操作；
         玩家自己摘过之后就不再自动戴（titleSet 记这个动作） */
      got.forEach(function (a) {
        if (a.title && !store.title && !store.titleSet) {
          store.title = a.title;
          store.titleSet = 1;
        }
      });
      save();
      got.forEach(function (a) { achQueue.push(a); });
      pumpAch();
    }
    return got;
  }

  /* ---- 成就面板 ---- */
  function paintAch() {
    var list = $("achList");
    if (!list) return;
    var done = 0;
    list.innerHTML = "";

    ACH.forEach(function (a) {
      var got = !!store.ach[a.id];
      if (got) done++;

      var row = document.createElement("div");
      row.className = "ach-item" + (got ? " got" : "");

      var ic = document.createElement("span");
      ic.className = "ach-icon";
      ic.textContent = got ? a.icon : "?";

      var body = document.createElement("div");
      body.className = "ach-body";
      var nm = document.createElement("b");
      nm.textContent = a.name;
      var ds = document.createElement("span");
      ds.textContent = a.desc;
      body.appendChild(nm);
      body.appendChild(ds);

      row.appendChild(ic);
      row.appendChild(body);

      if (a.title) {
        var btn = document.createElement("button");
        btn.type = "button";
        var wearing = store.title === a.title;
        btn.className = "ach-wear" + (wearing ? " on" : "");
        btn.textContent = !got ? "未解锁" : (wearing ? "戴着" : "戴上");
        btn.disabled = !got;
        btn.addEventListener("click", function () {
          if (!got) return;
          store.title = wearing ? "" : a.title;
          store.titleSet = 1;
          save();
          paintAch();
          renderHome();
        });
        row.appendChild(btn);
      }

      list.appendChild(row);
    });

    $("achCount").textContent = done + "/" + ACH.length;
    $("achCount2").textContent = done + "/" + ACH.length;
  }

  function openAch() {
    if (!$("modalAch") || !$("modalAch").hidden) return;
    paintAch();
    $("modalAch").hidden = false;
  }

  function closeAch() {
    if (!$("modalAch")) return;
    $("modalAch").hidden = true;
  }

  /* ---------------- 每日挑战 ----------------

     每天一个固定种子：地图走向、词序、遗物三选一、事件结果全服一样。
     做法很简单——开局把 Math.random 换成一个按日期播种的生成器，
     整局跑完（结算 / 失败 / 回首页）再换回来。 */

  var NATIVE_RANDOM = Math.random;
  var dailyOn = 0;

  var DAILY_WORDS = [
    "静水", "逆潮", "铁指", "长夜", "碎浪", "低语", "暗涌", "风蚀",
    "残灯", "破晓", "寒钉", "回潮", "空山", "孤舟", "晚钟", "哑火"
  ];

  function pad2(n) { return n < 10 ? "0" + n : "" + n; }

  function todayKey() {
    var d = new Date();
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }

  function dailySeed() {
    var d = new Date();
    return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  }

  function dailyName(seed) {
    var rng = mulberry32(seed);
    var a = DAILY_WORDS[Math.floor(rng() * DAILY_WORDS.length)];
    var b = DAILY_WORDS[Math.floor(rng() * DAILY_WORDS.length)];
    if (a === b) b = DAILY_WORDS[(DAILY_WORDS.indexOf(a) + 5) % DAILY_WORDS.length];
    return a + "·" + b;
  }

  function enterDailyRng(seed) {
    var rng = mulberry32(seed);
    dailyOn = seed;
    Math.random = function () { return rng(); };
  }

  function leaveDailyRng() {
    if (!dailyOn) return;
    dailyOn = 0;
    Math.random = NATIVE_RANDOM;
  }

  function dailyRec() {
    var rec = store.daily;
    if (!rec || rec.date !== todayKey()) rec = { date: todayKey(), best: 0, runs: 0, name: dailyName(dailySeed()) };
    return rec;
  }

  function startDaily() {
    audio();
    leaveDailyRng();
    var seed = dailySeed();
    enterDailyRng(seed);

    RUN.daily = { date: todayKey(), seed: seed, name: dailyName(seed) };
    RUN.skillSeen = {};   /* 每日挑战每局独立：加权抽同样从「全没见过」起算，同种子同结果 */
    RUN.carry = [];
    RUN.carryRelic = null;

    /* 当天固定关号：同一天所有人打的是同一关 */
    var n = (seed % LEVELS.length) + 1;
    startLevel(n, true);
  }

  function finishDaily() {
    RUN.hpBonus = RUN.hp * 30;
    RUN.score += RUN.hpBonus;

    var rec = dailyRec();
    rec.runs++;
    var isBest = RUN.score > rec.best;
    if (isBest) rec.best = RUN.score;
    store.daily = rec;
    save();
    leaveDailyRng();

    RUN.dailyBest = rec.best;
    RUN.dailyIsBest = isBest;
    showResult(true, { daily: true, best: rec.best, isBest: isBest });
  }

  function dailyShareText() {
    var nm = RUN.daily ? RUN.daily.name : "";
    var acc = RUN.kills + RUN.leaked > 0
      ? Math.round((RUN.kills / (RUN.kills + RUN.leaked)) * 100) : 0;
    return "词潮 · 今日挑战「" + nm + "」\n" +
      RUN.score + " 分 · 最长连击 " + RUN.maxCombo + " · 命中 " + acc + "%\n" +
      "六级 " + WORDS.length + " 词，看释义敲拼写。你今天多少？";
  }

  /* ---------------- 选关页 ---------------- */

  function showLevelSelect() {
    show("s-map");

    /* 遗物是每关重置的，回到选关页时把上一关的残留清掉。
       但 carryRelic 要留着：那是结算时刚挑好、等下一关开局带过去的那一件。 */
    RUN.relics = [];
    RUN.carried = null;

    var round = store.progress.round;
    var cleared = 0, totalStars = 0;
    Object.keys(store.levels).forEach(function (k) {
      var r = store.levels[k];
      if (r.stars > 0) cleared++;
      totalStars += r.stars;
    });

    $("mapDepth").textContent = "第 " + round + " 轮";
    $("mapStep").textContent = "已过 " + cleared + "/" + LEVELS.length + " · " + totalStars + " 星";
    var pickR = RUN.carryRelic ? relicById(RUN.carryRelic) : null;
    var lo = Infinity, hi = 0;
    LEVELS.forEach(function (l) { lo = Math.min(lo, l.length); hi = Math.max(hi, l.length); });
    var lvPlan = "（固定 " + LV_DEFAULT_WORDS + " 词一关；导入词单会按新词表重排）";
    $("mapHint").textContent =
      LEVELS.length + " 关，每关 " + (lo === hi ? lo : lo + "–" + hi) + " 个词" + lvPlan +
      "；进关先选一件遗物，沿途有营火、宝库、商人和随机事件；金币跨关保留" +
      (pickR ? "　｜　进关会带着「" + pickR.name + "」" : "");

    var grid = $("lvGrid");
    grid.innerHTML = "";

    /* 上次没打完的关卡：第一眼就给「继续」按钮，别让人以为进度又没了 */
    var resumeBox = $("lvResume");
    if (resumeBox) {
      resumeBox.innerHTML = "";
      if (hasLevelRun()) {
        var rs = store.levelRun;
        resumeBox.hidden = false;
        var rb = document.createElement("button");
        rb.type = "button";
        rb.className = "lv-resume-go";
        rb.id = "btnResumeLevel";
        var rbT = document.createElement("b");
        rbT.textContent = "继续 · " + levelRunLabel();
        rb.appendChild(rbT);
        var rbS = document.createElement("span");
        rbS.textContent = "上次走到这儿，血 " + (rs.hp | 0) + "/" + (rs.maxHp | 0) +
          " · 进度和金币都在，点一下接着走";
        rb.appendChild(rbS);
        rb.addEventListener("click", resumeLevel);
        resumeBox.appendChild(rb);

        var rd = document.createElement("button");
        rd.type = "button";
        rd.className = "ghost-btn lv-resume-drop";
        rd.id = "btnDropLevel";
        rd.textContent = "这关从头重打";
        rd.addEventListener("click", function () {
          var back = store.levelRun && typeof store.levelRun.goldAtStart === "number"
            ? store.levelRun.goldAtStart : START_GOLD;
          dropLevelRun(back);
          showLevelSelect();
          $("mapHint").textContent = "第 " + (rs.level | 0) + " 关已重置 · 金币退回 " + back + "，从第一间重打";
        });
        resumeBox.appendChild(rd);
      } else {
        resumeBox.hidden = true;
      }
    }

    for (var n = 1; n <= LEVELS.length; n++) {
      var rec = store.levels[n];
      var unlocked = n <= store.progress.unlocked;
      var b = document.createElement("button");
      b.className = "lv";

      if (!unlocked) b.classList.add("locked");
      else if (n === store.progress.unlocked) b.classList.add("next");
      else if (rec && rec.stars > 0) b.classList.add("done");

      var bb = document.createElement("b");
      bb.textContent = n;
      b.appendChild(bb);

      var st = document.createElement("span");
      st.className = "stars";
      var stars = rec ? rec.stars : 0;
      for (var s = 0; s < 3; s++) {
        var si = document.createElement("i");
        if (s < stars) si.classList.add("on");
        st.appendChild(si);
      }
      b.appendChild(st);

      var sc = document.createElement("span");
      sc.className = "lv-score";
      sc.textContent = rec && rec.score > 0 ? rec.score : "—";
      b.appendChild(sc);

      (function (lv) {
        b.addEventListener("click", function () { startLevel(lv); });
      })(n);

      grid.appendChild(b);
    }
  }

  /* ---------------- 关卡流程（地牢制） ---------------- */

  /* ---------------- 自由练习 ----------------
     任选关卡、任选房型，只为练：不写星级、不推主线、不发金币，
     但打错/漏掉的词照常记进错词本，结算页也照常给回顾。 */
  var FREE = { lv: 1, kind: "fight", n: 15, on: false };
  var FREE_KINDS = [
    { id: "fight", name: "普通战斗", desc: "一批词往下掉，按拼写打掉" },
    { id: "elite", name: "精英", desc: "3 个血厚的词" },
    { id: "guard", name: "守关", desc: "一串词，最后一个压轴" },
    { id: "form", name: "变形试炼", desc: "给中文和形态，打变形后的拼写" },
    { id: "nest", name: "孵化巢", desc: "4 枚蛋在倒计时" },
    { id: "listen", name: "静默房", desc: "只听发音，配中文" },
    { id: "context", name: "语境房", desc: "六级式选词填空 · 15 选 10" }
  ];
  function freeKindName(id) {
    for (var i = 0; i < FREE_KINDS.length; i++) if (FREE_KINDS[i].id === id) return FREE_KINDS[i].name;
    return "练习";
  }
  function openFree() {
    if (!FREE.on) {
      FREE.on = 1;
      FREE.lv = Math.min(LEVELS.length, Math.max(1, store.progress.unlocked | 0 || 1));
    }
    show("s-free");
    paintFree();
  }
  function paintFree() {
    var lvs = $("freeLvs");
    if (!lvs) return;
    lvs.innerHTML = "";
    LEVELS.forEach(function (g, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "free-chip" + (FREE.lv === i + 1 ? " is-on" : "");
      b.textContent = String(i + 1);
      b.title = "第 " + (i + 1) + " 关 · " + g.length + " 词";
      tapBind(b, function () { audio(); FREE.lv = i + 1; paintFree(); });
      lvs.appendChild(b);
    });
    var kinds = $("freeKinds");
    kinds.innerHTML = "";
    FREE_KINDS.forEach(function (k) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "free-kind" + (FREE.kind === k.id ? " is-on" : "");
      b.innerHTML = "<b>" + k.name + "</b><i>" + k.desc + "</i>";
      tapBind(b, function () { audio(); FREE.kind = k.id; paintFree(); });
      kinds.appendChild(b);
    });
    var nums = $("freeNums");
    nums.innerHTML = "";
    [10, 15, 20].forEach(function (n) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "free-chip free-num" + (FREE.n === n ? " is-on" : "");
      b.textContent = n + " 个";
      tapBind(b, function () { audio(); FREE.n = n; paintFree(); });
      nums.appendChild(b);
    });
    var fixed = { elite: 3, form: 3, listen: 6, context: 10 }[FREE.kind];
    nums.hidden = !!fixed;
    var group = LEVELS[FREE.lv - 1] || [];
    var size = fixed || FREE.n;
    $("freeTip").textContent = "第 " + FREE.lv + " 关共 " + group.length + " 个词 · 这次挑 " + size +
      " 个 · 不计星级、不发金币，打错和漏掉的词照常进错词本。";
    $("btnFreeGo").querySelector("span").textContent = "开始 · " + freeKindName(FREE.kind);
  }
  function freeJobs(n, kind, group) {
    var pool = group.slice(), out = [], used = {};
    var want = Math.min(n, pool.length);
    while (pool.length && out.length < want) {
      var it = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
      if (!it || !it.w || used[it.w]) continue;
      used[it.w] = 1;
      out.push({ kind: kind, w: it.w, m: it.m, p: it.p, ipa: it.ipa });
    }
    return out;
  }
  function startFree() {
    audio();
    var lv = Math.min(LEVELS.length, Math.max(1, FREE.lv | 0));
    var group = (LEVELS[lv - 1] || WORDS.slice(0, 30)).slice();
    if (!group.length) group = WORDS.slice(0, 30);
    /* 自由练习不改主线：金币、星级、关卡中途存档一概不碰 */
    RUN.mode = "free";
    RUN.free = 1;
    RUN.active = true;
    RUN.level = lv;
    RUN.maxHp = 7;
    RUN.hp = 7;
    RUN.shield = 0;
    RUN.relics = [];
    RUN.relicCap = 2;
    RUN.carryRelic = null;
    RUN.carried = null;
    RUN.carryInit = true;
    RUN.skill = RUN.skill || "magnet";
    RUN.skillLv = RUN.skillLv || 1;
    RUN.skillDmg = 0;
    RUN.gold = 0;
    RUN.goldAtStart = 0;
    RUN.goldBuff = 0;
    RUN.goldKill = 0;
    RUN.energy = 0;
    RUN.kills = 0; RUN.leaked = 0; RUN.score = 0; RUN.maxCombo = 0;
    RUN.times = []; RUN.leaks = []; RUN.missed = []; RUN.carry = [];
    RUN.curse = null;
    RUN.dg = {
      group: group, pool: group.slice(), roomsTotal: 0, roomsDone: 0,
      lastType: FREE.kind, map: null, endless: false, depth: 0,
      pendingNode: null, justId: null
    };
    var kind = FREE.kind;
    if (kind === "listen") { startListenRoom(); return; }
    if (kind === "context") { startContextRoom(); return; }
    if (kind === "form") { startFormRoom(); return; }
    var n = kind === "elite" ? 3 : FREE.n;
    var jobs = freeJobs(n, kind === "elite" ? "elite" : "normal", group);
    if (!jobs.length) { show("s-free"); mapFlash("这一关没有词可练"); return; }
    if (kind === "guard") jobs[jobs.length - 1].kind = "guard";
    startBattle(jobs);
    if (kind === "nest") beginNest();
  }
  /* 侧房（静默/语境/变形）打完：自由练习一律走结算页，不碰地图 */
  function showFreeResult(note) {
    RUN.free = 1;
    showResult(true, { free: true, note: note || "" });
  }

  function startLevel(n, daily) {
    audio();
    RUN.mode = daily ? "daily" : "levels";
    RUN.active = true;
    RUN.level = n;
    if (n === 1) RUN.skillSeen = {};   /* 新一轮开始，重新按「没见过优先」抽 */
    RUN.maxHp = 7;
    RUN.hp = RUN.maxHp;
    RUN.shield = 0;
    RUN.kills = 0;
    RUN.leaked = 0;
    RUN.score = 0;
    RUN.maxCombo = 0;
    RUN.times = [];
    RUN.leaks = [];
    RUN.missed = [];
    RUN.hpBonus = 0;

    /* 每关经济独立：上一关的金币不带过来，只带最多一件遗物 */
    var carried = RUN.carryRelic;
    RUN.carryRelic = null;          /* 用掉就清空，否则会一直被重复带进后面每一关 */
    RUN.carried = carried || null;
    RUN.relics = carried ? [carried] : [];
    RUN.carryInit = false;          /* 本关结算时可以重新挑 */
    store.carry = null;             /* 存档里等着的也一起用掉 */
    /* 手动开一关：旧的中途存档作废；重开同一关就把金币退回进关那一刻 */
    if (store.levelRun) {
      if (store.levelRun.level === n && typeof store.levelRun.goldAtStart === "number") {
        store.goldRun = store.levelRun.goldAtStart;
      }
      store.levelRun = null;
    }
    save();
    if (hasRelic("iron")) { RUN.maxHp += 2; RUN.hp = RUN.maxHp; }

    /* 金币跨关保留：剩下的金币跟着你走进下一关，只有新开一轮
       或者打完一整轮才回到初始额度 */
    RUN.gold = (RUN.mode === "levels" && typeof store.goldRun === "number")
      ? store.goldRun : START_GOLD;
    RUN.goldAtStart = RUN.gold;   /* 失败重试时退回到这个数，防止刷商店 */
    RUN.curse = null;
    RUN.boons = [];
    RUN.boonKills = 0;
    RUN.buffs = { dmg: 1, hint2: false, hint3: false, slowUntil: 0, fastUntil: 0 };

    var group = shuffle(LEVELS[n - 1].slice());

    var jobs = [];
    var carryW = {};
    var carryN = 0;
    RUN.carry.forEach(function (c) {
      var key = c && (c.base || c.w);
      if (!key || carryW[key]) return;   /* 同一关里不重复出同一个词 */
      carryW[key] = 1;
      carryN++;
      jobs.push({
        kind: "normal", w: c.w, m: c.m, p: c.p, ipa: c.ipa,
        form: (c.type && c.base) ? { type: c.type, base: c.base } : null
      });
    });
    group.forEach(function (x) {
      if (carryW[x.w]) return;                  /* 本关词表里已有，避免撞车 */
      jobs.push({ kind: "normal", w: x.w, m: x.m, p: x.p, ipa: x.ipa });
    });

    RUN.carry = [];
    if (RUN.mode === "levels") store.carryLeak = null;   /* 重考名单已排进本关 */

    var words = jobs.length;
    var roomsTotal = Math.max(2, Math.ceil(words / WORDS_PER_ROOM));
    RUN.dg = {
      pool: jobs.slice(),
      group: jobs.slice(),
      wordsTotal: words,
      roomsTotal: roomsTotal,
      roomsDone: 0,
      lastType: "",
      endless: false,
      map: null,
      cur: null,
      pendingNode: null
    };
    RUN.relicCap = Math.min(6, 2 + Math.floor(roomsTotal / 2));

    withMapSeed(function () { buildMap(RUN.dg, roomsTotal + 1); });
    plantOnboard(RUN.dg, n);

    RUN.skill = null;
    RUN.skillLv = 1;
    RUN.skillDmg = 0;
    RUN.goldBuff = 0;
    RUN.goldKill = 0;
    RUN.energy = 0;
    showSkillPick(function () {
      showReward("第 " + n + " 关 · 进关先选一件遗物", function () {
        var cr = RUN.carried ? relicById(RUN.carried) : null;
        renderMap((cr ? "从上一关带来「" + cr.name + "」" : "从最下面挑一个房间开始") +
          (carryN ? " · 开头先重考 " + carryN + " 个漏词" : ""));
      });
    });
  }

  function startEndless() {
    audio();
    RUN.mode = "endless";
    RUN.active = true;
    RUN.level = 0;
    RUN.maxHp = 7;
    RUN.hp = RUN.maxHp;
    RUN.shield = 0;
    RUN.kills = 0;
    RUN.leaked = 0;
    RUN.score = 0;
    RUN.maxCombo = 0;
    RUN.times = [];
    RUN.leaks = [];
    RUN.missed = [];
    RUN.hpBonus = 0;
    RUN.relics = [];
    RUN.carried = null;
    RUN.boons = [];
    RUN.boonKills = 0;
    RUN.relicCap = 8;
    RUN.gold = 0;
    RUN.curse = null;
    RUN.buffs = { dmg: 1, hint2: false, hint3: false, slowUntil: 0, fastUntil: 0 };
    RUN.dg = {
      pool: [], group: [], wordsTotal: 0, roomsTotal: 99, roomsDone: 0,
      lastType: "", endless: true, depth: 0,
      map: null, cur: null, pendingNode: null
    };

    clearEndless();
    withMapSeed(function () { buildMap(RUN.dg, 5); });

    RUN.skill = null;
    RUN.skillLv = 1;
    RUN.skillDmg = 0;
    RUN.skillSeen = {};
    RUN.goldBuff = 0;
    RUN.goldKill = 0;
    RUN.energy = 0;
    showSkillPick(function () {
      showReward("深入深渊 · 选一件遗物", function () {
        renderMap("从最下面挑一个房间开始");
      });
    });
  }

  /* ---------------- 深渊存档（爬到哪存到哪） ----------------
     只在「站上地图」的时刻存：每过完一个房间、每次回到岔路。
     战斗中途退出或者刷新，回来从进这个房间之前的岔路接着走，
     也就是这个房间要重打一遍——不存半场敌人，逻辑简单也不会出错。 */

  function snapshotEndless() {
    if (!RUN.active || RUN.mode !== "endless" || !RUN.dg || !RUN.dg.map) return null;
    var dg = RUN.dg;
    return {
      t: Date.now(),
      hp: RUN.hp,
      maxHp: RUN.maxHp,
      shield: RUN.shield || 0,
      relics: (RUN.relics || []).slice(0),
      relicCap: RUN.relicCap,
      skill: RUN.skill || null,
      skillLv: RUN.skillLv || 1,
      skillDmg: RUN.skillDmg || 0,
      goldBuff: RUN.goldBuff || 0,
      goldKill: RUN.goldKill || 0,
      boons: (RUN.boons || []).slice(0),
      gold: RUN.gold,
      kills: RUN.kills,
      leaked: RUN.leaked,
      score: RUN.score,
      maxCombo: RUN.maxCombo,
      leaks: (RUN.leaks || []).slice(-10),
      buffs: RUN.buffs || { dmg: 1, hint2: false, hint3: false, slowUntil: 0, fastUntil: 0 },
      dg: {
        depth: dg.depth || 0,
        roomsDone: dg.roomsDone || 0,
        lastType: dg.lastType || "",
        wordsTotal: dg.wordsTotal || 0,
        map: dg.map,
        curId: dg.cur ? dg.cur.id : null
      }
    };
  }

  function saveEndless() {
    var snap = snapshotEndless();
    if (!snap) return;
    store.endless = snap;
    save();
  }

  function clearEndless() {
    if (!store.endless) return;
    store.endless = null;
    save();
  }

  function hasEndlessSave() {
    return !!(store.endless && store.endless.dg && store.endless.dg.map && store.endless.dg.map.floors);
  }

  function resumeEndless() {
    var s = store.endless;
    if (!s || !s.dg) { startEndless(); return; }

    audio();
    RUN.mode = "endless";
    RUN.active = true;
    RUN.level = 0;
    RUN.hp = Math.max(1, s.hp | 0);
    RUN.maxHp = Math.max(RUN.hp, s.maxHp | 0);
    RUN.shield = s.shield | 0;
    RUN.relics = (s.relics || []).slice(0);
    RUN.relicCap = s.relicCap || 8;
    RUN.gold = s.gold | 0;
    RUN.kills = s.kills | 0;
    RUN.leaked = s.leaked | 0;
    RUN.score = s.score | 0;
    RUN.maxCombo = s.maxCombo | 0;
    RUN.leaks = (s.leaks || []).slice(0);
    RUN.times = [];
    RUN.hpBonus = 0;
    RUN.carry = [];
    RUN.buffs = s.buffs || { dmg: 1, hint2: false, hint3: false, slowUntil: 0, fastUntil: 0 };
    RUN.skill = s.skill || null;
    RUN.skillLv = s.skillLv === 2 ? 2 : 1;
    RUN.skillDmg = s.skillDmg || 0;
    RUN.goldBuff = s.goldBuff || 0;
    RUN.goldKill = s.goldKill || 0;
    RUN.boons = (s.boons || []).slice(0);
    RUN.energy = 0;

    var d = s.dg;
    RUN.dg = {
      pool: [],
      group: [],
      wordsTotal: d.wordsTotal || 0,
      roomsTotal: 99,
      roomsDone: d.roomsDone || 0,
      lastType: d.lastType || "",
      endless: true,
      depth: d.depth || 0,
      map: d.map,
      cur: null,
      pendingNode: null
    };

    /* 把 cur 接回 map 里的同一个节点对象，
       否则「从这里出发」的连线不会亮、可选节点也算不出来 */
    if (d.curId) {
      d.map.floors.forEach(function (row) {
        row.forEach(function (nd) {
          if (nd.id === d.curId) RUN.dg.cur = nd;
          if (typeof nd.x !== "number") nd.x = 0;
          if (typeof nd.y !== "number") nd.y = 0;
        });
      });
    }

    renderMap("接着上次的进度 · 第 " + (RUN.dg.depth + 1) + " 层");
  }

  /* ---------------- 关卡存档（打到哪存到哪） ----------------
     以前只有深渊存进度：关卡模式一关打一半关掉，地图、打过的房间、
     这一关挣的金币全没了，下次回来又从第一间重开。
     现在和深渊同一个口径：站在地图上的每一刻存一次，回来接着走；
     战斗/房间打到一半退出，回来从进这间之前的岔路重来（这间重打一遍）。 */

  function snapshotLevel() {
    if (!RUN.active || RUN.mode !== "levels" || !RUN.dg || !RUN.dg.map) return null;
    var dg = RUN.dg;
    return {
      t: Date.now(),
      level: RUN.level,
      hp: RUN.hp,
      maxHp: RUN.maxHp,
      shield: RUN.shield || 0,
      relics: (RUN.relics || []).slice(0),
      relicCap: RUN.relicCap,
      skill: RUN.skill || null,
      skillLv: RUN.skillLv || 1,
      skillDmg: RUN.skillDmg || 0,
      goldBuff: RUN.goldBuff || 0,
      goldKill: RUN.goldKill || 0,
      boons: (RUN.boons || []).slice(0),
      boonKills: RUN.boonKills || 0,
      gold: RUN.gold,
      goldAtStart: RUN.goldAtStart,
      kills: RUN.kills,
      leaked: RUN.leaked,
      score: RUN.score,
      maxCombo: RUN.maxCombo,
      leaks: (RUN.leaks || []).slice(-10),
      buffs: RUN.buffs || { dmg: 1, hint2: false, hint3: false, slowUntil: 0, fastUntil: 0 },
      dg: {
        roomsDone: dg.roomsDone || 0,
        roomsTotal: dg.roomsTotal || 0,
        lastType: dg.lastType || "",
        wordsTotal: dg.wordsTotal || 0,
        pool: (dg.pool || []).slice(0),
        map: dg.map,
        curId: dg.cur ? dg.cur.id : null
      }
    };
  }

  function saveLevelRun() {
    var snap = snapshotLevel();
    if (!snap) return;
    store.levelRun = snap;
    store.progress.gold = snap.gold;
    store.goldRun = snap.gold;   /* 首页/选关看到的就是这一关手里的钱 */
    save();
  }

  function hasLevelRun() {
    var s = store.levelRun;
    return !!(s && s.dg && s.dg.map && s.dg.map.floors && s.dg.map.floors.length &&
      s.level >= 1 && s.level <= LEVELS.length);
  }

  function dropLevelRun(restartGold) {
    var s = store.levelRun;
    if (s && typeof restartGold === "number") store.goldRun = restartGold;
    store.levelRun = null;
    save();
  }

  function levelRunLabel() {
    var s = store.levelRun;
    if (!hasLevelRun()) return "";
    var done = s.dg.roomsDone || 0, tot = s.dg.roomsTotal || 0;
    return "第 " + s.level + " 关 · 已过 " + done + (tot ? "/" + tot : "") + " 间 · 金 " + (s.gold | 0);
  }

  function resumeLevel() {
    var s = store.levelRun;
    if (!hasLevelRun()) { showLevelSelect(); return; }

    audio();
    RUN.mode = "levels";
    RUN.active = true;
    RUN.level = s.level;
    RUN.maxHp = Math.max(1, s.maxHp | 0);
    RUN.hp = Math.min(RUN.maxHp, Math.max(0, s.hp | 0));
    RUN.shield = s.shield | 0;
    RUN.relics = (s.relics || []).slice(0);
    RUN.relicCap = s.relicCap || Math.min(6, 2 + Math.floor((s.dg.roomsTotal || 4) / 2));
    RUN.carried = null;
    RUN.carryRelic = null;
    RUN.carryInit = false;
    RUN.carry = [];
    RUN.gold = s.gold | 0;
    RUN.goldAtStart = typeof s.goldAtStart === "number" ? s.goldAtStart : RUN.gold;
    RUN.kills = s.kills | 0;
    RUN.leaked = s.leaked | 0;
    RUN.score = s.score | 0;
    RUN.maxCombo = s.maxCombo | 0;
    RUN.leaks = (s.leaks || []).slice(0);
    RUN.times = [];
    RUN.hpBonus = 0;
    RUN.curse = null;
    RUN.boons = (s.boons || []).slice(0);
    RUN.boonKills = s.boonKills | 0;
    RUN.buffs = s.buffs || { dmg: 1, hint2: false, hint3: false, slowUntil: 0, fastUntil: 0 };
    RUN.skill = s.skill || null;
    RUN.skillLv = s.skillLv === 2 ? 2 : 1;
    RUN.skillDmg = s.skillDmg || 0;
    RUN.goldBuff = s.goldBuff || 0;
    RUN.goldKill = s.goldKill || 0;
    RUN.energy = 0;
    RUN.skillSeen = {};

    var d = s.dg;
    RUN.dg = {
      pool: (d.pool || []).slice(0),
      group: (d.pool || []).slice(0),
      wordsTotal: d.wordsTotal || 0,
      roomsTotal: d.roomsTotal || 0,
      roomsDone: d.roomsDone || 0,
      lastType: d.lastType || "",
      endless: false,
      map: d.map,
      cur: null,
      pendingNode: null
    };
    /* 把 cur 接回 map 里的同一个节点对象，否则可选房间算不出来 */
    if (d.curId) {
      d.map.floors.forEach(function (row) {
        row.forEach(function (nd) {
          if (nd.id === d.curId) RUN.dg.cur = nd;
          if (typeof nd.x !== "number") nd.x = 0;
          if (typeof nd.y !== "number") nd.y = 0;
        });
      });
    }

    show("s-dungeon");
    renderMap("接着上次走 · " + levelRunLabel());
    mapFlash("接着上次走 · " + levelRunLabel());
  }

  /* 房间之间的岔路 */

  /* 房间图标：手绘 SVG（24×24 栅格、1.8 线宽、圆头圆角，和 Lucide 同一套规范，
     直接用 currentColor 描边，所以跟着节点配色走） */
  var ROOM_SVG = {
    /* 警示三角 */
    curse: '<path d="M12 4.6 20.6 19.4H3.4z"/><path d="M12 10v4.2"/>' +
           '<circle cx="12" cy="17.2" r=".7"/>',
    /* 剑 */
    fight: '<path d="M14.5 17.5 3 6V3h3l11.5 11.5"/><path d="m13 19 6-6"/>' +
           '<path d="m16 16 4 4"/><path d="m19 21 2-2"/>',
    /* 骷髅 */
    elite: '<path d="M16 20a2 2 0 0 0 1.56-3.25 8 8 0 1 0-11.12 0A2 2 0 0 0 8 20"/>' +
           '<circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/>' +
           '<path d="M8 20v2h8v-2"/><path d="m12.5 18-.5-1.2-.5 1.2h1z"/>',
    /* 火焰（外焰 + 内焰） */
    camp: '<path d="M12 3c3.3 3.4 5.1 6.1 5.1 8.7A5.1 5.1 0 0 1 12 20.9a5.1 5.1 0 0 1-5.1-9.2' +
          'C7 8.6 8.7 6.4 12 3z"/>' +
          '<path d="M12 20.6a2.3 2.3 0 0 0 2.3-2.3c0-1.5-2.3-3.6-2.3-3.6s-2.3 2.1-2.3 3.6' +
          'A2.3 2.3 0 0 0 12 20.6z"/>',
    /* 宝箱（带提手和锁眼） */
    treasure: '<rect x="3.6" y="8" width="16.8" height="11.4" rx="2.6"/>' +
              '<path d="M3.6 12.4h16.8"/>' +
              '<path d="M9.6 8V6.4a2.4 2.4 0 0 1 4.8 0V8"/>' +
              '<circle cx="12" cy="15.2" r="1.4"/>',
    /* 钱袋（袋口系带 + 一枚金币） */
    merchant: '<path d="M8.5 6.2h7l-1.3 2.1a7.3 7.3 0 1 1-4.4 0z"/>' +
              '<path d="M8.2 6.2 7.4 3.6"/><path d="m15.8 6.2.8-2.6"/>' +
              '<circle cx="12" cy="13.4" r="2.3"/>',
    /* 问号 */
    event: '<path d="M9.1 9.2a3 3 0 0 1 5.85 1c0 2.1-3 2.6-3 4.5"/>' +
           '<path d="M12 18h.01"/>',
    /* 循环箭头：变形 */
    form: '<path d="M20.5 8.5a8.5 8.5 0 0 0-14.7-3.2L3.5 7.5"/>' +
          '<path d="M3.5 3.5v4h4"/>' +
          '<path d="M3.5 15.5a8.5 8.5 0 0 0 14.7 3.2l2.3-2.2"/>' +
          '<path d="M20.5 20.5v-4h-4"/>',
    /* 王冠 */
    guard: '<path d="M11.6 3.3a.5.5 0 0 1 .8 0l3.1 5.5a1 1 0 0 0 1.5.3l4.3-3.6a.5.5 0 0 1 .8.6l-2.8 10.2a1 1 0 0 1-1 .7H5.7a1 1 0 0 1-1-.7L2 5.7a.5.5 0 0 1 .8-.6l4.3 3.6a1 1 0 0 0 1.5-.3z"/>' +
           '<path d="M5.5 20h13"/>',
    /* 蛋壳 + 裂纹：孵化巢 */
    nest: '<path d="M12 3.8c3.2 0 5.6 4.5 5.6 8.1 0 3.6-2.5 6.3-5.6 6.3s-5.6-2.7-5.6-6.3C6.4 8.3 8.8 3.8 12 3.8z"/>' +
          '<path d="m9.4 9.6 1.7 1.5-1 1.5 1.8 1.3"/>',
    /* 耳朵 + 声波内环：听音配对 */
    listen: '<path d="M6.2 8.8a6.3 6.3 0 1 1 12.6 0c0 5.7-5.4 5.6-5.4 9.4a3.2 3.2 0 1 1-6.4 0"/>' +
            '<path d="M15.4 8.8a2.9 2.9 0 0 0-5.8 0v.9a2 2 0 1 1 0 3.8"/>',
    /* 引文：两句带引号的短句 —— 语境修复 */
    context: '<path d="M10 11.2H6.4a1.2 1.2 0 0 1-1.2-1.2V7.2A1.2 1.2 0 0 1 6.4 6h2.6a1.2 1.2 0 0 1 1.2 1.2v6.4A3.6 3.6 0 0 1 6.6 17"/>' +
             '<path d="M19.2 11.2h-3.6a1.2 1.2 0 0 1-1.2-1.2V7.2A1.2 1.2 0 0 1 15.6 6h2.6a1.2 1.2 0 0 1 1.2 1.2v6.4A3.6 3.6 0 0 1 15.8 17"/>'
  };

  /* 房间小场景：营火是火堆 + 两侧石凳，宝库是壁龛里的箱子，
     守关是一扇带门钉和锁孔的厚石门。尺寸仍是 26/30px，只留最能认人的几笔。 */
  var ROOM_ART = {
    /* 火堆：交叉柴薪 + 一层外焰一层内焰 + 两块石凳 */
    /* 火堆：交叉柴薪 + 外焰内焰 + 两侧石凳（缩小后也能一眼看出是营火） */
    camp:
      '<ellipse class="glow-o" cx="12" cy="14.8" rx="6.6" ry="2.4"/>' +
      '<path class="ln2" d="M8.2 16.4 15.8 12.8"/><path class="ln2" d="M8.2 12.8 15.8 16.4"/>' +
      '<path class="fl" d="M12 4c2.7 3.1 4.1 5.3 4.1 7.2a4.1 4.1 0 0 1-8.2 0c0-1.9 1.4-4.1 4.1-7.2z"/>' +
      '<path class="fl2" d="M12 9c1 1.2 1.6 2.2 1.6 3.2a1.6 1.6 0 0 1-3.2 0c0-1 .6-2 1.6-3.2z"/>' +
      '<rect class="st" x="2.4" y="14.6" width="3.7" height="2.9" rx=".9"/>' +
      '<rect class="st" x="17.9" y="14.6" width="3.7" height="2.9" rx=".9"/>' +
      '<path class="ln2" d="M3 17.7h2.6M18.4 17.7h2.6"/>',
    /* 壁龛：拱形石穴里一只掀盖木箱，箱体填实，缩小也认得出 */
    treasure:
      '<path class="nch" d="M3.4 20.4V12.4a8.6 8.6 0 0 1 17.2 0v8"/>' +
      '<path class="chest" d="M5 12.4h14v7.8H5z"/>' +
      '<path class="lid" d="M4.5 12.4 6 8.6h12l1.5 3.8z"/>' +
      '<circle class="key" cx="12" cy="15.8" r="1.4"/>' +
      '<path class="ln" d="M12 17.2v1.4"/>' +
      '<path class="ray" d="M12 4.6v2M4.6 8.2l1.6 1.6M19.4 8.2l-1.6 1.6"/>',
    /* 守关：双层拱形门框 + 石门槛 + 两扇厚门 + 门钉 + 锁孔，缩小也认得出是门 */
    guard:
      '<path class="ln" d="M2.8 20.8V10a9.2 9.2 0 0 1 18.4 0v10.8"/>' +
      '<path class="ln2" d="M5.2 20.8V10.2a6.8 6.8 0 0 1 13.6 0v10.6"/>' +
      '<path class="door" d="M6.8 20.8V10.8a5.2 5.2 0 0 1 10.4 0v10z"/>' +
      '<path class="ln" d="M12 9.6v11.2"/>' +
      '<path class="ln" d="M2 20.8h20M2.8 13.4h2.4M18.8 13.4h2.4"/>' +
      '<circle class="dot" cx="9.2" cy="12.4" r=".62"/><circle class="dot" cx="14.8" cy="12.4" r=".62"/>' +
      '<circle class="dot" cx="9.2" cy="16.2" r=".62"/><circle class="dot" cx="14.8" cy="16.2" r=".62"/>' +
      '<circle class="key" cx="12" cy="15.2" r="1.25"/><path class="ln" d="M12 16.4v1.6"/>',
    /* 商人：条纹棚顶 + 两根柱子 + 柜面 + 一枚金币，缩小也一眼是摊位 */
    merchant:
      '<path class="awn" d="M2.8 4.6h18.4v3.6H2.8z"/>' +
      '<path class="ln2" d="M8.4 4.6v3.6M12 4.6v3.6M15.6 4.6v3.6"/>' +
      '<path class="ln" d="M4.4 8.2v12.2M19.6 8.2v12.2"/>' +
      '<path class="sf" d="M7.2 14.4h9.6v5.8H7.2z"/>' +
      '<path class="ln" d="M7.2 14.4h9.6"/>' +
      '<circle class="key" cx="12" cy="17.4" r="1.3"/>',
    elite:
      '<path class="ln2" d="M4 21.2 8.2 15.8M20 21.2 15.8 15.8"/>' +
      '<path d="M16 20a2 2 0 0 0 1.56-3.25 8 8 0 1 0-11.12 0A2 2 0 0 0 8 20"/>' +
      '<circle class="dot" cx="9" cy="12" r="1"/><circle class="dot" cx="15" cy="12" r="1"/>' +
      '<path d="M8 20v2h8v-2"/><path d="m12.5 18-.5-1.2-.5 1.2h1z"/>',
    /* 孵化巢：草巢 + 蛋 */
    nest:
      '<path class="nest" d="M4.2 15.4c1.2 3 4.4 4.8 7.8 4.8s6.6-1.8 7.8-4.8c.4-1-.8-1.6-2-1.4-1.8.3-3.6.6-5.8.6s-4-.3-5.8-.6c-1.2-.2-2.4.4-2 1.4z"/>' +
      '<path class="ln2" d="M5.6 15.6 3.6 18.4M8.2 20 6.6 22M15.8 20 17.4 22M18.4 15.6 20.4 18.4"/>' +
      '<ellipse class="egg" cx="9.2" cy="14.2" rx="1.9" ry="2.3"/>' +
      '<ellipse class="egg" cx="12" cy="13.4" rx="2.1" ry="2.5"/>' +
      '<ellipse class="egg" cx="14.8" cy="14.2" rx="1.9" ry="2.3"/>'
  };

  /* 熔窟的守关：同一套玄武岩框 + 铁门，门缝是烧红的 */
  var ROOM_ART_LAVA = {
    guard:
      '<path class="ln" d="M2.6 20.8V9.8l2.6-2.4h14.8l2.6 2.4v11"/>' +
      '<path class="ln2" d="M4.8 20.8V10.6l1.6-1.4h11.2l1.6 1.4v10.2"/>' +
      '<path class="door-iron" d="M6.8 20.8V11.2l1.8-1.6h6.8l1.8 1.6v9.6z"/>' +
      '<path class="seam" d="M12 9.6v11.2"/>' +
      '<path class="ln2" d="M7 15.2h10"/>' +
      '<circle class="rivet" cx="8.6" cy="12.8" r=".6"/><circle class="rivet" cx="15.4" cy="12.8" r=".6"/>' +
      '<circle class="rivet" cx="8.6" cy="17.4" r=".6"/><circle class="rivet" cx="15.4" cy="17.4" r=".6"/>' +
      '<circle class="key" cx="12" cy="16" r="1.2"/><path class="ln" d="M12 17.1v1.5"/>' +
      '<path class="ln2" d="M2 20.8h20"/>'
  };

  function roomIcon(type) {
    var art = mapZone() === "lava" && ROOM_ART_LAVA[type]
      ? ROOM_ART_LAVA[type]
      : (ROOM_ART[type] || ROOM_SVG[type] || ROOM_SVG.fight);
    return '<svg class="mn-icon" viewBox="0 0 24 24" aria-hidden="true">' + art + "</svg>";
  }

  /* ---------------- 诅咒 ----------------
     诅咒房当场给一份厚礼，代价是下一场战斗背一个负面状态。 */

  var CURSES = {
    heavy:   { name: "沉坠", desc: "下一场战斗所有词掉得快 25%" },
    blind:   { name: "盲打", desc: "下一场战斗不给首字母提示" },
    brittle: { name: "薄冰", desc: "下一场战斗漏一个词扣 2 格血" },
    swarm:   { name: "拥挤", desc: "下一场战斗场上多挤一个词" }
  };

  /* ---------------- 深渊工坊 ----------------
     每下潜 5 层开一次，三选一，本局一直生效。
     深渊后期靠这个把 build 捏成型，不然八十层都是一样的手感。 */

  var BOONS = [
    { id: "overclock", name: "超频", icon: "频", desc: "所有伤害 +30%，本局一直生效" },
    { id: "bulwark",   name: "加固", icon: "固", desc: "血量上限 +2，并立刻回满" },
    { id: "tithe",     name: "什一税", icon: "税", desc: "每下潜一层额外 +15 金币" },
    { id: "surge",     name: "涌动", icon: "涌", desc: "技能充能速度 +50%" },
    { id: "leech",     name: "吮血", icon: "吮", desc: "每击毁 3 个词回 1 格血" },
    { id: "vault",     name: "扩容", icon: "扩", desc: "遗物位 +1，可以多带一件" }
  ];

  function hasBoon(id) { return (RUN.boons || []).indexOf(id) >= 0; }

  var boonDone = null;

  function showBoon() {
    if (!RUN.active || RUN.mode !== "endless") return;
    var box = $("relicChoices");
    if (!box) return;

    $("rewardKicker").textContent = "深渊 · 第 " + (RUN.dg ? RUN.dg.depth : 0) + " 层";
    $("rewardTitle").textContent = "工坊 · 挑一个深层强化";
    if ($("rewardSub")) $("rewardSub").textContent = "本局一直生效，每 5 层才开一次";

    var have = {};
    (RUN.boons || []).forEach(function (b) { have[b] = 1; });
    var picks = shuffle(BOONS.filter(function (b) { return !have[b.id]; })).slice(0, 3);
    if (!picks.length) picks = shuffle(BOONS.slice()).slice(0, 3);

    box.innerHTML = "";
    picks.forEach(function (b) {
      var el = document.createElement("button");
      el.className = "relic-card kind-info";
      el.type = "button";
      el.innerHTML =
        '<span class="rc-head">' +
          '<span class="rc-icon">' + b.icon + "</span>" +
          '<span class="rc-tag">深层强化</span>' +
        "</span>" +
        '<span class="rc-name">' + b.name + "</span>" +
        '<span class="rc-desc">' + b.desc + "</span>";
      el.addEventListener("click", function () { takeBoon(b); });
      box.appendChild(el);
    });

    show("s-reward");
  }

  function takeBoon(b) {
    RUN.boons = RUN.boons || [];
    RUN.boons.push(b.id);

    if (b.id === "bulwark") { RUN.maxHp += 2; RUN.hp = RUN.maxHp; }
    if (b.id === "vault") RUN.relicCap += 1;
    if (b.id === "tithe") gainGold(15);

    sfx.win();
    updateHud();
    renderMap("工坊 · 拿到「" + b.name + "」");
    mapFlash("深层强化 · " + b.name);
  }

  var ROOM_INFO = {
    fight: { icon: "战", name: "战斗", desc: "4 个词的常规战斗" },
    elite: { icon: "精", name: "精英", desc: "3 个厚血怪，通关 +200 分" },
    camp: { icon: "火", name: "营火", desc: "回复 2 格血（满血则上限 +1）" },
    treasure: { icon: "宝", name: "宝库", desc: "三选一拿一件遗物" },
    merchant: { icon: "商", name: "商人", desc: "用金币换遗物、血和分数" },
    event: { icon: "？", name: "事件", desc: "不知道里面是什么" },
    form: { icon: "变", name: "变形", desc: "给原形和形态要求，打出变形后的拼写" },
    curse: { icon: "咒", name: "诅咒", desc: "白拿一份厚礼，下一场战斗背着负面效果打" },
    nest: { icon: "巢", name: "孵化巢", desc: "4 枚蛋在倒计时；每打死一个词踩碎一枚，孵出来的词也得清掉" },
    listen: { icon: "听", name: "听音辨义", desc: "听发音，从六条释义里点出正确意思；可重听，放不出声可以跳过" },
    context: { icon: "境", name: "语境修复", desc: "看一句带线索的短句，选出能补全的词，再讲为什么是它" },
    guard: { icon: "守", name: "守关", desc: "剩下的词全部压上，守住就过关" }
  };

  /* ---------------- 四个主题区 ----------------
     32 关切成 4 段，每段 8 关，换一套背景光和一点小脾气。
     只改观感和一条轻量规则，词序、血量、伤害一律不动——公平性不跟着换区漂移。 */
  var ZONES = [
    { id: "moss",  name: "苔穴", desc: "湿绿的洞壁，最温和的一段" },
    { id: "lava",  name: "熔窟", desc: "热浪把背景烤成暗红" },
    { id: "fog",   name: "雾港", desc: "开场 2.5 秒看不清释义，得靠音标认词" },
    { id: "void",  name: "星渊", desc: "冷紫的深空，最后一程" }
  ];

  function forcedZone() {
    if (!FORCE_ZONE) return null;
    for (var i = 0; i < ZONES.length; i++) if (ZONES[i].id === FORCE_ZONE) return ZONES[i];
    return null;
  }

  function mapZone() {
    var z = forcedZone() || zoneOf();
    return (z && z.id) || "moss";
  }

  function zoneOf(level) {
    if (RUN.mode !== "levels") return null;
    var lv = level || RUN.level || 1;
    /* 四个主题区随关数均分：15 关就 4 关一区，60 关就 15 关一区 */
    var per = Math.max(1, Math.ceil(LEVELS.length / ZONES.length));
    return ZONES[Math.min(ZONES.length - 1, Math.max(0, Math.floor((lv - 1) / per)))] || null;
  }

  function pickOne(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  /* ---------------- 分支地图（杀戮尖塔式） ---------------- */

  /* 营火是「硬边界」：从一座营火走到下一座营火之间，只该有能打的房间。
     给每个房间标出「上方有营火」「下方有营火」，两边都占的非战斗房就是夹在两座
     营火中间的白拿房（宝库/商人/事件/换手房），一律改成战斗。 */
  var CALM_ROOMS = ["treasure", "merchant", "event", "form", "curse", "nest", "listen", "context"];
  function mapCampMarks(floors, F) {
    var byId = {}, above = {}, below = {};
    floors.forEach(function (r) { r.forEach(function (n) { byId[n.id] = n; }); });
    floors.forEach(function (r) {
      r.forEach(function (n) { if (n.type === "camp") above[n.id] = 1; });
    });
    for (var f = 1; f < F; f++) {
      floors[f].forEach(function (n) {
        if (above[n.id]) return;
        floors[f - 1].forEach(function (p) {
          if (p.edges.indexOf(n.id) >= 0 && above[p.id]) above[n.id] = 1;
        });
      });
    }
    floors.forEach(function (r) {
      r.forEach(function (n) { if (n.type === "camp") below[n.id] = 1; });
    });
    for (var g = F - 2; g >= 0; g--) {
      floors[g].forEach(function (n) {
        if (below[n.id]) return;
        (n.edges || []).forEach(function (cid) { if (byId[cid] && below[cid]) below[n.id] = 1; });
      });
    }
    return { above: above, below: below };
  }
  function enforceCampGap(floors, F) {
    var m = mapCampMarks(floors, F), fixed = 0;
    floors.forEach(function (r) {
      r.forEach(function (x) {
        if (CALM_ROOMS.indexOf(x.type) < 0) return;
        if (!m.above[x.id] || !m.below[x.id]) return;
        x.type = "fight";
        fixed++;
      });
    });
    return fixed;
  }
  function recountRooms(counts, floors) {
    Object.keys(counts).forEach(function (k) { counts[k] = 0; });
    floors.forEach(function (r) {
      r.forEach(function (n) { counts[n.type] = (counts[n.type] || 0) + 1; });
    });
    return counts;
  }

  function buildMap(dg, floorCount) {
    var F = Math.max(3, floorCount);
    var counts = { elite: 0, camp: 0, treasure: 0, merchant: 0, event: 0, form: 0, curse: 0, nest: 0, listen: 0, context: 0 };
    var floors = [], f, i;

    /* 通道制：中间每层固定 L 个位置，上下对齐，绝不交叉。
       每段岔路只允许朝同一个方向斜一格，所以永远不会画成 X。
       最后一层全部汇进同一个 Boss。 */
    var L = 4;

    for (f = 0; f < F; f++) {
      var isBoss = f === F - 1;
      var n = isBoss ? 1 : L;

      var row = [];
      for (i = 0; i < n; i++) {
        var type;
        if (isBoss) type = dg.endless ? "elite" : "guard";
        else if (f === 0) type = "fight";
        else {
          /* 上一层的房型：沿路不走「同类接同类」（战斗除外），
             宝库接宝库、商人接商人这种重复选择最没意思。 */
          var parentTypes = floors[f - 1].map(function (x) { return x.type; });
          type = nodeType(counts, F, f, parentTypes);
        }
        row.push({ id: f + "-" + i, f: f, i: i, type: type, edges: [], visited: false, x: 0, y: 0 });
      }
      floors.push(row);
    }

    /* 相邻层同类房收敛：一列最多只会连到上一层的 ci-1 / ci / ci+1，
       这几格里已经有同类型，就把本格改成战斗房（战斗连战斗不算重复）。 */
    for (var af = 1; af < F - 1; af++) {
      var pRow = floors[af - 1], cRow = floors[af];
      for (var ci = 0; ci < cRow.length; ci++) {
        var ct = cRow[ci].type;
        if (ct === "fight" || ct === "guard") continue;
        var pTypes = [];
        [ci - 1, ci, ci + 1].forEach(function (pi) {
          if (pRow[pi]) pTypes.push(pRow[pi].type);
        });
        if (pTypes.indexOf(ct) >= 0) {
          counts[ct] = Math.max(0, (counts[ct] || 0) - 1);
          cRow[ci].type = "fight";
          counts.fight = (counts.fight || 0) + 1;
        }
      }
    }

    /* 保底：每张图至少各有一个精英/宝库/商人/事件，不然一路全是战斗没得选。
       候选放宽到「该层至少还剩 1 个战斗房」，找不到就退到任意可改的房间。 */
    ["elite", "treasure", "merchant", "event", "camp"].forEach(function (t) {
      if (counts[t] > 0) return;
      var cands = [];
      /* 精英不做「前两层保底」：宁可这张图没有精英，也别在开局堵人 */
      for (var ff = (t === "elite" ? 2 : 1); ff < F - 1; ff++) {
        var ptypes = floors[ff - 1].map(function (x) { return x.type; });
        var fights = floors[ff].filter(function (x) {
          return x.type === "fight" && ptypes.indexOf(t) < 0;
        });
        if (fights.length >= 1) cands = cands.concat(fights);
      }
      if (!cands.length) {
        /* 连战斗房都被换光了：从任意非 Boss、非营火（营火另有保底）的房间借一个 */
        for (var gg = 1; gg < F - 1; gg++) {
          floors[gg].forEach(function (x) {
            if (x.type !== "camp" && x.type !== "guard") cands.push(x);
          });
        }
      }
      if (!cands.length) return;
      var pick = cands[Math.floor(Math.random() * cands.length)];
      counts[pick.type] = Math.max(0, (counts[pick.type] || 0) - 1);
      pick.type = t;
      counts[t]++;
    });

    /* 守关前那一层放一个营火，留出「补血还是硬打」的选择。
       优先改战斗房，别把这张图唯一的商人/宝库/事件顶掉。 */
    var preBoss = floors[F - 2];
    if (preBoss.length > 1 && !preBoss.some(function (x) { return x.type === "camp"; })) {
      var campCand = preBoss.filter(function (x) { return x.type === "fight"; });
      if (!campCand.length) {
        /* 借房顺序：先把事件/宝库/变形这些「多一个无所谓」的借走，
           唯一的那间商人留到最后，别把整张图的经济点换成营火 */
        campCand = preBoss.filter(function (x) {
          return ["event", "treasure", "form", "nest", "curse", "listen", "context"].indexOf(x.type) >= 0 ||
            (x.type === "merchant" && counts.merchant > 1);
        });
      }
      if (!campCand.length) campCand = preBoss;
      /* 别让营火接在营火后面：上一层相邻三格已经有营火就换一个位置 */
      var preRow = floors[F - 3];
      if (preRow) {
        var safe = campCand.filter(function (x) {
          var near = [x.i - 1, x.i, x.i + 1].map(function (pi) {
            return preRow[pi] ? preRow[pi].type : "";
          });
          return near.indexOf("camp") < 0;
        });
        if (safe.length) campCand = safe;
      }
      var campPick = campCand[Math.floor(Math.random() * campCand.length)];
      counts[campPick.type] = Math.max(0, (counts[campPick.type] || 0) - 1);
      campPick.type = "camp";
      counts.camp++;
    }

    /* 每层至少留一间非战斗房：偶尔整层四格全被摇成战斗，这一层就没有任何取舍了。
       只改战斗房，挑一个「上一层相邻三格里没有同类型」的落点，顺手也不制造同类相邻。 */
    for (var bf = 1; bf < F - 1; bf++) {
      var bRow = floors[bf];
      if (bRow.length < 2 || bRow.some(function (x) { return x.type !== "fight"; })) continue;
      var upRow = floors[bf - 1], downRow = floors[bf + 1] || [];
      var bCands = [];
      bRow.forEach(function (x) {
        var nearT = [];
        [[upRow, x.i], [downRow, x.i]].forEach(function (pair) {
          var row = pair[0], idx = pair[1];
          [idx - 1, idx, idx + 1].forEach(function (pi) {
            if (row[pi]) nearT.push(row[pi].type);
          });
        });
        ["event", "merchant", "treasure", "camp", "form", "listen", "context"].forEach(function (t) {
          if (nearT.indexOf(t) >= 0) return;                              /* 不接同类 */
          if (t === "form" && counts.form >= (F >= 9 ? 2 : 1)) return;   /* 变形房仍受配额 */
          if (t === "listen" && counts.listen >= (F >= 9 ? 2 : 1)) return;
          if (t === "context" && counts.context >= (F >= 9 ? 2 : 1)) return;
          bCands.push({ node: x, type: t });
        });
      });
      if (!bCands.length) continue;
      var bPick = bCands[Math.floor(Math.random() * bCands.length)];
      counts.fight = Math.max(0, (counts.fight || 0) - 1);
      bPick.node.type = bPick.type;
      counts[bPick.type] = (counts[bPick.type] || 0) + 1;
    }

    /* 连线：先各段直上直下，再随机加「同方向」的斜边 */
    for (f = 0; f < F - 2; f++) {
      var dir = Math.random() < 0.5 ? -1 : 1;
      var p = 0.5;
      for (i = 0; i < L; i++) {
        var par = floors[f][i];
        par.edges.push(floors[f + 1][i].id);
        if (Math.random() < p) {
          var t = i + dir;
          if (t >= 0 && t < L) par.edges.push(floors[f + 1][t].id);
        }
      }
    }

    /* 倒数第二层 → Boss：全部汇合 */
    var lastRow = floors[F - 2], boss = floors[F - 1][0];
    lastRow.forEach(function (nd) { nd.edges.push(boss.id); });

    /* 营火别接营火：连线成形后按真实边查一遍（只修这一段）。
       上层营火连到下面这格营火，就把下面这格换成邻居没占的类型；
       这层只剩它一间非战斗房，就退回战斗房，别把整层又变成战斗墙。 */
    var nodeById = {};
    floors.forEach(function (r) { r.forEach(function (n) { nodeById[n.id] = n; }); });
    for (var rp = 0; rp < 3; rp++) {
      var repaired = false;
      for (var cf = 1; cf < F - 1; cf++) {
        var cRow2 = floors[cf];
        cRow2.forEach(function (n) {
          if (n.type !== "camp") return;
          var campPars = [];
          floors[cf - 1].forEach(function (p) {
            if (p.type === "camp" && p.edges.indexOf(n.id) >= 0) campPars.push(p);
          });
          if (!campPars.length) return;
          /* 守关前那一层必须留着营火：这条链改上面那格，不能动下面这格 */
          var target = (cf === F - 2) ? campPars[0] : n;
          var tRow = floors[target.f];
          var nb = [];
          floors[target.f - 1].forEach(function (p) { if (p.edges.indexOf(target.id) >= 0) nb.push(p.type); });
          target.edges.forEach(function (cid) { if (nodeById[cid]) nb.push(nodeById[cid].type); });
          var alts = ["event", "merchant", "treasure", "form", "listen", "context"].filter(function (t) {
            if (nb.indexOf(t) >= 0) return false;
            if (t === "form" && counts.form >= (F >= 9 ? 2 : 1)) return false;
            if (t === "listen" && counts.listen >= (F >= 9 ? 2 : 1)) return false;
            if (t === "context" && counts.context >= (F >= 9 ? 2 : 1)) return false;
            return true;
          });
          var nonFightRow = tRow.filter(function (x) { return x.type !== "fight"; }).length;
          var nt = alts.length ? alts[Math.floor(Math.random() * alts.length)]
            : (nonFightRow > 1 ? "fight" : "event");
          counts.camp = Math.max(0, counts.camp - 1);
          target.type = nt;
          counts[nt] = (counts[nt] || 0) + 1;
          repaired = true;
        });
      }
      if (!repaired) break;
    }

    /* 营火之间只留能打的房间：夹在两座营火中间的白拿房一律改成战斗。
       连线已经定下来了，这里才看得清「这段路是从哪座营火走到哪座营火」。 */
    enforceCampGap(floors, F);
    recountRooms(counts, floors);

    /* 收尾复审：前面的保底和换房可能把某一类用光（典型是守关前借房借走了图上唯一的商人/宝库/事件）。
       只从战斗房里补，不碰营火和 Boss，也不往两座营火中间塞白拿房。 */
    var gapMarks = mapCampMarks(floors, F);
    ["merchant", "treasure", "event"].forEach(function (t) {
      if (counts[t] > 0) return;
      var gCands = [];
      for (var gf = 1; gf < F - 1; gf++) {
        floors[gf].forEach(function (x) {
          if (x.type !== "fight") return;
          if (gapMarks.above[x.id] && gapMarks.below[x.id]) return;
          var nb = [];
          floors[gf - 1].forEach(function (p) { if (p.edges.indexOf(x.id) >= 0) nb.push(p.type); });
          x.edges.forEach(function (cid) { if (nodeById[cid]) nb.push(nodeById[cid].type); });
          if (nb.indexOf(t) >= 0) return;   /* 别为了补保底又造一条同类相邻 */
          gCands.push(x);
        });
      }
      if (!gCands.length) return;
      var gPick = gCands[Math.floor(Math.random() * gCands.length)];
      counts.fight = Math.max(0, counts.fight - 1);
      gPick.type = t;
      counts[t] = (counts[t] || 0) + 1;
    });

    /* 最后一次兜底：上面的补房如果有落点刚好在营火之间，这里再改回战斗。
       配额重算一次，别让后面按 counts 做判断的地方拿到旧数。 */
    enforceCampGap(floors, F);
    recountRooms(counts, floors);

    dg.map = { floors: floors, total: F, lanes: L };
    dg.cur = null;
    dg.pendingNode = null;
  }

  /* ---------------- 前五分钟路线（只在第 1 关） ----------------
     新手第一关固定成「先打一场普通战斗 → 听音配对 → 语境修复」：
     战斗房本来就在最底层，这里把第二层钉成听音、第三层钉成语境，
     并在需要时补一条边，保证「起点 → 听音 → 语境」这条路真的走得通。
     只换房型 + 最多补两条边，词表、掉落、血量、第 2 关以后的生成规则都不动；
     营火和守关不换。 */
  function plantOnboard(dg, level) {
    if (level !== 1 || !dg || !dg.map || !dg.map.floors) return false;
    var rows = dg.map.floors;
    if (rows.length < 3) return false;

    /* 换房优先级：普通战斗 → 事件 → 精英 → 重复的听音/语境 → 宝库 → 商人。
       营火不换（回血点），守关不换（终点）。 */
    var PREF = ["fight", "event", "elite", "listen", "context", "treasure", "merchant"];
    function pickOn(row) {
      for (var p = 0; p < PREF.length; p++) {
        for (var i = 0; i < row.length; i++) if (row[i].type === PREF[p]) return row[i];
      }
      return null;
    }
    function connect(from, to) {
      if (!from || !to) return;
      if (from.edges.indexOf(to.id) < 0) from.edges.push(to.id);
    }

    var start = rows[0] && rows[0][0];
    var listen = pickOn(rows[1]);
    if (listen) { listen.type = "listen"; connect(start, listen); }
    var context = listen ? pickOn(rows[2]) : null;
    if (context) { context.type = "context"; connect(listen, context); }
    return !!(listen && context);
  }

  function nodeType(counts, F, f, parentTypes) {
    /* 地图越长，非战斗房间的配额跟着涨，否则大图会变成一堵战斗墙 */
    var k = Math.max(0, Math.min(3, Math.round((F - 6) / 3)));
    var bag = ["fight", "fight", "fight"];
    /* 前两层不出精英：刚起步就撞厚血怪，输了只会觉得是地图坑人 */
    if (f > 1 && counts.elite < 2 + k) bag.push("elite");
    if (counts.camp < 2 + k) bag.push("camp");
    if (counts.treasure < 1 + k) bag.push("treasure");
    if (counts.merchant < 1 + k) bag.push("merchant");
    if (counts.event < 2 + k) bag.push("event");
    /* 变形房不进 bag 主池，单独按概率撒：太大图容易变答题专场 */
    if (counts.form < (F >= 9 ? 2 : 1) && Math.random() < 0.45) bag.push("form");
    /* 诅咒房同理，一图最多一个，而且不是每张图都有 */
    if (counts.curse < 1 && Math.random() < 0.22) bag.push("curse");
    /* 孵化巢：一图最多一个，比诅咒房再稀一点，撞见才有惊喜 */
    if (counts.nest < 1 && Math.random() < 0.18) bag.push("nest");
    /* 两间换手的房：和变形房一样按概率撒，不进主池。
       大图（9 层以上）放宽到两间，小图一间就够，别把战斗挤没 */
    if (counts.listen < (F >= 9 ? 2 : 1) && Math.random() < 0.36) bag.push("listen");
    if (counts.context < (F >= 9 ? 2 : 1) && Math.random() < 0.36) bag.push("context");

    var t = bag[Math.floor(Math.random() * bag.length)];
    /* 同类不接同类（战斗除外）：重摇几次，摇不出来就落到战斗房，别把出词卡死 */
    if (t !== "fight" && parentTypes && parentTypes.indexOf(t) >= 0) {
      for (var r = 0; r < 8 && parentTypes.indexOf(t) >= 0; r++) {
        t = bag[Math.floor(Math.random() * bag.length)];
      }
      if (t !== "fight" && parentTypes.indexOf(t) >= 0) t = "fight";
    }
    if (counts[t] !== undefined) counts[t]++;
    return t;
  }

  function availableNodes() {
    var dg = RUN.dg;
    if (!dg || !dg.map) return [];
    if (!dg.cur) return dg.map.floors[0].map(function (n) { return n.id; });
    return dg.cur.edges.slice();
  }

  /* 三次贝塞尔：取点和切线，用来把箭头贴在曲线上 */
  function bezAt(p0, p1, p2, p3, t) {
    var m = 1 - t;
    var a = m * m * m, b = 3 * m * m * t, c = 3 * m * t * t, d = t * t * t;
    return {
      x: a * p0.x + b * p1.x + c * p2.x + d * p3.x,
      y: a * p0.y + b * p1.y + c * p2.y + d * p3.y
    };
  }

  function bezTan(p0, p1, p2, p3, t) {
    var m = 1 - t;
    var a = 3 * m * m, b = 6 * m * t, c = 3 * t * t;
    return {
      x: a * (p1.x - p0.x) + b * (p2.x - p1.x) + c * (p3.x - p2.x),
      y: a * (p1.y - p0.y) + b * (p2.y - p1.y) + c * (p3.y - p2.y)
    };
  }

  function mapFlash(text) {
    var el = $("mapFlash");
    if (!el || !text) return;
    el.textContent = text;
    el.classList.remove("on");
    void el.offsetWidth;
    el.classList.add("on");
    clearTimeout(mapFlash.t);
    mapFlash.t = setTimeout(function () { el.classList.remove("on"); }, 2400);
  }

  /* 回到地图时，提示条不只说「刚发生了什么」，还要说「下一步能去哪」。
     只读 dg.cur.edges，不改任何状态；守关房不参与提示（它本来就是终点）。 */
  function nextStepHint() {
    var dg = RUN.dg;
    if (!dg || !dg.map || !dg.map.floors || !dg.map.floors.length) return "";
    var byId = {};
    dg.map.floors.forEach(function (r) { r.forEach(function (n) { byId[n.id] = n; }); });
    var ids = (dg.cur && dg.cur.edges && dg.cur.edges.length)
      ? dg.cur.edges
      : [dg.map.floors[0][0] && dg.map.floors[0][0].id];
    var names = {
      fight: "战斗", elite: "精英战", guard: "守关", listen: "听音辨义", context: "语境修复",
      nest: "孵化巢", camp: "营火", merchant: "商人", treasure: "宝库", event: "事件", form: "变形房", curse: "诅咒房"
    };
    var tips = {
      fight: "清掉它", listen: "听发音点拼写", context: "选词补句", camp: "回血",
      nest: "先打蛋", merchant: "买遗物", treasure: "领金币", elite: "难一档"
    };
    var uniq = [];
    ids.forEach(function (id) {
      var n = byId[id];
      if (!n || n.type === "guard" || n.visited) return;
      if (uniq.indexOf(n.type) < 0) uniq.push(n.type);
    });
    if (!uniq.length) return "";
    if (uniq.length === 1) {
      var t = uniq[0];
      return "下一步：" + (names[t] || "前面的房间") + (tips[t] ? "（" + tips[t] + "）" : "");
    }
    return "下一步：" + uniq.map(function (t) { return names[t] || "房间"; }).join(" / ");
  }

  /* 可复习词：漏过的 + 今天到期的，最多 12 个；名字太多就只报数。
     只读 store.cards，不写存档；没有就整行收起。 */
  function paintReviewHint() {
    var el = $("dgReview");
    if (!el) return;
    var plan = rvMapPlan(RV_MAP_MAX);
    var picks = plan.words;
    if (!picks.length) { el.hidden = true; el.textContent = ""; return; }
    var mins = Math.max(1, Math.ceil(picks.length / 4));
    var names = picks.length <= 4 ? "（" + picks.map(function (p) { return p.w; }).join("、") + "）" : "";
    /* 把这一批怎么凑出来的写出来：漏过 / 到期 / 还没认熟，各几个 */
    var bits = [];
    if (plan.lap) bits.push("漏过 " + plan.lap);
    if (plan.due) bits.push("到期 " + plan.due);
    if (plan.weak) bits.push("没认熟 " + plan.weak);
    el.hidden = false;
    el.innerHTML = "可复习 " + picks.length + " 词" + names +
      (bits.length ? "<span class=\"rv-mix\"> · " + bits.join(" · ") + "</span>" : "") +
      "<span class=\"rv-cta\"> · 点这里复习，约 " + mins + " 分钟 ›</span>";
  }

  /* 图例：像素皮肤的房名被藏了，只剩一枚图标 + 左上角 1 个字。
     那就在这里把这一层真正出现的房型列一行，1 字牌 + 房名，看图不靠猜。 */
  var LEGEND_ORDER = ["elite", "camp", "treasure", "merchant", "event", "form", "curse", "nest", "listen", "context", "guard"];
  /* 图例里的名字要短：360 宽一行放得下比写全称重要，全称交给房牌 title */
  var LEGEND_SHORT = { nest: "孵化巢", listen: "听音", context: "语境" };
  var legendHl = null;   /* 当前被图例点亮的房型；再点一次取消 */

  function applyLegendHl() {
    var box = $("mapCanvas");
    if (!box) return;
    var nodes = box.querySelectorAll(".map-node");
    for (var i = 0; i < nodes.length; i++) {
      var nd = nodes[i];
      var on = legendHl && nd.classList.contains("type-" + legendHl);
      nd.classList.toggle("hl", !!on);
      var keep = nd.classList.contains("here") || nd.classList.contains("avail");
      nd.classList.toggle("hl-off", !!legendHl && !on && !keep);
    }
    var its = document.querySelectorAll("#dgLegend .lg-it");
    for (var j = 0; j < its.length; j++) {
      var me = its[j].dataset.type === legendHl;
      its[j].classList.toggle("is-on", !!me);
      its[j].setAttribute("aria-pressed", me ? "true" : "false");
    }
  }

  function toggleLegendHl(t) {
    legendHl = (legendHl === t) ? null : t;
    applyLegendHl();
  }

  function paintLegend(dg) {
    var el = $("dgLegend");
    if (!el) return;
    var skin = (document.documentElement.dataset.skin || "neon");
    if (skin !== "pixel" || !dg || !dg.map || !dg.map.floors) { el.hidden = true; el.innerHTML = ""; return; }
    var seen = {}, any = false;
    dg.map.floors.forEach(function (row) {
      row.forEach(function (nd) {
        if (!nd || nd.type === "fight") return;
        seen[nd.type] = 1;
        any = true;
      });
    });
    if (!any) { el.hidden = true; el.innerHTML = ""; return; }
    var out = '<b class="lg-ttl">图例</b>';
    LEGEND_ORDER.forEach(function (t) {
      if (!seen[t]) return;
      var info = ROOM_INFO[t];
      if (!info) return;
      out += '<span class="lg-it type-' + t + '" data-type="' + t + '" role="button" tabindex="0"' +
        ' aria-pressed="false" title="' + info.name + " · " + info.desc + '（点一下，地图上同类房间会亮出来）">' +
        '<i class="lg-k">' + info.icon + "</i>" + (LEGEND_SHORT[t] || info.name) + "</span>";
    });
    /* 宽屏才有空位放这句提示，窄屏靠按钮手感自己发现 */
    out += '<span class="lg-hint">点房型 · 地图上同类房间会亮出来</span>';
    el.innerHTML = out;
    el.hidden = false;
    var its = el.querySelectorAll(".lg-it");
    for (var i = 0; i < its.length; i++) {
      (function (it) {
        var t = it.dataset.type;
        var sx = 0, sy = 0, moved = false, upAt = 0;
        var fire = function (ev) {
          if (ev && ev.preventDefault) ev.preventDefault();
          audio();
          toggleLegendHl(t);
        };
        it.addEventListener("pointerdown", function (e) { sx = e.clientX; sy = e.clientY; moved = false; upAt = 0; });
        it.addEventListener("pointermove", function (e) {
          if (Math.abs(e.clientX - sx) > 10 || Math.abs(e.clientY - sy) > 10) moved = true;
        });
        it.addEventListener("pointerup", function (e) {
          if (moved) return;
          upAt = Date.now();   /* 记住这次手势，挡掉紧跟其后的合成 click */
          fire(e);
        });
        it.addEventListener("click", function (e) {
          if (Date.now() - upAt < 120) return;   /* 已经由 pointerup 处理过 */
          fire(e);
        });
        it.addEventListener("keydown", function (ev) {
          if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); toggleLegendHl(t); }
        });
      })(its[i]);
    }
    applyLegendHl();
  }

  function renderMap(hint) {
    legendHl = null;
    var dg = RUN.dg, map = dg.map;
    if (!map) return;
    saveLevelRun();   /* 站在地图上的每一刻都记一笔：关卡进度和金币不会蒸发 */

    var zone = forcedZone() || zoneOf();
    $("dgTitle").textContent = dg.endless
      ? "深渊 · 第 " + ((dg.depth || 0) + 1) + " 层"
      : (FORCE_ZONE && zone
        ? "第 " + RUN.level + " 关 · " + zone.name + "样板"
        : (zone && zone.id === "lava"
          ? "第 " + RUN.level + " 关 · " + zone.name
          : "第 " + RUN.level + " 关 · 地牢" + (zone ? " · " + zone.name : "")));
    $("dgStep").textContent = dg.endless
      ? "已过 " + dg.depth + " 房 · 遗物 " + RUN.relics.length + "/" + RUN.relicCap
      : "余 " + dg.pool.length + " 词 · 遗物 " + RUN.relics.length + "/" + RUN.relicCap;
    var nx = nextStepHint();
    $("dgHint").textContent = (hint || "选一个房间往上走") + (nx ? " · " + nx : "");
    paintLegend(dg);
    paintReviewHint();
    bookPendingMapHint();
    $("dgGold").textContent = RUN.gold;

    var dots = $("dgHp");
    dots.innerHTML = "";
    for (var i = 0; i < RUN.maxHp; i++) {
      var d = document.createElement("i");
      d.className = "hp-dot" + (i < RUN.hp ? "" : " off");
      dots.appendChild(d);
    }
    renderRelicBar($("dgRelics"), false);
    paintMapSkill();

    /* 深渊：常驻一块「深层强化」面板，工坊拿到的每一项都在明面上 */
    var bb = $("boonBoard");
    if (bb) {
      var boons = dg.endless ? (RUN.boons || []) : [];
      if (boons.length) {
        bb.hidden = false;
        var bl = $("boonList");
        bl.innerHTML = "";
        boons.forEach(function (id) {
          var b = null;
          BOONS.forEach(function (x) { if (x.id === id) b = x; });
          if (!b) return;
          var it = document.createElement("span");
          it.className = "boon-item";
          it.innerHTML =
            '<i class="boon-ic">' + b.icon + "</i>" +
            '<span class="boon-nm">' + b.name + "</span>" +
            '<span class="boon-ds">' + b.desc + "</span>";
          bl.appendChild(it);
        });
      } else {
        bb.hidden = true;
      }
    }

    var box = $("mapCanvas");
    box.innerHTML = "";
    var mz = zoneOf();
    if (mz) box.dataset.zone = mz.id; else delete box.dataset.zone;
    show("s-dungeon");

    box.style.height = "";
    var W = box.clientWidth || 320;
    var boxH = box.clientHeight || 420;
    var F = map.total;
    /* 上下各留够「守关大牌 + 小字」的余量，否则顶层的 Boss 会被画布上沿切头。
       熔窟底部多留一段，给入口断阶和拱门露出轮廓；节点与连线规则不变。 */
    var padTop = 60, padBottom = mapZone() === "lava" ? 100 : 54;
    var rowH = F > 1
      ? Math.min(126, Math.max(84, (Math.max(boxH, 520) - padTop - padBottom) / (F - 1)))
      : 100;
    var H = Math.max(boxH, padTop + (F - 1) * rowH + padBottom);
    box.style.height = H + "px";
    box.style.setProperty("--row-h", rowH.toFixed(1) + "px");

    map.floors.forEach(function (row, f) {
      var n = row.length;
      row.forEach(function (nd, i) {
        nd.x = W * (i + 1) / (n + 1);
        nd.y = H - padBottom - f * rowH;
      });
    });

    box.dataset.zone = mapZone();
    if (TERRAIN_ON) drawTerrain(box, W, H, map, dg, rowH, padBottom, W < 480);

    var NS = "http://www.w3.org/2000/svg";
    /* 顶部一层雾：地图是滚动的，顶层偶尔被切一半，用渐隐把它当作「还在上面」而不是「切坏了」 */
    var fog = document.createElement("div");
    fog.className = "map-fog";
    box.appendChild(fog);
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "map-lines");
    svg.setAttribute("width", W);
    svg.setAttribute("height", H);

    var byId = {};
    map.floors.forEach(function (row) {
      row.forEach(function (nd) { byId[nd.id] = nd; });
    });

    /* 每层一条横向引导线，节点正好压在上面，比背景格线更像地图 */
    map.floors.forEach(function (row) {
      var gy = row[0].y;
      var line = document.createElementNS(NS, "line");
      line.setAttribute("x1", 12);
      line.setAttribute("x2", W - 12);
      line.setAttribute("y1", gy);
      line.setAttribute("y2", gy);
      var hereFloor = dg.cur && dg.cur.f === row[0].f;
      line.setAttribute("class", "map-floorline" + (hereFloor ? " here" : ""));
      svg.appendChild(line);
    });

    map.floors.forEach(function (row) {
      row.forEach(function (nd) {
        nd.edges.forEach(function (toId) {
          var to = byId[toId];
          if (!to) return;

          var p0 = { x: nd.x, y: nd.y };
          var p3 = { x: to.x, y: to.y };
          var midY = (p0.y + p3.y) / 2;
          var p1 = { x: p0.x, y: midY };
          var p2 = { x: p3.x, y: midY };

          var path = document.createElementNS(NS, "path");
          path.setAttribute("d",
            "M" + p0.x + " " + p0.y +
            " C" + p1.x + " " + p1.y + "," + p2.x + " " + p2.y + "," + p3.x + " " + p3.y);

          var past = nd.visited && to.visited;
          var live = !!(dg.cur && dg.cur.id === nd.id);
          var cls = "map-edge";
          if (past) cls += " past";
          if (live) cls += " live";
          else if (!past) cls += " locked";
          path.setAttribute("class", cls);
          svg.appendChild(path);

          /* 箭头贴在曲线靠终点那一段，朝向就是前进方向 */
          var pt = bezAt(p0, p1, p2, p3, 0.6);
          var tg = bezTan(p0, p1, p2, p3, 0.6);
          var ang = Math.atan2(tg.y, tg.x) * 180 / Math.PI;
          var arrow = document.createElementNS(NS, "path");
          arrow.setAttribute("d", "M -4.2 -3.8 L 5.2 0 L -4.2 3.8 Z");
          arrow.setAttribute("transform",
            "translate(" + pt.x.toFixed(2) + " " + pt.y.toFixed(2) + ") rotate(" + ang.toFixed(1) + ")" +
            (live ? " scale(1.35)" : ""));
          arrow.setAttribute("class", "map-arrow" + (live ? " live" : past ? " past" : " locked"));
          svg.appendChild(arrow);
        });
      });
    });
    box.appendChild(svg);

    var avail = availableNodes();

    /* 左侧层号：像地图的刻度，能看出爬了多深 */
    map.floors.forEach(function (row, f) {
      var lab = document.createElement("span");
      lab.className = "map-floor";
      lab.textContent = f + 1;
      lab.style.top = row[0].y + "px";
      box.appendChild(lab);
    });

    map.floors.forEach(function (row) {
      row.forEach(function (nd) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "map-node type-" + nd.type;
        b.style.left = nd.x + "px";
        b.style.top = nd.y + "px";
        b.dataset.id = nd.id;

        if (nd.visited) b.classList.add("visited");
        if (dg.justId && dg.justId === nd.id) b.classList.add("just");
        if (dg.cur && dg.cur.id === nd.id) b.classList.add("here");
        if (avail.indexOf(nd.id) >= 0) b.classList.add("avail");
        else if (!nd.visited) b.classList.add("dim");

        var info = ROOM_INFO[nd.type] || ROOM_INFO.fight;
        b.title = info.name + " · " + info.desc;
        /* 标签优先说「你在哪、下一步能去哪」，剩下的特殊房才写房名；
           战斗房不写字，不然满屏「战斗」 */
        var cap = "";
        if (TERRAIN_ON) {
          if (dg.cur && dg.cur.id === nd.id) cap = '<span class="mn-cap mn-now">现在</span>';
          else if (avail.indexOf(nd.id) >= 0) cap = '<span class="mn-cap mn-next">下一站</span>';
          else if (nd.type !== "fight") cap = '<span class="mn-cap">' + info.name + "</span>";
        } else {
          cap = nd.type !== "fight" ? '<span class="mn-cap">' + info.name + "</span>" : "";
        }
        var tag = nd.type !== "fight" ? '<span class="mn-tag">' + info.icon + "</span>" : "";
        b.innerHTML = roomIcon(nd.type) + tag + cap;

        b.addEventListener("click", function () {
          if (!b.classList.contains("avail")) return;
          audio();
          enterNode(nd);
        });

        box.appendChild(b);
      });
    });

    var focusY = dg.cur ? dg.cur.y : H;
    box.scrollTop = Math.max(0, focusY - box.clientHeight + 90);

    /* 站在地图上就是一次安全的存档点 */
    if (dg.endless) saveEndless();
  }

  /* ---------------- 地形层 ----------------
     纯装饰：岩壁断面、每块房牌下的石台、一条跨层水道和过水的石桥、
     其余路线上的台阶。坐标完全由节点位置推出来，不参与任何判定，
     所以路线、房型、点击范围都不变。 */
  function drawTerrain(box, W, H, map, dg, rowH, padBottom, mobile) {
    var NS = "http://www.w3.org/2000/svg";
    var seedNum = (MAP_SEED || 20261110) + (RUN.level || 0) * 131 +
      ((dg && dg.depth) || 0) * 17 + map.total * 7;
    var rng = mulberry32(seedNum);

    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "map-terrain");
    svg.setAttribute("width", W);
    svg.setAttribute("height", H);
    svg.setAttribute("aria-hidden", "true");

    function mk(tag, attrs) {
      var el = document.createElementNS(NS, tag);
      if (attrs) for (var k in attrs) if (attrs.hasOwnProperty(k)) el.setAttribute(k, attrs[k]);
      svg.appendChild(el);
      return el;
    }

    var F = map.total;
    var yOf = function (f) { return H - padBottom - f * rowH; };

    /* ---- 像素地形：8px 网格、纯矩形与阶梯折线，配色交给 styles.css ----
       洞穴：阶梯侧壁 / 分段岩层台 / 壁龛台阶 / 河道岸石 / 石桥
       熔窟：阶梯侧壁 / 玄武岩台 / 壁龛台阶 / 熔沟飞溅 / 铁桥 */
    function drawPixelTerrain(zone) {
      var U = 8;
      function sn(v) { return Math.round(v / U) * U; }
      var isMobile = W < 480;
      var edgeIn = sn(wallW * 0.62);
      var lava = zone === "lava";
      var fog = zone === "fog";
      var vo = zone === "void";
      var tz = lava ? " lz" : (fog ? " fz" : (vo ? " vz" : ""));
      var byId = {};
      map.floors.forEach(function (row) { row.forEach(function (nd) { byId[nd.id] = nd; }); });

      var riverSlot = [1, 3][Math.floor(rng() * 2)];
      var xr = W * (riverSlot + 0.5) / 5;
      var wr = sn(isMobile ? 18 : 28);
      function chanX(y) { return xr + Math.sin(y / 58 + 0.6) * (isMobile ? 6 : 10); }

      var topY = H;
      map.floors.forEach(function (row) { if (row[0].y < topY) topY = row[0].y; });

      /* 1 侧壁：一级一级往里收 */
      [-1, 1].forEach(function (side) {
        var pts = [];
        var y = H;
        var cx = side > 0 ? W - sn(wallW * (0.55 + rng() * 0.35))
          : sn(wallW * (0.55 + rng() * 0.35));
        pts.push({ x: cx, y: H });
        while (y > -U) {
          y -= U * (2 + Math.floor(rng() * 3));
          if (y < -U) y = -U;
          pts.push({ x: cx, y: y });
          cx = side > 0 ? W - sn(wallW * (0.45 + rng() * 0.45))
            : sn(wallW * (0.45 + rng() * 0.45));
          pts.push({ x: cx, y: y });
        }
        var d = side > 0 ? ("M" + W + " " + H) : ("M0 " + H);
        pts.forEach(function (p) { d += " L" + p.x + " " + p.y; });
        d += side > 0 ? (" L" + W + " 0 Z") : " L0 0 Z";
        mk("path", { d: d, "class": "terr-px-wall" + (side > 0 ? " r" : " l") + tz });

        var rim = "M" + pts[0].x + " " + pts[0].y;
        for (var i = 1; i < pts.length; i++) rim += " L" + pts[i].x + " " + pts[i].y;
        mk("path", { d: rim, "class": "terr-px-wall-lip" + tz });

        /* 侧壁上再压几道横向岩层，断面别太干净 */
        for (var ly = sn(rng() * 40 + 20); ly < H - 16; ly += sn(U * (4 + rng() * 4))) {
          var lw = sn(6 + rng() * 10);
          var lx2 = side > 0 ? W - lw : 0;
          mk("rect", { x: lx2, y: ly, width: lw, height: 4, "class": "terr-px-wall-seam" + tz });
        }
      });

      /* 2 岩层台：左右各一段，别整条横贯 */
      map.floors.forEach(function (row) {
        var y = row[0].y;
        var ledge = (isMobile ? 44 : 130) + rng() * (isMobile ? 20 : 50);
        [{ x0: -8, x1: wallW * 0.5 + ledge }, { x0: W - wallW * 0.5 - ledge, x1: W + 8 }].forEach(function (seg) {
          var x0 = sn(Math.max(edgeIn, seg.x0));
          var x1 = sn(Math.min(W - edgeIn + 16, seg.x1));
          if (x1 - x0 < 32) return;
          var top = sn(y - rowH * (0.33 + rng() * 0.04));
          var hgt = sn(rowH * 0.3) + 4;
          mk("rect", { x: x0, y: top, width: x1 - x0, height: hgt, "class": "terr-px-slab" + tz });
          for (var lx = x0; lx < x1; lx += 24) {
            if (rng() < 0.14) continue;
            mk("rect", {
              x: lx, y: top, width: Math.min(24, x1 - lx) - (rng() < 0.3 ? 8 : 0),
              height: 2, "class": "terr-px-slab-lip" + tz
            });
          }
          mk("rect", { x: x0, y: top + hgt, width: x1 - x0, height: 4, "class": "terr-px-slab-shade" });
          [10, 20].forEach(function (dy) {
            if (hgt < dy + 6) return;
            for (var bx = x0 + 8; bx < x1 - 12; bx += 40) {
              if (rng() < 0.25) continue;
              mk("rect", {
                x: bx, y: top + dy, width: Math.min(28, x1 - bx - 8),
                height: 2, "class": "terr-px-bandline" + tz
              });
            }
          });
          for (var c = 0; c < 2; c++) {
            var cxx = sn(x0 + 24 + rng() * Math.max(8, x1 - x0 - 48));
            mk("rect", {
              x: cxx, y: top + 6, width: 4, height: sn(8 + rng() * 10),
              "class": "terr-px-bandcrack"
            });
          }
          for (var rb = 0; rb < 3; rb++) {
            mk("rect", {
              x: sn(x0 + 12 + rng() * Math.max(8, x1 - x0 - 24)), y: top + hgt - 6,
              width: 8, height: 4, "class": "terr-px-rubble" + tz
            });
          }
          /* 台面上沿撒一层苔点/矿点，四区分开 */
          for (var mp = 0; mp < 3; mp++) {
            mk("rect", {
              x: sn(x0 + 8 + rng() * Math.max(8, x1 - x0 - 16)), y: top + 2,
              width: 4, height: rng() < 0.4 ? 4 : 2,
              "class": lava ? "terr-px-moss lz dim" : (fog ? "terr-px-moss fz" : (vo ? "terr-px-moss vz" : "terr-px-moss"))
            });
          }
        });
      });

      /* 3 壁龛 + 三级台阶（房间像凿进岩壁） */
      map.floors.forEach(function (row) {
        row.forEach(function (nd) {
          var half = nd.type === "guard" ? (isMobile ? 29 : 34) : (isMobile ? 24 : 28);
          var nw = sn(half * 2 + (isMobile ? 14 : 18));
          var nx = sn(nd.x - nw / 2);
          var ny = sn(nd.y - nw / 2);
          mk("rect", { x: nx, y: ny, width: nw, height: nw, "class": "terr-px-niche" + tz });
          mk("rect", { x: nx, y: ny, width: nw, height: 2, "class": "terr-px-niche-edge" + tz });
          mk("rect", { x: nx, y: ny + nw - 2, width: nw, height: 2, "class": "terr-px-niche-edge" + tz });
          mk("rect", { x: nx, y: ny, width: 2, height: nw, "class": "terr-px-niche-edge" + tz });
          mk("rect", { x: nx + nw - 2, y: ny, width: 2, height: nw, "class": "terr-px-niche-edge" + tz });
          /* 龛口上方压一道门楣石，守关的更厚一层 */
          if (nd.type === "guard") {
            mk("rect", { x: nx - 4, y: ny - 4, width: nw + 8, height: 4, "class": "terr-px-lintel" + tz });
          }

          if ((lava || vo) && nd.type === "guard") {
            mk("rect", {
              x: sn(nd.x - (nw + 24) / 2), y: sn(nd.y - (nw + 24) / 2),
              width: nw + 24, height: nw + 24, "class": "terr-px-glow" + tz
            });
            mk("rect", {
              x: sn(nd.x - (nw + 48) / 2), y: sn(nd.y - (nw + 48) / 2),
              width: nw + 48, height: nw + 48, "class": "terr-px-glow far" + tz
            });
          }

          var baseY = sn(nd.y + half + 1);
          [[nw + 8, 0], [nw + 16, 8], [nw + 24, 16]].forEach(function (s, i) {
            var w = s[0], oy = s[1];
            mk("rect", {
              x: sn(nd.x - w / 2), y: baseY + oy, width: w, height: U,
              "class": "terr-px-step" + (i ? " b" : "") + tz
            });
            if (!i) {
              mk("rect", {
                x: sn(nd.x - w / 2) + 6, y: baseY, width: w - 12, height: 2,
                "class": "terr-px-step-lip" + (lava ? " hot" : (vo ? " cold" : (fog ? " fog" : "")))
              });
            }
          });

          /* 台阶两侧各一块碎石，别让台阶悬空 */
          [0, 1].forEach(function (sd) {
            var ex = sd ? sn(nd.x + (nw + 24) / 2) - 4 : sn(nd.x - (nw + 24) / 2);
            mk("rect", { x: ex, y: baseY + 8, width: 8, height: 6, "class": "terr-px-rubble" + tz });
          });
        });
      });

      /* 4 水道 / 熔沟：一摞 8px 方块，左右按正弦抖 */
      for (var yy = 0; yy < H; yy += U) {
        var cx0 = chanX(yy + U / 2);
        var bx0 = sn(cx0 - wr / 2);
        mk("rect", { x: bx0 - 4, y: yy, width: wr + 8, height: U + 1, "class": "terr-px-channel-bed" + tz });
        mk("rect", { x: bx0, y: yy, width: wr, height: U + 1, "class": "terr-px-channel" + tz });
        mk("rect", { x: bx0, y: yy, width: 4, height: U + 1, "class": "terr-px-channel-edge" + tz });
        mk("rect", { x: bx0 + wr - 4, y: yy, width: 4, height: U + 1, "class": "terr-px-channel-edge" + tz });
        if (lava) {
          mk("rect", { x: bx0 + 4, y: yy + 2, width: wr - 8, height: 4, "class": "terr-px-magma" });
        } else if (Math.round(yy / U) % 2 === 0) {
          mk("rect", { x: bx0 + 4, y: yy + 2, width: wr - 8, height: 4, "class": "terr-px-current" + tz });
        }
        if (!lava && Math.round(yy / U) % 3 === 0) {
          mk("rect", { x: sn(cx0) - 6, y: yy + 4, width: 12, height: 2, "class": "terr-px-ripple" + tz });
        }
        if (lava && Math.round(yy / U) % 4 === 0) {
          mk("rect", {
            x: sn(cx0 - 4 + rng() * 8), y: yy + 2, width: 4, height: 4,
            "class": "terr-px-ember"
          });
        }
        if (!lava && Math.round(yy / U) % 5 === 0) {
          mk("rect", { x: bx0 - 8, y: yy + 5, width: 4, height: 4, "class": "terr-px-pebble" + tz });
          mk("rect", { x: bx0 + wr + 4, y: yy + 3, width: 4, height: 4, "class": "terr-px-pebble" + tz });
        }
      }

      /* 5 桥：跨过河心的连线铺一座；走向斜的就铺成阶梯，不再一律横平 */
      map.floors.forEach(function (row) {
        row.forEach(function (nd) {
          if (!nd.edges) return;
          nd.edges.forEach(function (toId) {
            var to = byId[toId];
            if (!to || to.f !== nd.f + 1) return;
            if (!(Math.min(nd.x, to.x) <= xr && Math.max(nd.x, to.x) >= xr)) return;
            var dx = to.x - nd.x, dy = to.y - nd.y;
            var t2 = Math.abs(dx) < 1 ? 0.5 : (xr - nd.x) / dx;
            if (t2 < 0 || t2 > 1) t2 = 0.5;
            var cy = sn(nd.y + dy * t2);
            var cx2 = sn(chanX(cy));
            var bw = wr + U * 2;
            var stepped = Math.abs(dx) >= U * 3 && Math.abs(dy) >= U * 3;

            if (!stepped) {
              mk("rect", { x: cx2 - bw / 2 - 8, y: cy - 6, width: 8, height: 12, "class": "terr-px-bridge-abut" + tz });
              mk("rect", { x: cx2 + bw / 2, y: cy - 6, width: 8, height: 12, "class": "terr-px-bridge-abut" + tz });
              mk("rect", { x: cx2 - bw / 2, y: cy - 5, width: bw, height: 10, "class": "terr-px-bridge-deck" + tz });
              for (var px = cx2 - bw / 2 + 4; px < cx2 + bw / 2 - 2; px += 6) {
                mk("rect", { x: px, y: cy - 4, width: 1, height: 8, "class": "terr-px-bridge-plank" });
              }
              mk("rect", { x: cx2 - bw / 2, y: cy - 4, width: bw, height: 2, "class": "terr-px-bridge-rail" + tz });
              mk("rect", { x: cx2 - bw / 2, y: cy + 2, width: bw, height: 2, "class": "terr-px-bridge-rail" + tz });
              if (lava) {
                mk("rect", { x: cx2 - bw / 2 + 4, y: cy - 6, width: 4, height: 4, "class": "terr-px-rivet" });
                mk("rect", { x: cx2 + bw / 2 - 8, y: cy + 2, width: 4, height: 4, "class": "terr-px-rivet" });
              }
              return;
            }

            var dist = Math.sqrt(dx * dx + dy * dy) || 1;
            var span = Math.min(0.3, (bw / 2 + 10) / dist);
            var t0 = Math.max(0, t2 - span), t1 = Math.min(1, t2 + span);
            var n = Math.max(2, Math.round((t1 - t0) * dist / U));
            for (var s = 0; s <= n; s++) {
              var tt = t0 + (t1 - t0) * (s / n);
              var sx = sn(nd.x + dx * tt), sy = sn(nd.y + dy * tt);
              mk("rect", { x: sx - 5, y: sy - 4, width: 10, height: 8, "class": "terr-px-bridge-deck step" + tz });
              mk("rect", { x: sx - 5, y: sy - 4, width: 10, height: 2, "class": "terr-px-bridge-rail" + tz });
              mk("rect", { x: sx - 5, y: sy + 2, width: 10, height: 2, "class": "terr-px-bridge-rail" + tz });
              if (lava) {
                mk("rect", { x: sx - 1, y: sy - 1, width: 2, height: 2, "class": "terr-px-rivet" });
              }
            }
            mk("rect", {
              x: sn(nd.x + dx * t0) - 5, y: sn(nd.y + dy * t0) - 6, width: 10, height: 12,
              "class": "terr-px-bridge-abut" + tz
            });
            mk("rect", {
              x: sn(nd.x + dx * t1) - 5, y: sn(nd.y + dy * t1) - 6, width: 10, height: 12,
              "class": "terr-px-bridge-abut" + tz
            });
          });
        });
      });

      /* 6 岩柱与裂缝 */
      [-1, 1].forEach(function (side) {
        for (var c = 0; c < 3; c++) {
          var ch = U * (3 + Math.floor(rng() * 3));
          var ccx = side > 0 ? W - sn(wallW * (0.95 + rng() * 0.5)) : sn(wallW * (0.95 + rng() * 0.5));
          var ccy = sn(24 + rng() * (H - 80));
          mk("rect", { x: ccx - 4, y: ccy, width: 8, height: ch, "class": "terr-px-column" + tz });
          mk("rect", { x: ccx - 8, y: ccy - 4, width: 16, height: 4, "class": "terr-px-column-cap" + tz });
          mk("rect", { x: ccx - 4, y: ccy + ch / 2, width: 3, height: 4, "class": "terr-px-column-seam" + tz });
        }
      });
      for (var k2 = 0; k2 < 4; k2++) {
        var side2 = rng() < 0.5 ? -1 : 1;
        var fx = side2 > 0 ? W - sn(wallW * (0.3 + rng() * 0.6)) : sn(wallW * (0.3 + rng() * 0.6));
        var fy = sn(rng() * (H - 60));
        mk("rect", {
          x: fx - 2, y: fy, width: 4, height: U * (2 + Math.floor(rng() * 2)),
          "class": "terr-px-crack" + tz
        });
      }

      /* 7 穹顶：顶上一排钟乳石，只有头顶真有空档才画 */
      if (topY > U * 7) {
        for (var cx3 = -8; cx3 < W + 8; cx3 += U) {
          if (rng() < 0.42) continue;
          mk("rect", {
            x: cx3, y: 0, width: U, height: U * (1 + Math.floor(rng() * 2)),
            "class": "terr-px-ceiling" + tz
          });
        }
        mk("rect", { x: 0, y: 8, width: W, height: 2, "class": "terr-px-ceiling-lip" + tz });
        for (var cx4 = 12; cx4 < W - 8; cx4 += sn(26 + rng() * 30)) {
          var sh = U * (1 + Math.floor(rng() * 3));
          mk("rect", { x: sn(cx4), y: 8, width: U, height: sh, "class": "terr-px-stalactite" + tz });
          mk("rect", { x: sn(cx4), y: 8 + sh - 4, width: U, height: 4, "class": "terr-px-stalactite-tip" + tz });
        }
      }

      /* 8 区域性格：熔瀑 / 海雾木桩 / 星点晶簇 / 苔痕 */
      if (lava) {
        [-1, 1, rng() < 0.5 ? -1 : 1].forEach(function (side) {
          var fx2 = side > 0 ? W - sn(wallW * (0.66 + rng() * 0.18)) : sn(wallW * (0.66 + rng() * 0.18));
          var fy2 = sn(40 + rng() * (H - 180));
          var fh = sn(U * (5 + Math.floor(rng() * 5)));
          mk("rect", { x: fx2 - 4, y: fy2, width: 8, height: fh, "class": "terr-px-fall lz" });
          mk("rect", { x: fx2 - 4, y: fy2, width: 2, height: fh, "class": "terr-px-fall-edge lz" });
          for (var fy3 = fy2; fy3 < fy2 + fh - 4; fy3 += U) {
            mk("rect", {
              x: fx2 - 4 + (rng() < 0.5 ? 0 : 4), y: fy3 + (rng() < 0.5 ? 4 : 0),
              width: 4, height: 4, "class": "terr-px-fall-spark lz"
            });
          }
          mk("rect", { x: fx2 - 8, y: fy2 + fh, width: 16, height: 8, "class": "terr-px-fall-pool lz" });
        });
      }
      if (fog) {
        for (var mb = 0; mb < 5; mb++) {
          mk("rect", {
            x: 0, y: sn(24 + rng() * (H - 64)), width: W,
            height: sn(8 + rng() * 10), "class": "terr-px-mist"
          });
        }
        for (var mw = 0; mw < 3; mw++) {
          var mwy = sn(40 + rng() * (H - 100));
          mk("rect", {
            x: sn(chanX(mwy) - wr / 2 - 12), y: mwy, width: wr + 24,
            height: sn(12 + rng() * 8), "class": "terr-px-mist wet"
          });
        }
        for (var py2 = 20; py2 < H - 24; py2 += sn(58 + rng() * 40)) {
          mk("rect", { x: sn(chanX(py2) - wr / 2 - 12), y: py2, width: 6, height: 14, "class": "terr-px-piling fz" });
          mk("rect", { x: sn(chanX(py2) + wr / 2 + 6), y: py2 + 4, width: 6, height: 14, "class": "terr-px-piling fz" });
        }
      }
      if (vo) {
        for (var st = 0; st < 46; st++) {
          var big = rng() < 0.34;
          mk("rect", {
            x: sn(rng() * W), y: sn(rng() * H), width: big ? 4 : 2, height: big ? 4 : 2,
            "class": "terr-px-star" + (big ? " big" : "")
          });
        }
        for (var sc = 0; sc < 3; sc++) {
          var scx = sn(24 + rng() * (W - 48)), scy = sn(30 + rng() * (H - 60));
          [[0, 0], [4, 2], [2, 6], [-4, 4]].forEach(function (o) {
            mk("rect", {
              x: scx + o[0], y: scy + o[1], width: 2, height: 2, "class": "terr-px-star"
            });
          });
        }
        for (var cr = 0; cr < 5; cr++) {
          var cs = rng() < 0.5 ? -1 : 1;
          var cxp = cs > 0 ? W - sn(14 + rng() * 26) : sn(14 + rng() * 26);
          var cyp = sn(30 + rng() * (H - 80));
          mk("rect", { x: cxp, y: cyp, width: 4, height: 12, "class": "terr-px-crystal vz" });
          mk("rect", { x: cxp - 4, y: cyp + 4, width: 4, height: 8, "class": "terr-px-crystal vz dim" });
        }
      }
      if (!lava && !fog && !vo) {
        for (var md = 0; md < 20; md++) {
          mk("rect", { x: sn(rng() * W), y: sn(rng() * H), width: 4, height: 2, "class": "terr-px-moss" });
        }
      }
    }
    /* 岩壁色带：贴着画布两侧，越靠外越暗 */
    var defs = document.createElementNS(NS, "defs");
    svg.appendChild(defs);
    function addGrad(id, x1, x2, stops, y1, y2) {
      var g = document.createElementNS(NS, "linearGradient");
      g.setAttribute("id", id);
      g.setAttribute("gradientUnits", "userSpaceOnUse");
      g.setAttribute("x1", x1); g.setAttribute("x2", x2);
      g.setAttribute("y1", y1 == null ? 0 : y1);
      g.setAttribute("y2", y2 == null ? 0 : y2);
      stops.forEach(function (c, i) {
        var st = document.createElementNS(NS, "stop");
        st.setAttribute("offset", (i / (stops.length - 1)).toFixed(3));
        st.setAttribute("stop-color", c);
        g.appendChild(st);
      });
      defs.appendChild(g);
    }

    var wallW = Math.min(mobile ? 46 : 96, Math.max(20, W * 0.115));
    addGrad("wt-rock-l", 0, wallW * 0.95, ["#0a0e16", "#1b2434", "#3a4760"]);
    addGrad("wt-rock-r", W, W - wallW * 0.95, ["#0a0e16", "#1b2434", "#3a4760"]);

    /* 像素画风：地形另画一套 8px 对齐的方块，不再用圆角岩体路径。
       只换画法，不动任何判定；切回霓虹仍然走下面的老路径。 */
    var zoneId = mapZone();
    if (document.documentElement.getAttribute("data-skin") === "pixel") {
      drawPixelTerrain(zoneId);
      box.appendChild(svg);
      return;
    }

    /* 左右岩壁：凿开的断面。控制点密一点、抖动小一点，边缘才像岩体不像锯齿。 */
    if (zoneId === "lava") {
      drawLavaTerrain();
      box.appendChild(svg);
      return;
    }

    /* 熔窟地貌：断裂的玄武岩台 + 烧红的沟 + 架在沟上的铁桥。
       坐标仍从节点推出来，只换画法，不动任何判定。 */
    function drawLavaTerrain() {
      var mz = W < 480;
      addGrad("wt-lrock-l", 0, wallW * 0.95, ["#070607", "#1b1413", "#3b2c25"]);
      addGrad("wt-lrock-r", W, W - wallW * 0.95, ["#070607", "#1b1413", "#3b2c25"]);
      addGrad("wt-basalt", 0, 0, ["#2c2420", "#191311", "#0b0808"], 0, H);

      var byId = {};
      map.floors.forEach(function (row) { row.forEach(function (nd) { byId[nd.id] = nd; }); });
      var guardNode = null;
      map.floors.forEach(function (row) {
        row.forEach(function (nd) { if (nd.type === "guard") guardNode = nd; });
      });

      function lavaWall(side) {
        var pts = [], step = 26;
        for (var y = H + 20; y >= -20; y -= step) {
          var x = wallW * (0.6 + rng() * 0.32);
          pts.push({ x: side > 0 ? W - x : x, y: y });
        }
        var d = side > 0 ? "M" + W + " " + H : "M0 " + H;
        pts.forEach(function (p) { d += " L" + p.x.toFixed(1) + " " + p.y.toFixed(1); });
        d += side > 0 ? " L" + W + " 0 Z" : " L0 0 Z";
        mk("path", { d: d, class: "terr-wall", fill: "url(#wt-lrock-" + (side > 0 ? "r" : "l") + ")" });
        var rim = "M" + pts[0].x.toFixed(1) + " " + pts[0].y.toFixed(1);
        pts.forEach(function (p, i) { if (i) rim += " L" + p.x.toFixed(1) + " " + p.y.toFixed(1); });
        mk("path", { d: rim, class: "terr-rim lava" });
        [9, 19].forEach(function (inset) {
          mk("path", { d: rim, class: "terr-contour lava", transform: "translate(" + (side > 0 ? inset : -inset) + " 0)" });
        });
        for (var c = 0; c < 5; c++) {
          var cx = wallW * (0.18 + rng() * 0.55);
          var cy = 28 + rng() * (H - 60);
          mk("line", {
            class: "terr-column",
            x1: (side > 0 ? W - cx : cx).toFixed(1), x2: (side > 0 ? W - cx - 2 : cx + 2).toFixed(1),
            y1: cy.toFixed(1), y2: (cy + 14 + rng() * 24).toFixed(1)
          });
        }
        for (var c2 = 0; c2 < 4; c2++) {
          var fy = 24 + rng() * (H - 48);
          var fx = wallW * (0.2 + rng() * 0.5);
          mk("line", {
            class: "terr-crack lava",
            x1: (side > 0 ? W - fx : fx).toFixed(1), x2: (side > 0 ? W - fx - 8 : fx + 8).toFixed(1),
            y1: fy.toFixed(1), y2: (fy + 3 + rng() * 4).toFixed(1)
          });
        }
      }
      lavaWall(-1);
      lavaWall(1);

      /* 玄武岩台：两段错开的断块，断口是折线 */
      /* 玄武岩台：每层左右各两块错开的断块，断口留 3px 热缝 */
      map.floors.forEach(function (row) {
        var y = row[0].y;
        [-1, 1].forEach(function (side) {
          var inward = side < 0 ? 1 : -1;
          var edge = side < 0 ? -8 : W + 8;
          var len = (mz ? 54 : 145) + rng() * (mz ? 22 : 55);
          var xEnd = side < 0 ? wallW * 0.35 + len : W - wallW * 0.35 - len;
          var xMid = edge + inward * (len * 0.46);
          var gx = xMid + inward * 3;
          var top1 = y - rowH * (0.30 + rng() * 0.03);
          var top2 = top1 + 4 + rng() * 7;
          var top2b = top2 + 2 + rng() * 4;
          var bot = y + rowH * (0.22 + rng() * 0.04);
          var bot2 = bot - 2 - rng() * 4;
          var dA = "M" + edge + " " + (top1 - 8).toFixed(1);
          dA += " L" + (edge + inward * 10).toFixed(1) + " " + top1.toFixed(1);
          dA += " L" + xMid.toFixed(1) + " " + top2.toFixed(1);
          dA += " L" + xMid.toFixed(1) + " " + (bot + 1).toFixed(1);
          dA += " L" + (edge + inward * 18).toFixed(1) + " " + (bot + 4).toFixed(1);
          dA += " L" + edge + " " + (bot + 9).toFixed(1) + " Z";
          var dB = "M" + gx.toFixed(1) + " " + top2b.toFixed(1);
          dB += " L" + xEnd.toFixed(1) + " " + (top2 - 2).toFixed(1);
          dB += " L" + (xEnd + inward * 7).toFixed(1) + " " + (bot2 - 2).toFixed(1);
          dB += " L" + gx.toFixed(1) + " " + (bot2 + 3).toFixed(1) + " Z";
          mk("path", { d: dA, class: "lava-slab", fill: "url(#wt-basalt)" });
          mk("path", { d: dB, class: "lava-slab", fill: "url(#wt-basalt)" });
          mk("path", {
            d: "M" + (edge + inward * 10).toFixed(1) + " " + top1.toFixed(1) +
              " L" + xMid.toFixed(1) + " " + top2.toFixed(1),
            class: "lava-slab-lip"
          });
          mk("path", {
            d: "M" + gx.toFixed(1) + " " + top2b.toFixed(1) +
              " L" + xEnd.toFixed(1) + " " + (top2 - 2).toFixed(1),
            class: "lava-slab-lip"
          });
          mk("line", {
            class: "lava-seam",
            x1: gx.toFixed(1), x2: gx.toFixed(1),
            y1: top2b.toFixed(1), y2: (bot2 + 1).toFixed(1)
          });
          for (var f = 0; f < 2; f++) {
            var fx = edge + inward * (22 + rng() * Math.max(8, len - 30));
            mk("line", {
              class: "lava-fract",
              x1: fx.toFixed(1), y1: (top2 + 3).toFixed(1),
              x2: (fx + inward * (3 + rng() * 5)).toFixed(1), y2: (bot - 2).toFixed(1)
            });
          }
          for (var r2 = 0; r2 < 2; r2++) {
            var rx = xEnd - inward * (8 + rng() * 18);
            mk("rect", {
              class: "lava-rubble",
              x: Math.min(rx, rx + inward * 7).toFixed(1), y: (bot + 2 + rng() * 5).toFixed(1),
              width: (5 + rng() * 4).toFixed(1), height: (3 + rng() * 3).toFixed(1)
            });
          }
        });
      });

      /* 熔岩沟：比苔穴的水道宽一点，中间一条亮芯 */
      var riverSlot = [1, 3][Math.floor(rng() * 2)];
      var xr = W * (riverSlot + 0.5) / 5;
      var wr = mz ? 20 : 30;
      var rPts = [];
      for (var ry = -6; ry <= H + 6; ry += 22) {
        rPts.push({ x: xr + Math.sin(ry / 58 + 0.6) * (mz ? 6 : 10), y: ry });
      }
      function riverPath(pad) {
        var d = "M";
        rPts.forEach(function (p, i) { d += (i ? " L" : "") + (p.x - wr / 2 - pad).toFixed(1) + " " + p.y.toFixed(1); });
        for (var i = rPts.length - 1; i >= 0; i--) {
          d += " L" + (rPts[i].x + wr / 2 + pad).toFixed(1) + " " + rPts[i].y.toFixed(1);
        }
        return d + " Z";
      }
      addGrad("wt-lava", xr - wr / 2, xr + wr / 2, ["#3a0d05", "#a6380e", "#ffb24a", "#a6380e", "#3a0d05"]);
      addGrad("wt-lava-core", xr - wr * 0.22, xr + wr * 0.22, ["#7a2408", "#ffd28a", "#fff3cf", "#ffd28a", "#7a2408"]);
      mk("path", { class: "lava-crust", d: riverPath(6) });
      mk("path", { class: "lava-river", d: riverPath(0), fill: "url(#wt-lava)" });
      mk("path", { class: "lava-core", d: riverPath(-wr * 0.16), fill: "url(#wt-lava-core)" });
      [1, -1].forEach(function (sign) {
        var d = "M";
        rPts.forEach(function (p, i) { d += (i ? " L" : "") + (p.x + sign * (wr / 2 + 3)).toFixed(1) + " " + p.y.toFixed(1); });
        mk("path", { class: "lava-bank", d: d });
      });
      for (var cr = 0; cr < 9; cr++) {
        var cy2 = 18 + rng() * (H - 36);
        var cx2 = xr + Math.sin(cy2 / 58 + 0.6) * (mz ? 5 : 8);
        mk("line", {
          class: "lava-crack",
          x1: (cx2 + (rng() > 0.5 ? 1 : -1) * (wr / 2 + 2)).toFixed(1), x2: (cx2 + (rng() > 0.5 ? 1 : -1) * (wr / 2 + 9)).toFixed(1),
          y1: cy2.toFixed(1), y2: (cy2 + 2 + rng() * 3).toFixed(1)
        });
      }
      for (var bub = 0; bub < 8; bub++) {
        var by2 = 20 + rng() * (H - 40);
        mk("ellipse", {
          class: "lava-bubble",
          cx: (xr + Math.sin(by2 / 58 + 0.6) * (mz ? 4 : 7) + (rng() - 0.5) * (wr * 0.5)).toFixed(1),
          cy: by2.toFixed(1), rx: (1.4 + rng() * 1.8).toFixed(1), ry: (1 + rng() * 1.2).toFixed(1)
        });
      }

      /* 熔窟的开头：最底层一条断裂石阶，往下一路收进烧黑的窄拱门。
         只落在底部中央、避开熔岩沟；节点和判定都不动。 */
      (function lavaEntrance() {
        if (!map.floors.length) return;
        var yRow = map.floors[0][0].y;
        var base = H - 8;
        var x0 = W * 0.5;
        var aw = Math.min(mz ? 82 : 108, W * 0.31);
        var top = Math.min(base - 52, yRow + rowH * 0.5);
        var d = "M" + (x0 - aw / 2).toFixed(1) + " " + base.toFixed(1);
        d += " L" + (x0 - aw / 2 - 7).toFixed(1) + " " + (top + 18).toFixed(1);
        d += " Q" + (x0 - aw / 2 + 3).toFixed(1) + " " + (top - 1).toFixed(1) + " " + x0.toFixed(1) + " " + top.toFixed(1);
        d += " Q" + (x0 + aw / 2 - 3).toFixed(1) + " " + (top - 1).toFixed(1) + " " + (x0 + aw / 2 + 7).toFixed(1) + " " + (top + 18).toFixed(1);
        d += " L" + (x0 + aw / 2).toFixed(1) + " " + base.toFixed(1) + " Z";
        /* 门口底部留一口热气，让拱门在黑岩里读得出轮廓，但不把底部照亮成一片橙。 */
        mk("ellipse", {
          class: "lava-mouth-glow",
          cx: x0.toFixed(1), cy: (base - 8).toFixed(1),
          rx: (aw * 0.62).toFixed(1), ry: 24
        });
        mk("path", { class: "lava-mouth", d: d });
        [-1, 1].forEach(function (sd) {
          var jx = x0 + sd * (aw / 2 + 5);
          mk("rect", {
            class: "lava-jamb",
            x: (jx - 4).toFixed(1), y: (top + 6).toFixed(1),
            width: 8, height: (base - top).toFixed(1), rx: 1.5
          });
          mk("line", {
            class: "lava-jamb-crack",
            x1: (jx + sd * 1).toFixed(1), x2: (jx + sd * 3).toFixed(1),
            y1: (top + 16).toFixed(1), y2: (base - 8).toFixed(1)
          });
        });
        mk("rect", {
          class: "lava-lintel",
          x: (x0 - aw / 2 - 11).toFixed(1), y: (top - 3).toFixed(1),
          width: (aw + 22).toFixed(1), height: 6, rx: 1
        });
        for (var st = 0; st < 4; st++) {
          var sy = base - 4 - st * 8;
          var sw = (aw + 40) - st * 7;
          var sx = x0 - sw / 2 + (st % 2 ? -5 : 4) + (rng() - 0.5) * 3;
          var pieces = st === 1 ? 3 : 2;
          for (var pc = 0; pc < pieces; pc++) {
            var pwid = sw / pieces;
            var px = sx + pc * pwid + (rng() - 0.5) * 2;
            mk("rect", {
              class: "lava-entry-step",
              x: px.toFixed(1), y: (sy + (rng() - 0.5) * 2).toFixed(1),
              width: (pwid - 4).toFixed(1), height: 4.5, rx: 1
            });
            if (pc < pieces - 1) {
              mk("line", {
                class: "lava-entry-notch",
                x1: (px + pwid - 5).toFixed(1), x2: (px + pwid - 1).toFixed(1),
                y1: (sy + 2).toFixed(1), y2: (sy + 2).toFixed(1)
              });
            }
          }
        }
        for (var rb = 0; rb < 4; rb++) {
          var rbx = x0 + (rng() - 0.5) * (aw + 50);
          mk("rect", {
            class: "lava-rubble",
            x: rbx.toFixed(1), y: (base - 3 + rng() * 2).toFixed(1),
            width: (4 + rng() * 4).toFixed(1), height: (2 + rng() * 2).toFixed(1)
          });
        }
      })();

      /* 熔窟的收束：最上层把守关门嵌进一整块玄武岩壁，
         两侧门柱、门楣和门槛都用同一套岩石 + 铁铆钉。 */
      (function lavaGateHouse() {
        if (!guardNode) return;
        var gx = guardNode.x, gy = guardNode.y;
        var pw = Math.min(mz ? 150 : 196, W * (mz ? 0.42 : 0.34));
        var ph = gy + (mz ? 37 : 45);
        var top = 0;
        var wall = "M" + (gx - pw / 2 - 12).toFixed(1) + " " + top;
        wall += " L" + (gx + pw / 2 + 12).toFixed(1) + " " + top;
        wall += " L" + (gx + pw / 2 + 5).toFixed(1) + " " + (ph - 14).toFixed(1);
        wall += " L" + (gx + pw / 2 - 4).toFixed(1) + " " + ph.toFixed(1);
        wall += " L" + (gx + pw / 2 - 18).toFixed(1) + " " + (ph + 4).toFixed(1);
        wall += " L" + (gx + 22).toFixed(1) + " " + (ph + 2).toFixed(1);
        wall += " L" + gx.toFixed(1) + " " + (ph + 6).toFixed(1);
        wall += " L" + (gx - 22).toFixed(1) + " " + (ph + 2).toFixed(1);
        wall += " L" + (gx - pw / 2 + 18).toFixed(1) + " " + (ph + 4).toFixed(1);
        wall += " L" + (gx - pw / 2 + 4).toFixed(1) + " " + ph.toFixed(1);
        wall += " L" + (gx - pw / 2 - 5).toFixed(1) + " " + (ph - 14).toFixed(1) + " Z";
        mk("path", { class: "lava-portal-wall", d: wall, fill: "url(#wt-basalt)" });
        for (var pc2 = 0; pc2 < 4; pc2++) {
          var pxx = gx - pw / 2 + 10 + rng() * (pw - 20);
          mk("line", {
            class: "lava-portal-crack",
            x1: pxx.toFixed(1), y1: (16 + rng() * 26).toFixed(1),
            x2: (pxx + (rng() - 0.5) * 9).toFixed(1), y2: (ph - 6 - rng() * 12).toFixed(1)
          });
        }
        var cw = pw * 0.5;
        var cav = "M" + (gx - cw / 2).toFixed(1) + " " + ph.toFixed(1);
        cav += " L" + (gx - cw / 2).toFixed(1) + " " + (top + 19).toFixed(1);
        cav += " Q" + gx.toFixed(1) + " " + (top + 3).toFixed(1) + " " + (gx + cw / 2).toFixed(1) + " " + (top + 19).toFixed(1);
        cav += " L" + (gx + cw / 2).toFixed(1) + " " + ph.toFixed(1) + " Z";
        mk("path", { class: "lava-portal-cavity", d: cav });
        [-1, 1].forEach(function (sd) {
          var px = gx + sd * (cw / 2 + 5);
          mk("rect", {
            class: "lava-portal-jamb",
            x: (px - 5).toFixed(1), y: (top + 12).toFixed(1),
            width: 10, height: (ph - top - 12).toFixed(1), rx: 2
          });
        });
        mk("rect", {
          class: "lava-portal-lintel",
          x: (gx - cw / 2 - 17).toFixed(1), y: (top + 7).toFixed(1),
          width: (cw + 34).toFixed(1), height: 8, rx: 2
        });
        for (var n = 0; n < 5; n++) {
          mk("circle", {
            class: "iron-rivet",
            cx: (gx - cw / 2 - 8 + n * (cw + 16) / 4).toFixed(1),
            cy: (top + 11).toFixed(1), r: 1.1
          });
        }
        mk("rect", {
          class: "lava-portal-sill",
          x: (gx - cw / 2 - 16).toFixed(1), y: (ph - 3).toFixed(1),
          width: (cw + 32).toFixed(1), height: 6, rx: 1
        });
        for (var rr = 0; rr < 5; rr++) {
          var rxx = gx + (rng() - 0.5) * (pw - 10);
          mk("rect", {
            class: "lava-rubble",
            x: rxx.toFixed(1), y: (ph + 4 + rng() * 6).toFixed(1),
            width: (4 + rng() * 5).toFixed(1), height: (2 + rng() * 3).toFixed(1)
          });
        }
      })();


      /* 房牌下的火成岩台：直边、硬角，台口一道热光 */
      map.floors.forEach(function (row) {
        row.forEach(function (nd) {
          var half = nd.type === "guard" ? (mz ? 29 : 34) : (mz ? 24 : 28);
          var nw = half * 2 + (mz ? 14 : 18);
          if (nd.type === "guard") {
            mk("ellipse", {
              class: "lava-glow", cx: nd.x.toFixed(1), cy: (nd.y + 4).toFixed(1),
              rx: (nw / 2 + 12).toFixed(1), ry: (nw / 3 + 10).toFixed(1)
            });
          }
          mk("rect", {
            class: "terr-niche lava",
            x: (nd.x - nw / 2).toFixed(1), y: (nd.y - nw / 2).toFixed(1),
            width: nw, height: nw, rx: 4
          });
          var baseY = nd.y + half + 1;
          if (nd.type === "guard") {
            [[nw + 4, 0, 7], [nw + 14, 7, 7], [nw + 24, 14, 7]].forEach(function (s, i) {
              mk("rect", {
                class: "terr-step lava",
                x: (nd.x - s[0] / 2).toFixed(1), y: (baseY + s[1]).toFixed(1),
                width: s[0], height: s[2], rx: 1.5
              });
              if (!i) {
                mk("line", {
                  class: "terr-lip lava",
                  x1: (nd.x - s[0] / 2 + 5).toFixed(1), x2: (nd.x + s[0] / 2 - 5).toFixed(1),
                  y1: (baseY + s[1]).toFixed(1), y2: (baseY + s[1]).toFixed(1)
                });
              }
            });
          } else {
            mk("rect", {
              class: "terr-step lava",
              x: (nd.x - 20 + (rng() - 0.5) * 6).toFixed(1), y: (baseY + 1).toFixed(1),
              width: (12 + rng() * 7).toFixed(1), height: 3, rx: 1
            });
            mk("rect", {
              class: "terr-step lava",
              x: (nd.x + 10 + (rng() - 0.5) * 6).toFixed(1), y: (baseY + 5).toFixed(1),
              width: (8 + rng() * 5).toFixed(1), height: 3, rx: 1
            });
          }
        });
      });

      /* 铁桥：跨过沟的路线铺铁板桥，铆钉 + X 撑 + 两侧栏杆 */
      map.floors.forEach(function (row) {
        row.forEach(function (nd) {
          nd.edges.forEach(function (toId) {
            var to = byId[toId];
            if (!to || to.f !== nd.f + 1) return;
            if (!(Math.min(nd.x, to.x) <= xr && Math.max(nd.x, to.x) >= xr)) return;
            var gm = edgeGeom(nd, to);
            var t = 0.5, best = 1e9;
            for (var i = 1; i < 40; i++) {
              var q = bezAt(gm.p0, gm.p1, gm.p2, gm.p3, i / 40);
              var dd = Math.abs(q.x - xr);
              if (dd < best) { best = dd; t = i / 40; }
            }
            var pt = bezAt(gm.p0, gm.p1, gm.p2, gm.p3, t);
            var tg = bezTan(gm.p0, gm.p1, gm.p2, gm.p3, t);
            var ang = Math.atan2(tg.y, tg.x) * 180 / Math.PI;
            var gg = document.createElementNS(NS, "g");
            gg.setAttribute("class", "terr-bridge iron-bridge");
            gg.setAttribute("transform", "translate(" + pt.x.toFixed(1) + " " + pt.y.toFixed(1) + ") rotate(" + ang.toFixed(1) + ")");
            svg.appendChild(gg);
            function bg(tag, attrs) {
              var el = document.createElementNS(NS, tag);
              for (var k in attrs) if (attrs.hasOwnProperty(k)) el.setAttribute(k, attrs[k]);
              gg.appendChild(el);
            }
            var len = mz ? 34 : 44;
            bg("ellipse", { class: "bridge-shadow", cx: 0, cy: 7, rx: (len / 2 - 1).toFixed(1), ry: 3.2 });
            bg("rect", { class: "iron-abut", x: -len / 2 - 3, y: -6.5, width: 5, height: 13, rx: 1 });
            bg("rect", { class: "iron-abut", x: len / 2 - 2, y: -6.5, width: 5, height: 13, rx: 1 });
            bg("rect", { class: "iron-deck", x: -len / 2, y: -5.5, width: len, height: 11, rx: 2 });
            for (var plate = -len / 2 + 8; plate < len / 2 - 2; plate += 10) {
              bg("line", { class: "iron-plate", x1: plate, x2: plate, y1: -5, y2: 5 });
            }
            [-len * 0.3, len * 0.3].forEach(function (rx2) {
              bg("circle", { class: "iron-rivet", cx: rx2, cy: -3.4, r: 0.9 });
              bg("circle", { class: "iron-rivet", cx: rx2, cy: 3.4, r: 0.9 });
            });
            bg("line", { class: "iron-rail", x1: -len / 2 + 1, x2: len / 2 - 1, y1: -6, y2: -6 });
            bg("line", { class: "iron-rail", x1: -len / 2 + 1, x2: len / 2 - 1, y1: 6, y2: 6 });
            bg("line", { class: "iron-brace", x1: -len / 2 + 2, x2: len / 2 - 2, y1: -5.6, y2: 5.6 });
            bg("line", { class: "iron-brace", x1: -len / 2 + 2, x2: len / 2 - 2, y1: 5.6, y2: -5.6 });
          });
        });
      });
    }
    function wallPts(side) {
      var pts = [], step = Math.max(34, rowH * 0.42);
      for (var y = H + 20; y >= -20; y -= step) {
        var x = Math.max(6, wallW * 0.86 + (rng() - 0.5) * wallW * 0.3);
        pts.push({ x: side > 0 ? W - x : x, y: y });
      }
      return pts;
    }
    function drawWall(side) {
      var pts = wallPts(side);
      var d = side > 0 ? "M" + W + " " + H : "M0 " + H;
      pts.forEach(function (p) { d += " L" + p.x.toFixed(1) + " " + p.y.toFixed(1); });
      d += side > 0 ? " L" + W + " 0 Z" : " L0 0 Z";
      mk("path", { d: d, class: "terr-wall", fill: "url(#wt-rock-" + (side > 0 ? "r" : "l") + ")" });
      /* 断面边缘亮一线，像被凿开的岩石口子 */
      var rim = "M" + pts[0].x.toFixed(1) + " " + pts[0].y.toFixed(1);
      pts.forEach(function (p, i) { if (i) rim += " L" + p.x.toFixed(1) + " " + p.y.toFixed(1); });
      mk("path", { d: rim, class: "terr-rim" });
      mk("path", {
        d: rim, class: "terr-rim-shadow",
        transform: "translate(" + (side > 0 ? 5 : -5) + " 0)"
      });
      /* 岩体内部两条等高线，断面才有厚度 */
      [13, 26].forEach(function (inset) {
        mk("path", {
          d: rim, class: "terr-contour",
          transform: "translate(" + (side > 0 ? inset : -inset) + " 0)"
        });
      });
      /* 岩层 + 裂纹：几条沉积线和几道斜裂，壁体才不会是一整块黑 */
      for (var i = 0; i < 6; i++) {
        var sy = 18 + rng() * (H - 36);
        var len = wallW * (0.35 + rng() * 0.5);
        var sag = rng() * 7 - 3.5;
        mk("line", {
          class: "terr-strata",
          x1: side > 0 ? W - len : len, x2: side > 0 ? W - 5 : 5,
          y1: sy.toFixed(1), y2: (sy + sag).toFixed(1)
        });
      }
      for (var c = 0; c < 5; c++) {
        var cy = 30 + rng() * (H - 60);
        var cx = wallW * (0.2 + rng() * 0.5);
        var cl = 6 + rng() * 9;
        mk("line", {
          class: "terr-crack",
          x1: side > 0 ? W - cx : cx,
          y1: cy.toFixed(1),
          x2: side > 0 ? W - cx - cl : cx + cl,
          y2: (cy + 4 + rng() * 5).toFixed(1)
        });
      }
    }
    drawWall(-1);
    drawWall(1);


    /* 岩层：每层背后垫一条横贯断面的岩体，房间像凿进岩壁里；
       层与层之间留一道暗缝，整张图才像一段被切开的洞窟，而不是一排浮着的卡片。 */
    var bandGrad = document.createElementNS(NS, "linearGradient");
    bandGrad.setAttribute("id", "wt-band");
    bandGrad.setAttribute("x1", "0"); bandGrad.setAttribute("y1", "0");
    bandGrad.setAttribute("x2", "0"); bandGrad.setAttribute("y2", "1");
    /* 岩壁颜色跟着主题区走：苔穴偏青、熔窟偏赭、雾港偏灰蓝、星渊偏紫 */
    var bandZone = (zoneOf() || {}).id || "moss";
    var BAND_TONES = {
      moss: ["#1e2b2c", "#131d20", "#0a1114"],
      lava: ["#2c2024", "#1a1317", "#100b0e"],
      fog: ["#1e232c", "#141a22", "#0a0e14"],
      void: ["#221f35", "#141322", "#0a0913"]
    };
    (BAND_TONES[bandZone] || BAND_TONES.moss).forEach(function (c, i) {
      var st = document.createElementNS(NS, "stop");
      st.setAttribute("offset", (i / 2).toFixed(2));
      st.setAttribute("stop-color", c);
      bandGrad.appendChild(st);
    });
    defs.appendChild(bandGrad);

    map.floors.forEach(function (row) {
      var y = row[0].y;
      var ledge = (mobile ? 44 : 130) + rng() * (mobile ? 20 : 50);
      [
        { x0: -8, x1: wallW * 0.5 + ledge },
        { x1: W + 8, x0: W - wallW * 0.5 - ledge }
      ].forEach(function (side) {
        var x0 = side.x0, x1 = side.x1;
        var topY = y - rowH * (0.33 + rng() * 0.05);
        var botY = y + rowH * (0.26 + rng() * 0.05);
        var phase = 0.6 + rng() * 2;
        function edgePts(baseY, amp, jitter) {
          var p = [];
          for (var x = x0 + 10; x <= x1 - 10; x += 34) {
            p.push({ x: x, y: baseY + Math.sin(x / 80 + phase) * amp + (rng() - 0.5) * jitter });
          }
          return p;
        }
        var topPts = edgePts(topY, 2.4, 1.6);
        var botPts = edgePts(botY, 2.8, 3);
        var d = "M" + x0.toFixed(1) + " " + (topY - 5).toFixed(1);
        d += " L" + x0.toFixed(1) + " " + topY.toFixed(1);
        topPts.forEach(function (p) { d += " L" + p.x.toFixed(1) + " " + p.y.toFixed(1); });
        d += " L" + (x1 + 6).toFixed(1) + " " + (topY + 4).toFixed(1);
        d += " L" + (x1 + 4).toFixed(1) + " " + (botY - 3).toFixed(1);
        botPts.slice().reverse().forEach(function (p) { d += " L" + p.x.toFixed(1) + " " + p.y.toFixed(1); });
        d += " L" + x0.toFixed(1) + " " + (botY + 6).toFixed(1) + " Z";
        mk("path", { d: d, class: "terr-band", fill: "url(#wt-band)" });

        var lip = "M" + topPts[0].x.toFixed(1) + " " + topPts[0].y.toFixed(1);
        topPts.forEach(function (p, i) { if (i) lip += " L" + p.x.toFixed(1) + " " + p.y.toFixed(1); });
        mk("path", { d: lip, class: "terr-band-lip" });
        mk("path", { d: lip, class: "terr-band-shade", transform: "translate(0 5)" });
        [10, 21].forEach(function (dy) {
          mk("line", {
            class: "terr-bandline",
            x1: (x0 + 12).toFixed(1), x2: (x1 - 14).toFixed(1),
            y1: (topY + dy).toFixed(1), y2: (topY + dy + 2).toFixed(1)
          });
        });
        for (var c = 0; c < 2; c++) {
          var cxx = x0 + 24 + rng() * Math.max(10, x1 - x0 - 48);
          mk("line", { class: "terr-bandcrack", x1: cxx.toFixed(1), y1: (topY + 6).toFixed(1), x2: (cxx + rng() * 6 - 3).toFixed(1), y2: (topY + 13).toFixed(1) });
          mk("line", { class: "terr-bandcrack", x1: (cxx + rng() * 6 - 3).toFixed(1), y1: (topY + 13).toFixed(1), x2: (cxx + rng() * 10 - 5).toFixed(1), y2: (botY - 4).toFixed(1) });
        }
        for (var r = 0; r < 3; r++) {
          mk("circle", {
            class: "terr-rubble",
            cx: (x0 + 16 + rng() * Math.max(8, x1 - x0 - 32)).toFixed(1),
            cy: (botY - 4 + rng() * 3).toFixed(1),
            r: (1.4 + rng() * 1.6).toFixed(1)
          });
        }
      });
    });
    /* 每块房牌底下的石台：先凿一个暗壁龛，再垫两级台阶，房间像嵌在岩壁上 */
    map.floors.forEach(function (row) {
      row.forEach(function (nd) {
        var half = nd.type === "guard" ? (mobile ? 29 : 34) : (mobile ? 24 : 28);
        var nw = half * 2 + (mobile ? 14 : 18);
        mk("rect", {
          class: "terr-niche",
          x: (nd.x - nw / 2).toFixed(1), y: (nd.y - nw / 2).toFixed(1),
          width: nw, height: nw,
          rx: (half > 30 ? 22 : 16)
        });
        var baseY = nd.y + half + 1;
        /* 三级台阶：越往外越宽，房间像被凿在岩壁上，有台阶上去 */
        [[nw + 4, 0, 7], [nw + 14, 7, 7], [nw + 24, 14, 7]].forEach(function (s, i) {
          mk("rect", {
            class: "terr-step" + (i ? " b" : ""),
            x: (nd.x - s[0] / 2).toFixed(1), y: (baseY + s[1]).toFixed(1),
            width: s[0], height: s[2], rx: 4 - i
          });
          mk("line", {
            class: "terr-lip",
            x1: (nd.x - s[0] / 2 + 3).toFixed(1), x2: (nd.x + s[0] / 2 - 3).toFixed(1),
            y1: (baseY + s[1]).toFixed(1), y2: (baseY + s[1]).toFixed(1)
          });
        });
      });
    });

    var byId = {};
    map.floors.forEach(function (row) { row.forEach(function (nd) { byId[nd.id] = nd; }); });

    function edgeGeom(nd, to) {
      var p0 = { x: nd.x, y: nd.y }, p3 = { x: to.x, y: to.y };
      var midY = (p0.y + p3.y) / 2;
      return {
        p0: p0, p1: { x: p0.x, y: midY }, p2: { x: to.x, y: midY }, p3: p3
      };
    }

    /* 水道：一条从画布顶流到底的窄河，夹在第 1|2 或 3|4 柱之间，
       避开中间的守关门；斜着跨过河心的路线各铺一座石桥。 */
    var riverSlot = [1, 3][Math.floor(rng() * 2)];
    var xr = W * (riverSlot + 0.5) / 5;
    var wr = mobile ? 18 : 28;
    var rPts = [];
    for (var ry = -6; ry <= H + 6; ry += 22) {
      rPts.push({ x: xr + Math.sin(ry / 58 + 0.6) * (mobile ? 6 : 10), y: ry });
    }
    function riverPath(pad) {
      var d = "M";
      rPts.forEach(function (p, i) {
        d += (i ? " L" : "") + (p.x - wr / 2 - pad).toFixed(1) + " " + p.y.toFixed(1);
      });
      for (var i = rPts.length - 1; i >= 0; i--) {
        d += " L" + (rPts[i].x + wr / 2 + pad).toFixed(1) + " " + rPts[i].y.toFixed(1);
      }
      return d + " Z";
    }
    /* 河床比水面宽一圈，岸线才看得出「往下切」的深度；两岸压一条亮边 */
    mk("path", { class: "terr-bed", d: riverPath(4) });
    addGrad("wt-water", xr - wr / 2, xr + wr / 2, ["#2b6e7b", "#123f4b", "#0a222b"]);
    mk("path", { class: "terr-water", d: riverPath(0), fill: "url(#wt-water)" });
    [1, -1].forEach(function (sign) {
      var d = "M";
      rPts.forEach(function (p, i) {
        d += (i ? " L" : "") + (p.x + sign * (wr / 2 + 2)).toFixed(1) + " " + p.y.toFixed(1);
      });
      mk("path", { class: "terr-bank", d: d });
    });
    /* 水纹：几道短高光，别让河面像一根发光的管子 */
    for (var rw = 0; rw < 7; rw++) {
      var wy = 20 + rng() * (H - 40);
      var wx = xr + Math.sin(wy / 58 + 0.6) * (mobile ? 4 : 7);
      mk("line", { class: "terr-ripple", x1: (wx - 4).toFixed(1), x2: (wx + 4).toFixed(1), y1: wy.toFixed(1), y2: wy.toFixed(1) });
    }
    /* 岸边露头的石块 */
    rPts.forEach(function (p, i) {
      if (i % 4) return;
      mk("circle", { class: "terr-pebble", cx: (p.x - wr / 2 + 1).toFixed(1), cy: p.y.toFixed(1), r: (2 + rng() * 1.6).toFixed(1) });
      mk("circle", { class: "terr-pebble", cx: (p.x + wr / 2 - 1).toFixed(1), cy: (p.y + 4).toFixed(1), r: (1.6 + rng() * 1.4).toFixed(1) });
    });

    /* 桥：只给真正跨过河心的路线铺，桥面顺路线方向 */
    map.floors.forEach(function (row) {
      row.forEach(function (nd) {
        nd.edges.forEach(function (toId) {
          var to = byId[toId];
          if (!to || to.f !== nd.f + 1) return;
          if (!(Math.min(nd.x, to.x) <= xr && Math.max(nd.x, to.x) >= xr)) return;
          var gm = edgeGeom(nd, to);
          var t = 0.5, best = 1e9;
          for (var i = 1; i < 40; i++) {
            var q = bezAt(gm.p0, gm.p1, gm.p2, gm.p3, i / 40);
            var dd = Math.abs(q.x - xr);
            if (dd < best) { best = dd; t = i / 40; }
          }
          var pt = bezAt(gm.p0, gm.p1, gm.p2, gm.p3, t);
          var tg = bezTan(gm.p0, gm.p1, gm.p2, gm.p3, t);
          var ang = Math.atan2(tg.y, tg.x) * 180 / Math.PI;
          var gg = document.createElementNS(NS, "g");
          gg.setAttribute("class", "terr-bridge");
          gg.setAttribute("transform", "translate(" + pt.x.toFixed(1) + " " + pt.y.toFixed(1) + ") rotate(" + ang.toFixed(1) + ")");
          svg.appendChild(gg);
          function bg(tag, attrs) {
            var el = document.createElementNS(NS, tag);
            for (var k in attrs) if (attrs.hasOwnProperty(k)) el.setAttribute(k, attrs[k]);
            gg.appendChild(el);
          }
          var len = mobile ? 34 : 44;
          bg("ellipse", { class: "bridge-shadow", cx: 0, cy: 7, rx: (len / 2 - 1).toFixed(1), ry: 3.2 });
          bg("rect", { class: "bridge-abut", x: -len / 2 - 2.5, y: -6, width: 4, height: 12, rx: 1.5 });
          bg("rect", { class: "bridge-abut", x: len / 2 - 1.5, y: -6, width: 4, height: 12, rx: 1.5 });
          bg("rect", { class: "bridge-deck", x: -len / 2, y: -6, width: len, height: 12, rx: 3 });
          for (var px = -len / 2 + 4; px < len / 2 - 1; px += 4) {
            bg("line", { class: "bridge-plank", x1: px, x2: px, y1: -4.5, y2: 4.5 });
          }
          bg("line", { class: "bridge-rail", x1: -len / 2 + 1, x2: len / 2 - 1, y1: -5, y2: -5 });
          bg("line", { class: "bridge-rail", x1: -len / 2 + 1, x2: len / 2 - 1, y1: 5, y2: 5 });
        });
      });
    });


    box.appendChild(svg);
  }

  function enterNode(nd) {
    var dg = RUN.dg;
    dg.cur = nd;
    dg.pendingNode = nd;
    enterRoom(nd.type, nd);
  }

  function enterRoom(type, nd) {
    var dg = RUN.dg;
    dg.lastType = type;
    if (nd) nd.visited = true;

    if (type === "camp") {
      if (RUN.hp >= RUN.maxHp) RUN.maxHp++;
      else RUN.hp = Math.min(RUN.maxHp, RUN.hp + 2);
      dg.roomsDone++;
      sfx.win();
      renderMap("营火 · 血量 " + RUN.hp + "/" + RUN.maxHp);
      mapFlash("营火休整 · 血量 " + RUN.hp + "/" + RUN.maxHp);
      return;
    }

    if (type === "treasure") {
      dg.roomsDone++;
      /* 宝库有概率翻出强化版技能，其余情况还是老规矩三选一遗物 */
      if (rollSkillUpgrade()) {
        showSkillUpgrade(dg.endless ? "宝库 · 深渊" : "宝库 · 第 " + RUN.level + " 关", function () {
          renderMap("换上了更厉害的技能");
          mapFlash("宝库 · 技能强化");
        });
        return;
      }
      if (RUN.relics.length >= RUN.relicCap) {
        gainGold(30);
        renderMap("遗物栏满了，宝库给了你 30 金币");
        mapFlash("宝库 · 遗物栏满了，换成 +30 金");
        return;
      }
      showReward(dg.endless ? "宝库 · 深渊" : "宝库 · 第 " + RUN.level + " 关", function () {
        renderMap("拿到了一件遗物");
        mapFlash("宝库 · 拿到一件遗物");
      });
      return;
    }

    if (type === "merchant") {
      dg.roomsDone++;
      openShop(function () {
        renderMap("离开了商人");
        mapFlash("商人 · 交易结束");
      });
      return;
    }

    if (type === "event") {
      dg.roomsDone++;
      openEvent(function () {
        renderMap("事件结束了");
        mapFlash("事件结束");
      });
      return;
    }

    if (type === "curse") {
      dg.roomsDone++;
      var cid = pickOne(Object.keys(CURSES));
      var cc = CURSES[cid];
      RUN.curse = { id: cid, name: cc.name, desc: cc.desc };

      var reward = "";
      if (RUN.relics.length < RUN.relicCap) {
        var cands = RELICS.filter(function (r) { return !hasRelic(r.id); });
        var gift = pickOne(cands);
        if (gift) {
          applyRelic(gift);
          reward = "拿到「" + gift.name + "」";
          gainGold(20);
          reward += " + 20 金";
        }
      }
      if (!reward) { gainGold(45); reward = "45 金"; }

      sfx.win();
      renderMap("诅咒房 · " + reward + " · 背着「" + cc.name + "」进下一战");
      mapFlash("诅咒 · " + cc.name + "（下一战生效）");
      return;
    }

    if (type === "form") {
      startFormRoom();
      return;
    }

    /* 两间换手的房：听音配对（只用耳朵）、语境修复（只看句子）。
       都不进战斗，结算后回地图继续。 */
    if (type === "listen") {
      startListenRoom();
      return;
    }
    if (type === "context") {
      startContextRoom();
      return;
    }

    /* 孵化巢：4 枚蛋在倒计时。你打得越快，蛋越孵不出来：
       每打倒一个词就踩碎一枚蛋（+2 金），蛋到点就多孵一个词出来，多出来的也得清完。 */
    if (type === "nest") {
      var nsize = WORDS_PER_ROOM;
      var njobs = dg.pool.splice(0, nsize);
      if (!njobs.length) {
        /* 深渊没有关卡词池：pool/group 都是空的。
           这里必须从全词库补，否则 ng 为 undefined，读 ng.w 直接抛错。 */
        var nused = {};
        for (var ni = 0; ni < nsize; ni++) {
          var ng = dg.group && dg.group.length ? pickOne(dg.group) : pickWord(nused);
          nused[ng.w] = 1;
          njobs.push({ kind: "normal", w: ng.w, m: ng.m, p: ng.p, ipa: ng.ipa });
        }
      }
      njobs.forEach(function (j) { j.kind = "normal"; });
      startBattle(njobs);
      beginNest();
      return;
    }

    var jobs = [], i;
    if (type === "guard") {
      dg.inFinal = true;
      jobs = dg.pool.splice(0, dg.pool.length);
      if (!jobs.length) {
        var gused = {};
        for (i = 0; i < WORDS_PER_ROOM; i++) {
          var g = dg.group && dg.group.length ? pickOne(dg.group) : pickWord(gused);
          gused[g.w] = 1;
          jobs.push({ kind: "normal", w: g.w, m: g.m, p: g.p, ipa: g.ipa });
        }
      }
      var last = jobs.pop();
      /* 每 5 关的守关是词魔：血厚，而且会放招 */
      var fierce = !dg.endless && RUN.mode === "levels" && RUN.level % 5 === 0;
      jobs.push({
        kind: fierce ? "demon" : "guard",
        w: last.w, m: last.m, p: last.p, ipa: last.ipa
      });
      startBattle(jobs);
      return;
    }

    var size = type === "elite" ? 3 : WORDS_PER_ROOM;
    if (dg.endless) {
      var used = {};
      for (i = 0; i < size; i++) {
        var w = pickWord(used);
        used[w.w] = 1;
        jobs.push({
          kind: type === "elite" ? "elite" : "normal",
          w: w.w, m: w.m, p: w.p, ipa: w.ipa
        });
      }
    } else {
      jobs = dg.pool.splice(0, size);
      if (!jobs.length) {
        var g2 = dg.group[Math.floor(Math.random() * dg.group.length)];
        jobs.push({ kind: "normal", w: g2.w, m: g2.m, p: g2.p, ipa: g2.ipa });
      }
      jobs.forEach(function (j) { j.kind = type === "elite" ? "elite" : "normal"; });
    }

    startBattle(jobs);
  }

  /* 变形试炼：三道题，给中文 + 形态要求，打变形后的拼写。
     答案拼错一次就往原词记一笔，出来还会进漏词复习。 */
  function startFormRoom() {
    var jobs = [], i, j;
    for (i = 0; i < 3; i++) {
      for (j = 0; j < 8; j++) {
        var job = makeFormJob();
        if (!job) break;
        var dup = false;
        for (var k = 0; k < jobs.length; k++) {
          if (jobs[k].w === job.w) dup = true;
        }
        if (!dup) { jobs.push(job); break; }
      }
    }
    if (!jobs.length) {
      /* 题库空（理论上不会）：退回普通战斗，别把房间卡死 */
      var dg = RUN.dg;
      dg.roomsDone++;
      renderMap("变形题库空着，先跳过");
      return;
    }
    startBattle(jobs);
  }

  /* ---------------- 两个「操作方式不同」的房间 ----------------
     地图上的房间一直是「打字」一种手：战斗、精英、守关都在打词，变形只是
     换个拼写，玩久了会疲劳。这里加两间真正换手的：
       listen  听音辨义 —— 只靠耳朵：听一个词，从六条中文释义里点出它的意思，
               释义互不相同，不能靠词形或首字母猜；可重听；
               设备放不出声时可以跳过并直接回地图。
       context 语境修复 —— 只看句子：给一句带语义线索的短句，选词补全，
               选完讲清「为什么是它」。
     两间都不用键盘、不出敌人、不掉血，各自结算后回地图继续。 */

  /* 收房：和 roomWon 的收尾同一套（记已过、扩散一圈光、给分给金），
     只是没有战斗和清场判定。 */
  function finishSideRoom(msg, scoreBonus, goldBonus) {
    /* 自由练习里的侧房不进地图：直接给回顾 */
    if (RUN.mode === "free") { showFreeResult(msg); return; }
    var dg = RUN.dg;
    if (!dg) { show("s-home"); return; }
    dg.roomsDone++;
    if (dg.pendingNode) dg.pendingNode.visited = true;
    if (scoreBonus) RUN.score += scoreBonus;
    gainGold(goldBonus || 2);
    dg.justId = dg.pendingNode ? dg.pendingNode.id : null;
    sfx.win();
    renderMap(msg);
    mapFlash(msg);
    var jid = dg.justId;
    if (jid) setTimeout(function () { if (dg.justId === jid) dg.justId = null; }, 900);
  }

  /* ---------------- 一分钟复习（地图上「可复习」进入） ----------------
     地图入口从「漏过的词」和「今天到期」里一起挑，最多 12 个；答题改成看英文选中文释义。
     随时能退，退出后回原来那张地图，位置和已走过的房间都不变。 */
  var RV = null;
  var RV_MAP_MAX = 12;
  var RV_HOME_MAX = 12;

  function rvWord(w) {
    for (var i = 0; i < WORDS.length; i++) if (WORDS[i].w === w) return WORDS[i];
    /* 从文章里手动捡的生词：词库没有，但卡上记着它是生词，照样能练；
       真题词条带释义的话，复习里就能看中文拼写，没释义的退回听写 */
    var c = store.cards && store.cards[w];
    if (c && c.custom) return { w: w, p: c.p || "", m: c.m || "", custom: true };
    return { w: w, p: "", m: "", gone: true };
  }
  function rvCtx(w) {
    for (var i = 0; i < CONTEXT_ITEMS.length; i++) if (CONTEXT_ITEMS[i].w === w) return CONTEXT_ITEMS[i];
    return null;
  }
  function rvPicks(n) {
    var cards = store.cards || {}, out = [];
    Object.keys(cards).forEach(function (w) {
      var c = cards[w];
      if (c && c.lapses && (deckHas(w) || c.custom)) out.push({ w: w, last: c.last || 0 });
    });
    out.sort(function (a, b) { return b.last - a.last; });
    return out.slice(0, n).map(function (p) { return rvWord(p.w); })
      .filter(function (x) { return x && !x.gone; });
  }
  /* 地图「可复习」：漏过的 → 今天到期的 → 认过但没认熟的，三档按顺序补满 12 个。
     以前只切前 3 个，玩家在图上永远看到同一小撮；光靠漏词+到期也常常凑不满，
     所以最后一档把「认过一两次、熟练度还没到 3」的词也接上，凑满才有得练。 */
  function rvMapPlan(cap) {
    var cards = store.cards || {}, seen = {}, out = [], plan = { lap: 0, due: 0, weak: 0 };
    var max = cap || RV_MAP_MAX;
    function push(w, last, kind) {
      if (seen[w] || out.length >= max) return false;
      if (!deckHas(w)) return false;         /* 词库外的残卡不进复习 */
      seen[w] = 1;
      out.push({ w: w, last: last || 0 });
      plan[kind]++;
      return true;
    }
    var laps = [];
    Object.keys(cards).forEach(function (w) {
      var c = cards[w];
      if (c && c.lapses) laps.push({ w: w, last: c.last || 0 });
    });
    laps.sort(function (a, b) { return b.last - a.last; });
    laps.forEach(function (p) { push(p.w, p.last, "lap"); });
    dueList().forEach(function (r) { push(r.w, 0, "due"); });
    /* 第三档：见过至少两次、熟练度 1～2 的词，按熟练度低、久没见排前面 */
    var weak = [];
    Object.keys(cards).forEach(function (w) {
      var c = cards[w];
      if (!c || seen[w]) return;
      var m = c.master | 0;
      if (m < 1 || m >= 3) return;
      if ((c.seen | 0) < 2) return;
      weak.push({ w: w, m: m, last: c.last || 0 });
    });
    weak.sort(function (a, b) { return (a.m - b.m) || (a.last - b.last); });
    weak.forEach(function (p) { push(p.w, p.last, "weak"); });
    plan.words = out.map(function (p) { return rvWord(p.w); })
      .filter(function (x) { return x && !x.gone; });
    return plan;
  }
  function rvMapPicks(n) {
    return rvMapPlan(n).words;
  }
  function rvSnapshot() {
    if (!RV) return null;
    var t = rvTarget();
    return {
      words: RV.list.map(function (x) { return x.it.w; }),
      modes: RV.list.map(function (x) { return x.mode; }),
      results: RV.list.map(function (x) {
        if (RV.misses[x.it.w]) return "again";
        if (RV.reveals && RV.reveals[x.it.w]) return "revealed";
        return x.done ? "ok" : "skipped";
      }),
      answered: RV.answered, right: RV.right, wrong: RV.wrong,
      clicks: RV.clicks, tMs: Math.round(performance.now() - RV.t0),
      done: RV.done, exited: RV.exited,
      target: t ? { id: t.id, type: t.type } : null
    };
  }
  /* 复习完「下一步去哪个房间」：优先当前格还没走的分支，没分支就退到守关。
     只读，不写地图状态；结算页拿它做「下一步进关」。 */
  function rvTarget() {
    var dg = RUN.dg;
    if (!dg || !dg.cur || !dg.map) return null;
    var ids = (dg.cur.edges && dg.cur.edges.length) ? dg.cur.edges : [];
    var byId = {};
    dg.map.floors.forEach(function (r) { r.forEach(function (n) { byId[n.id] = n; }); });
    var i, n;
    for (i = 0; i < ids.length; i++) {
      n = byId[ids[i]];
      if (n && !n.visited && n.type !== "guard") return n;
    }
    for (i = 0; i < ids.length; i++) {
      n = byId[ids[i]];
      if (n && !n.visited) return n;
    }
    return null;
  }
  function rvRoomName(t) {
    var r = ROOM_INFO[t];
    return r ? r.name : "前面的房间";
  }
  function rvFocus(el) {
    if (!el) return;
    try { el.focus({ preventScroll: true }); } catch (_) { el.focus(); }
  }
  /* 复习题型：语境句优先；没句子就看这台设备到底出不出得了英文声。
     出得了走辨音，出不了（没嗓子/只有中文音色）走「看义打词」，不出声也能练。 */
  function speakHasEnglish() {
    try {
      var vs = window.speechSynthesis ? window.speechSynthesis.getVoices() : [];
      for (var i = 0; i < vs.length; i++) if (/^en/i.test(vs[i].lang || "")) return true;
    } catch (_) {}
    return false;
  }
  function rvAudioOk() {
    /* 引擎已经确认开不了口（speechDead），就别再出「听发音选拼写」这种没声音做不了的题。 */
    if (store.sound === 0) return false;
    return !speakDegraded && !speechDead && speakHasEnglish();
  }
  function rvModeOf(w, force) {
    /* force 可以是 "mean"（地图：看英文选中文）、"lmean"（首页：只听发音选中文）
       或 "spell"（错词本循环拼写：一次只打词） */
    if (force === "mean") return "mean";
    if (force === "spell") return "spell";
    if (force === "lmean") return rvAudioOk() ? "lmean" : "mean";
    if (rvCtx(w)) return "context";
    return rvAudioOk() ? "listen" : "spell";
  }
  function rvOpts(it, n) {
    var opts = [it.it], guard = 0, wantPos = (it.it.p || "").split("/")[0];
    /* 先挑同词性、长度相近的，凑不够再放宽词性 */
    while (opts.length < (n || 4) && guard++ < 600) {
      var cand = WORDS[Math.floor(Math.random() * WORDS.length)];
      if (!cand || !cand.w || !cand.m || cand.w === it.it.w) continue;
      if (Math.abs(cand.w.length - it.it.w.length) > 3) continue;
      if (guard < 400 && wantPos && (cand.p || "").indexOf(wantPos) < 0) continue;
      var dup = false;
      for (var k = 0; k < opts.length; k++) if (opts[k].w === cand.w) dup = true;
      if (dup) continue;
      opts.push(cand);
    }
    return opts;
  }
  /* 看词选义：四个中文释义，释义不能重复；尽量同词性，凑不够就放宽。 */
  function rvMeanOpts(it, n) {
    var opts = [it.it], guard = 0, wantPos = (it.it.p || "").split("/")[0];
    while (opts.length < (n || 4) && guard++ < 800) {
      var cand = WORDS[Math.floor(Math.random() * WORDS.length)];
      if (!cand || !cand.w || !cand.m || cand.w === it.it.w) continue;
      if (guard < 500 && wantPos && (cand.p || "").indexOf(wantPos) < 0) continue;
      var dup = false;
      for (var k = 0; k < opts.length; k++) if (opts[k].w === cand.w || opts[k].m === cand.m) dup = true;
      if (dup) continue;
      opts.push(cand);
    }
    return shuffle(opts.slice());
  }
  function rvPaintMean(it) {
    var main = $("rvMain");
    var cue = document.createElement("div");
    cue.className = "mean-cue";
    cue.innerHTML = '<div class="mean-word-wrap"><b>' + escapeHtml(it.it.w) + "</b>" +
      (it.it.p ? '<span class="mean-pos">' + escapeHtml(it.it.p) + "</span>" : "") + "</div>" +
      '<button type="button" class="mean-play">听发音</button>';
    cue.querySelector(".mean-play").addEventListener("click", function () { hushSpeak(0); speak(it.it.w, "review", true); });
    main.appendChild(cue);
    var box = document.createElement("div");
    box.className = "mean-cards";
    rvMeanOpts(it, 4).forEach(function (o) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "mean-card";
      b.textContent = o.m;
      b.dataset.w = o.w;
      tapBind(b, function () {
        rvAnswer(o.w === it.it.w, it, "你选的是「" + o.m + "」", o.w);
      });
      box.appendChild(b);
    });
    main.appendChild(box);
  }
  function rvPaintListenMean(it) {
    var main = $("rvMain");
    var play = document.createElement("button");
    play.type = "button";
    play.className = "listen-play";
    play.id = "btnRvPlay";
    play.innerHTML = '<span class="lp-icon" aria-hidden="true">▶</span><span>再听一遍</span>';
    play.addEventListener("click", function () { audio(); rvPlay(it, true); });
    main.appendChild(play);
    /* 只给声音，不给英文：四个中文释义里挑一个 */
    var box = document.createElement("div");
    box.className = "mean-cards";
    rvMeanOpts(it, 4).forEach(function (o) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "mean-card";
      b.textContent = o.m;
      b.dataset.w = o.w;
      tapBind(b, function () {
        rvAnswer(o.w === it.it.w, it, "你选的是「" + o.m + "」", o.w);
      });
      box.appendChild(b);
    });
    main.appendChild(box);
    var reveal = document.createElement("button");
    reveal.type = "button";
    reveal.className = "ghost-btn";
    reveal.id = "btnRvReveal";
    reveal.textContent = "没出声？直接看答案";
    reveal.hidden = true;
    reveal.addEventListener("click", function () { rvReveal(it); });
    main.appendChild(reveal);
    rvPlay(it, false);
  }
  function rvOpen(src, words, opts) {
    opts = opts || {};
    var fromHome = src === "due";
    var fromBook = src === "book";
    var fromMap = !src;
    var custom = (words && words.length) ? words.slice() : null;
    var mapPlan = fromMap ? rvMapPlan(RV_MAP_MAX) : null;
    var forceMode = opts.mode || (fromMap ? "mean" : fromHome ? "lmean" : null);
    var picks = custom || (fromHome ? rvDuePicks(RV_HOME_MAX) : mapPlan ? mapPlan.words : rvPicks(3));
    /* 词库里已经没有的词不拿出来当题：它没释义，选项会变成空卡 */
    picks = picks.filter(function (x) { return x && !x.gone && (x.m || x.custom || rvCtx(x.w)); });
    if (!picks.length) return false;
    RV = {
      list: picks.map(function (it) {
        var c = rvCtx(it.w);
        return { it: it, mode: rvModeOf(it.w, forceMode), ctx: c, done: false };
      }),
      i: 0, right: 0, wrong: 0, answered: 0, done: false, exited: false,
      t0: performance.now(), clicks: 0, misses: {}, reveals: {}, cur: null,
      streak: 0, streakBest: 0, home: fromHome, book: fromBook,
      loop: !!opts.loop, round: 1, roundRight: 0, roundWrong: 0,
      mix: mapPlan ? { lap: mapPlan.lap, due: mapPlan.due, weak: mapPlan.weak } : null
    };
    $("btnRvNext").hidden = true;
    $("btnRvNext").querySelector("span").textContent = "下一词";
    $("btnRvMap").hidden = true;
    $("btnRvExit").hidden = false;
    $("btnRvExit").textContent = fromBook ? "先不练了 · 回错词本"
      : fromHome ? "先不认了 · 回首页" : "先不复习 · 回地图";
    show("s-review");
    rvGain();
    rvPaint();
    window.__wtReview = RV;
    return true;
  }
  function rvGain() {
    var n = RV.list.length;
    var mins = Math.max(1, Math.ceil(n / 4));
    if (RV.loop) {
      $("rvGain").innerHTML = "错词本循环拼写 · <b>" + n + "</b> 个词一轮轮往下打，" +
        "打完最后一个自动接回第一个，一直练到你点「先不练了」。" +
        "打对了它会更晚再出现，打错了下次更早回来。";
      return;
    }
    if (RV.book) {
      $("rvGain").innerHTML = "从错词本挑的 <b>" + n + "</b> 个词 · 不花金币也不掉血。" +
        "认对了它会更晚再出现，认熟了也只是挪到「已掌握」，不会从本子上删掉。";
      return;
    }
    if (RV.home) {
      $("rvGain").innerHTML = "到期该认的 <b>" + n + "</b> 个词 · 按间隔重复排的，不是漏词。" +
        "认对的下次晚点见，没认对的更早回来。约 " + mins + " 分钟，随时可以退。";
      return;
    }
    var mix = RV.mix;
    var parts = [];
    if (mix) {
      if (mix.lap) parts.push("漏过 <b>" + mix.lap + "</b>");
      if (mix.due) parts.push("今天到期 <b>" + mix.due + "</b>");
      if (mix.weak) parts.push("还没认熟 <b>" + mix.weak + "</b>");
    }
    $("rvGain").innerHTML = "挑 <b>" + n + "</b> 个词再认一遍" +
      (parts.length ? "（" + parts.join(" · ") + "）" : "（漏过或到期的）") +
      " · 不花金币也不掉血。认对的下次晚点见，没认对的更早回来。约 " + mins + " 分钟，随时可以退。";
  }
  function rvPaint() {
    var it = RV.list[RV.i];
    RV.cur = it;
    it.done = false;
    $("rvKicker").textContent = RV.loop
      ? "循环拼写 · 第 " + RV.round + " 轮 · " + (RV.i + 1) + "/" + RV.list.length
      : "复习 · " + (RV.i + 1) + "/" + RV.list.length +
        (it.mode === "context" ? " · 语境" : it.mode === "spell" ? " · 打词"
          : it.mode === "mean" ? " · 选义" : it.mode === "lmean" ? " · 听义" : " · 辨音");
    $("rvTitle").textContent = it.mode === "context"
      ? "看句子，把漏过的词补回去"
      : it.mode === "spell" ? (it.it.custom && !it.it.m ? "听发音，把拼写打出来" : "看中文，把拼写打出来")
      : it.mode === "mean" ? "看英文，选出它的中文释义"
      : it.mode === "lmean" ? "听发音，选出它的中文释义" : "听发音，选出刚才漏的拼写";
    $("rvState").className = "review-state";
    $("rvState").textContent = it.mode === "context" ? "选一个词补进空里"
      : it.mode === "spell" ? "首字母已经给你了 · 回车提交"
      : it.mode === "mean" ? "选一个最接近的释义"
      : it.mode === "lmean" ? "正在播放…"
      : "正在播放…";
    $("btnRvNext").hidden = true;
    $("btnRvNext").querySelector("span").textContent = "下一词";
    $("btnRvMap").hidden = true;
    var main = $("rvMain");
    main.innerHTML = "";
    if (it.mode === "context") rvPaintContext(it);
    else if (it.mode === "spell") rvPaintSpell(it);
    else if (it.mode === "mean") rvPaintMean(it);
    else if (it.mode === "lmean") rvPaintListenMean(it);
    else rvPaintListen(it);
    if (!RV.entered) { RV.entered = 1; return; }
    rvFocus(main.querySelector("input, button"));
  }
  function rvPaintContext(it) {
    var main = $("rvMain");
    var p = document.createElement("p");
    p.className = "ctx-sentence";
    p.textContent = it.ctx.s;
    main.appendChild(p);
    var box = document.createElement("div");
    box.className = "ctx-blocks";
    var opts = rvOpts(it, 4);
    shuffle(opts).forEach(function (o) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "ctx-block";
      b.dataset.w = o.w;
      /* 复习里的选填也只出单词；点完把这一排的释义都摊开 */
      b.innerHTML = "<b>" + escapeHtml(o.w) + "</b>";
      b.dataset.m = o.m || "";
      tapBind(b, function () {
        var cs = main.querySelectorAll(".ctx-block");
        for (var ci = 0; ci < cs.length; ci++) {
          if (cs[ci].dataset.m && !cs[ci].querySelector("i")) {
            var moi = document.createElement("i");
            moi.textContent = cs[ci].dataset.m;
            cs[ci].appendChild(moi);
          }
        }
        rvAnswer(o.w === it.it.w, it);
      });
      box.appendChild(b);
    });
    main.appendChild(box);
  }
  /* 看义打词：给中文义 + 首字母 + 字母数，自己敲出来。
     本机没有英文嗓时用它兜底，不出声也能练拼写。 */
  function rvPaintSpell(it) {
    var main = $("rvMain");
    var w = it.it.w;
    var cue = document.createElement("div");
    cue.className = "spell-cue";
    if (!it.it.m && !it.it.p) {
      /* 文章里捡的生词没有释义：直接听发音拼，首字母和格数还在，够练 */
      cue.innerHTML = '<span class="sc-m">生词 · 先听发音，再把拼写打出来</span><span class="sc-p"></span>';
      if (rvAudioOk()) { hushSpeak(0); speak(w, true); }
    } else {
      cue.innerHTML = '<span class="sc-m">' + escapeHtml((it.it.m || "").split("；")[0]) + "</span>" +
        '<span class="sc-p">' + escapeHtml(it.it.p || "") + "</span>";
    }
    main.appendChild(cue);
    var mask = document.createElement("div");
    mask.className = "spell-mask";
    mask.id = "rvMask";
    /* 一字母一格：首字母已给，其余打一个填一个，对的变绿、错的变红。
       撇号、连字符这类符号（clinic's）占一格但是给定字符，不用打 */
    for (var mi = 0; mi < w.length; mi++) {
      var cell = document.createElement("span");
      var mch = w.charAt(mi);
      var mgiven = mi === 0 || !/[a-z]/i.test(mch);
      cell.className = "sp-cell" + (mgiven ? " is-given" : "");
      cell.textContent = mgiven ? mch : "·";
      mask.appendChild(cell);
    }
    main.appendChild(mask);
    var row = document.createElement("div");
    row.className = "spell-row";
    var inp = document.createElement("input");
    inp.type = "text";
    inp.id = "rvInput";
    inp.className = "spell-input";
    inp.setAttribute("autocomplete", "off");
    inp.setAttribute("autocapitalize", "off");
    inp.setAttribute("spellcheck", "false");
    inp.setAttribute("inputmode", "latin");
    inp.setAttribute("aria-label", "把单词拼出来");
    inp.placeholder = w.length + " 个字母";
    inp.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); if (!e.repeat && !e.isComposing) rvSpellSubmit(it); return; }
      /* 每个字母一下，音高跟着字母走，打词也有手感 */
      if (e.key && e.key.length === 1 && /[a-zA-Z]/.test(e.key)) sfx.key(e.key.toLowerCase());
    });
    inp.addEventListener("input", function () { rvSpellSync(it); });
    row.appendChild(inp);
    var go = document.createElement("button");
    go.type = "button";
    go.className = "spell-go";
    go.id = "btnRvSpell";
    go.textContent = "提交";
    go.addEventListener("click", function () { rvSpellSubmit(it); });
    row.appendChild(go);
    main.appendChild(row);
    var tip = document.createElement("p");
    tip.className = "spell-tip";
    tip.id = "rvSpellTip";
    tip.textContent = "打错一次可以再试 · 回车提交";
    main.appendChild(tip);
    if (RV.entered) setTimeout(function () { rvFocus(inp); }, 30);
  }
  /* 输入的字母实时映射到格子上：对绿错红，没打到的回到点 */
  function rvSpellSync(it) {
    var inp = $("rvInput"), mask = $("rvMask");
    if (!inp || !mask) return;
    var v = (inp.value || "").toLowerCase().replace(/[^a-z]/g, "");
    var w = it.it.w;
    var letters = w.toLowerCase().replace(/[^a-z]/g, "");
    var cells = mask.querySelectorAll(".sp-cell");
    var li = 0;
    for (var i = 0; i < cells.length; i++) {
      var ch = w.charAt(i);
      if (!/[a-z]/i.test(ch)) {
        cells[i].className = "sp-cell is-given";
        cells[i].textContent = ch;
        continue;
      }
      var idx = li++;
      var c = v.charAt(idx);
      var given = idx === 0;
      var hit = !!c && c === ch.toLowerCase();
      cells[i].className = "sp-cell" + (given ? " is-given" : "") + (c ? (hit ? " is-ok" : " is-bad") : "");
      cells[i].textContent = given ? ch : (c || "·");
    }
    var tip = $("rvSpellTip");
    if (tip && inp.value) {
      if (v.length > letters.length) {
        tip.className = "spell-tip is-bad";
        tip.textContent = "多了 " + (v.length - letters.length) + " 个字母";
      } else if (tip.classList.contains("is-bad")) {
        tip.className = "spell-tip";
        tip.textContent = "打错一次可以再试 · 回车提交";
      }
    }
  }
  /* 差在哪：先说长短，一样长就指出第几个字母不对（不给答案） */
  function rvSpellWhere(w, v) {
    var letters = w.toLowerCase().replace(/[^a-z]/g, "");
    if (v.length < letters.length) return "少了 " + (letters.length - v.length) + " 个字母";
    if (v.length > letters.length) return "多了 " + (v.length - letters.length) + " 个字母";
    for (var i = 0; i < letters.length; i++) {
      if (v.charAt(i) !== letters.charAt(i)) return "第 " + (i + 1) + " 个字母不对";
    }
    return "";
  }
  function rvSpellSubmit(it) {
    if (!RV || RV.done || it.done) return;
    var inp = $("rvInput");
    var v = ((inp && inp.value) || "").trim().toLowerCase().replace(/[^a-z]/g, "");
    if (!v) { rvFocus(inp); return; }
    if (v === it.it.w.toLowerCase().replace(/[^a-z]/g, "")) { rvAnswer(true, it); return; }
    it.tries = (it.tries || 0) + 1;
    sfx.err();
    var where = rvSpellWhere(it.it.w, v);
    /* 第一次错只提示；第二次错按「没认对」收尾，结论里会记成下次再练 */
    if (it.tries >= 2) { rvAnswer(false, it, where); return; }
    var tip = $("rvSpellTip");
    if (tip) {
      tip.className = "spell-tip is-bad";
      tip.textContent = "差一点 · " + where + " · 再试一次";
    }
    if (inp) {
      inp.classList.add("is-shake");
      setTimeout(function () { inp.classList.remove("is-shake"); }, 380);
      rvFocus(inp);
      var prefix = 0;
      while (prefix < v.length && v[prefix] === it.it.w[prefix]) prefix++;
      inp.setSelectionRange(prefix, inp.value.length);
    }
  }
  function rvPaintListen(it) {
    var main = $("rvMain");
    var play = document.createElement("button");
    play.type = "button";
    play.className = "listen-play";
    play.id = "btnRvPlay";
    play.innerHTML = '<span class="lp-icon" aria-hidden="true">▶</span><span>再听一遍</span>';
    play.addEventListener("click", function () { audio(); rvPlay(it, true); });
    main.appendChild(play);
    var box = document.createElement("div");
    box.className = "listen-cards";
    box.id = "rvCards";
    var opts = rvOpts(it, 4);
    shuffle(opts).forEach(function (o) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "listen-card";
      b.dataset.w = o.w;
      b.textContent = o.w;
      tapBind(b, function () { rvAnswer(o.w === it.it.w, it); });
      box.appendChild(b);
    });
    main.appendChild(box);
    var reveal = document.createElement("button");
    reveal.type = "button";
    reveal.className = "ghost-btn";
    reveal.id = "btnRvReveal";
    reveal.textContent = "没出声？直接看答案";
    reveal.hidden = true;
    reveal.addEventListener("click", function () { rvReveal(it); });
    main.appendChild(reveal);
    rvPlay(it, false);
  }
  function rvPlay(it, force) {
    if (!RV || RV.cur !== it || it.done) return;
    /* 复习一次只念一个词：先把上一词的声音、排队都掐掉再念新的。
       不掐的话，上一词还没念完（或还排在队列里），新词跟在它后面，
       玩家听到的是上一个词、题面已经是新词 —— 就是「发音和单词对不上」。 */
    hushSpeak(0);
    var mark = speakLog.length ? speakLog[speakLog.length - 1].i : 0;
    speak(it.it.w, "room", true);
    var el = $("rvState");
    var ticks = 0;
    var timer = setInterval(function () {
      if (!RV || RV.cur !== it || it.done) { clearInterval(timer); return; }
      var started = false;
      for (var i = speakLog.length - 1; i >= 0; i--) {
        var r = speakLog[i];
        if (r.i <= mark) break;
        if (r.phase === "start" && r.w === it.it.w) { started = true; break; }
      }
      if (started) {
        clearInterval(timer);
        el.className = "review-state is-on";
        el.textContent = "听着选 · 没听清再点一次";
        if ($("btnRvReveal")) $("btnRvReveal").hidden = true;
        return;
      }
      if (++ticks > 60) {
        clearInterval(timer);
        el.className = "review-state is-bad";
        el.textContent = "这台设备没出声 · 可以直接看答案，不算你错";
        if ($("btnRvReveal")) $("btnRvReveal").hidden = false;
      }
    }, 100);
  }
  function rvMark(it, ok, picked) {
    var els = $("rvMain").querySelectorAll(".ctx-block, .listen-card, .mean-card");
    for (var i = 0; i < els.length; i++) {
      els[i].disabled = true;
      if (els[i].dataset.w === it.it.w) els[i].classList.add("is-ok");
      else if (picked && els[i].dataset.w === picked) els[i].classList.add("is-bad");
    }
  }
  function rvAnswer(ok, it, why, picked) {
    if (!RV || RV.done || it.done) return;
    it.done = true;
    RV.answered++; RV.clicks++;
    var _td = todayRoll();
    _td.reviewed++;
    if (ok) _td.right++; else _td.wrong = (_td.wrong | 0) + 1;
    if (RV.book) {
      _td.bkRev = (_td.bkRev | 0) + 1;
      if (!ok) _td.bkWrong = (_td.bkWrong | 0) + 1;
    }
    if (RV.loop) {
      if (ok) RV.roundRight = (RV.roundRight | 0) + 1;
      else RV.roundWrong = (RV.roundWrong | 0) + 1;
    }
    revLogBump(!!RV.book, ok);
    save();
    rvMark(it, ok, picked);
    var el = $("rvState");
    if (ok) {
      RV.right++;
      /* 连对：一次就答对才连得上，打错或看答案都断 */
      if (!it.tries) RV.streak = (RV.streak || 0) + 1;
      else RV.streak = 0;
      RV.streakBest = Math.max(RV.streakBest || 0, RV.streak || 0);
      review(it.it.w, true);
      sfx.hit();
      /* 认对了就给两点记忆点，每天封顶；只影响图鉴，不影响战力 */
      if (memGain(2) && $("codexCount")) $("codexCount").textContent = ownedWords().length;
      el.className = "review-state is-ok";
      el.textContent = (it.tries ? "订正成功 · " : "对 · ") + it.it.w + " " + (it.it.p || "") + " " + (it.it.m || "") +
        (RV.streak >= 2 ? " · 连对 " + RV.streak : "");
    } else {
      RV.wrong++;
      RV.streak = 0;
      RV.misses[it.it.w] = 1;
      review(it.it.w, false);
      el.className = "review-state is-bad";
      el.textContent = "不对 · " + (why ? why + " · " : "") +
        "应该是 " + it.it.w + " " + (it.it.p || "") + " " + (it.it.m || "");
    }
    $("btnRvNext").hidden = false;
    $("btnRvNext").querySelector("span").textContent =
      (RV.i + 1 >= RV.list.length) ? (RV.loop ? "再打一轮" : "看这一轮的收获") : "下一词";
    rvFocus($("btnRvNext"));
  }
  function rvReveal(it) {
    if (!RV || RV.done || it.done) return;
    it.done = true;
    RV.answered++; RV.clicks++;
    RV.reveals[it.it.w] = 1;
    RV.streak = 0;
    rvMark(it, false);
    var el = $("rvState");
    el.className = "review-state";
    el.textContent = "没听到也没关系 · 答案是 " + it.it.w + " " + (it.it.p || "") + " " + (it.it.m || "");
    $("btnRvNext").hidden = false;
    $("btnRvNext").querySelector("span").textContent =
      (RV.i + 1 >= RV.list.length) ? (RV.loop ? "再打一轮" : "看这一轮的收获") : "下一词";
  }
  function rvNext() {
    if (!RV) return;
    RV.clicks++;
    if (RV.done) { rvGoNext(); return; }
    RV.i++;
    if (RV.i >= RV.list.length) {
      if (RV.loop) { rvLoopReset(); return; }
      rvDone(); return;
    }
    rvPaint();
  }
  /* 循环拼写：一轮打完不收摊，把答题状态抹掉从第一个词接着打。
     第一轮打完顺手结算一次错词本护盾，和整批练一遍的收益对齐。 */
  function rvLoopReset() {
    var doneRound = RV.round, rr = RV.roundRight | 0, rw = RV.roundWrong | 0;
    var buff = 0;
    if (!RV.loopBuffGiven) { RV.loopBuffGiven = 1; buff = reviewBuffGrant(); }
    var t = todayRoll();
    t.loop = (t.loop | 0) + 1;
    save();
    RV.round++;
    RV.roundRight = 0; RV.roundWrong = 0;
    RV.i = 0;
    RV.list.forEach(function (x) { x.done = false; x.tries = 0; });
    RV.cur = null;
    rvPaint();
    var el = $("rvState");
    if (el) {
      el.className = "review-state is-on";
      el.textContent = "第 " + doneRound + " 轮收工：对 " + rr + " · 又错 " + rw +
        " · 今天第 " + t.loop + " 轮，接着来第 " + RV.round + " 轮" +
        (buff ? " · 这一轮认对够多，下一场开场 +1 护盾" : "");
    }
  }
  /* 错词本整批复完给一枚「复习护盾」：下一场开场 +1 盾，每天封顶 2 枚。
     只认错词本整批（不是单行、也不是地图随手复习），且认对过半才发，防止点完就退。 */
  function reviewBuffGrant() {
    if (!RV || !RV.book) return 0;
    if (RV.list.length < 2) return 0;
    if (RV.right < Math.ceil(RV.list.length * 0.6)) return 0;
    var t = todayRoll();
    if ((t.buffN || 0) >= 2) return 0;
    t.buffN = (t.buffN || 0) + 1;
    store.reviewBuff = (store.reviewBuff || 0) + 1;
    save();
    return 1;
  }

  function rvDone() {
    RV.done = true;
    var total = RV.list.length;
    var buff = reviewBuffGrant();
    $("rvKicker").textContent = "复习 · 完成";
    $("rvTitle").textContent = RV.right === total
      ? (total === 3 ? "三个都认对了" : total + " 个全认对了")
      : "这一轮复习完了";
    var buffMsg = "";
    if (buff) {
      buffMsg = " · 下一场开场 <b>+1 护盾</b>（今日 " + (store.today.buffN || 0) + "/2）";
    } else if (RV.book && ((store.today && store.today.buffN) || 0) >= 2) {
      buffMsg = " · 今天的复习护盾已拿满 2 次";
    }
    var _t = todayRoll();
    $("rvGain").innerHTML = "认对 <b>" + RV.right + "/" + total + "</b> 个 · 不花金币也没掉血。" +
      "认对的词下次出现得更晚，没认对的会更早回来。" + buffMsg +
      "<br><span class=\"rv-today\">今天累计复习 <b>" + (_t.reviewed | 0) + "</b> 次 · 又错了 <b>" + (_t.wrong | 0) + "</b> 次</span>";
    var main = $("rvMain");
    main.innerHTML = "";

    /* 逐个词只留一个结论：过了 / 下次再练。点开能看到词义，不再展开成长句。 */
    var box = document.createElement("div");
    box.className = "rv-sum";
    RV.list.forEach(function (x) {
      var bad = !!RV.misses[x.it.w];
      /* 第三态：没听清直接看答案的。不算错、也不算答对，如实标出来。 */
      var seen = !bad && !!(RV.reveals && RV.reveals[x.it.w]);
      var p = document.createElement("p");
      p.className = "rv-res " + (bad ? "is-again" : seen ? "is-seen" : "is-ok");
      p.innerHTML = "<span class=\"rv-tag\">" + (bad ? "下次再练" : seen ? "看了答案" : x.tries ? "已订正" : "答对") + "</span>" +
        "<b>" + escapeHtml(x.it.w) + "</b> " + escapeHtml(x.it.m || "") +
        "<i>" + (bad ? "更早回来" : seen ? "没算对也没算错" : "下次晚点见") + "</i>";
      box.appendChild(p);
    });
    main.appendChild(box);

    /* 连对：一次没打错才连得上，说一句就够了，不另加奖励 */
    if ((RV.streakBest || 0) >= 2) {
      var st = document.createElement("p");
      st.className = "rv-streak";
      st.textContent = "最长连对 " + RV.streakBest + " 个 · 一次没打错";
      main.appendChild(st);
    }

    /* 第三种状态：下一步进哪一间。不是又一句总结，而是地图上真要走的下一步。 */
    var t = rvTarget();
    var nx = document.createElement("button");
    nx.type = "button";
    nx.className = "rv-next";
    nx.id = "btnRvNextRoom";
    if (t) {
      nx.innerHTML = "<span>下一步</span><b>进「" + escapeHtml(rvRoomName(t.type)) + "」</b>" +
        "<i>回地图会指给你看</i><em>›</em>";
      nx.addEventListener("click", rvGoNext);
    } else {
      nx.innerHTML = RV.book
        ? "<span>下一步</span><b>回错词本</b><i>本子上的词都还在</i><em>›</em>"
        : "<span>下一步</span><b>这一层走完了</b><i>回地图看新的分支</i><em>›</em>";
      nx.addEventListener("click", function () { rvClose(false, "这一层走完了 · 回地图"); });
    }
    main.appendChild(nx);

    $("rvState").className = "review-state";
    $("rvState").textContent = "上面三条都可以点：继续走，或者直接回地图。";
    $("btnRvNext").hidden = true;
    $("btnRvMap").hidden = false;
    $("btnRvExit").hidden = true;
    rvFocus(nx);
  }
  /* 结算页的「下一步」：回地图，并把要走的那一格点亮；不替玩家进房。 */
  function rvGoNext() {
    if (!RV) return;
    var t = rvTarget();
    var msg = t ? "下一步：进「" + rvRoomName(t.type) + "」（地图上亮着）" : "回地图看下一步";
    var id = t ? t.id : null;
    rvClose(false, msg);
    if (!id) return;
    var el = document.querySelector('.map-node[data-id="' + id + '"]');
    if (!el) return;
    el.classList.add("is-nudge");
    setTimeout(function () { el.classList.remove("is-nudge"); }, 2600);
  }
  function rvClose(byExit, hintText) {
    if (!RV) return;
    var _home = !!RV.home, _book = !!RV.book;
    RV.exited = !!byExit;
    var snap = rvSnapshot();
    window.__wtReview = RV;
    window.__wtReview.last = snap;
    RV = null;
    if (_book) { show("s-book"); paintBook(); return; }
    if (_home) { show("s-home"); renderHome(); return; }
    show("s-dungeon");
    renderMap(hintText || (byExit ? "先不复习 · 回地图" : "复习完成 · 回地图"));
  }

  /* ---------------- 错词本 ----------------
     漏过、拼错过的词全部记在 store.cards 的 lapses 上（本来就跟词卡一起存盘）。
     错词本只是把这批词摊开成一份常驻名单：过多少关、关掉重开都还在；
     认熟了（master ≥ 3）也只是挪到「已掌握」那一栏，不从本子上删。 */
  var BOOK_MASTER = 3;
  /* 战斗中记进错词本的词先攒着：战斗界面不弹提示，
     回到地图（提示条）和首页（错词本下面一行）再说。打开错词本就算看过。 */
  function bookPendingPush(w) {
    var p = store.bkPending;
    if (!p || !(p.words instanceof Array)) p = store.bkPending = { words: [] };
    if (p.words.indexOf(w) < 0) {
      p.words.push(w);
      if (p.words.length > 20) p.words.shift();
    }
  }
  function bookPendingWords() {
    var p = store.bkPending;
    return (p && p.words instanceof Array) ? p.words : [];
  }
  function bookPendingDone() {
    if (store.bkPending) { store.bkPending.words = []; save(); }
  }
  function bookPendingMapHint() {
    var list = bookPendingWords();
    var el = $("dgHint");
    if (!list.length || !el) return;
    el.textContent += "　｜　错词本新进 " + list.length + " 个：" +
      list.slice(0, 3).join("、") + (list.length > 3 ? " 等" : "");
  }
  function bookRows() {
    var wait = [], done = [];
    Object.keys(store.cards || {}).forEach(function (w) {
      var c = store.cards[w];
      if (!c || !c.lapses) return;
      var row = { w: w, it: rvWord(w), n: c.lapses | 0, miss: c.miss | 0, last: c.last || 0, master: c.master | 0, custom: !!c.custom };
      /* 自建词单里的词不在 WORDS 表里，词性别空着 */
      if (!row.it.p && !row.it.m) {
        (store.custom || []).forEach(function (r) {
          if (r && r[0] === w && (!row.it.p && !row.it.m)) {
            row.it = { w: w, p: String(r[1] || ""), m: String(r[2] || ""), ipa: String(r[3] || "") };
          }
        });
      }
      /* 词库换版、自建词单删掉之后，本子上可能剩下已经没有释义的词：
         留在本子上当记录，但别把它拉去练（练也没中文可看）。
         从文章里手动捡的生词例外——它们本来就没释义，用听写练。 */
      if (!row.it.m && !row.it.p && !row.it.custom) {
        row.gone = true;
        row.it = { w: w, p: "", m: "（这个词已经不在词库里）" };
      }
      if ((c.master | 0) >= BOOK_MASTER) done.push(row); else wait.push(row);
    });
    var byLast = function (a, b) { return b.last - a.last; };
    wait.sort(byLast); done.sort(byLast);
    return { wait: wait, done: done };
  }
  function bookWhen(t) {
    if (!t) return "还没记时间";
    var d = Math.floor((Date.now() - t) / 864e5);
    if (d <= 0) return "今天";
    if (d === 1) return "昨天";
    if (d < 30) return d + " 天前";
    return Math.floor(d / 30) + " 个月前";
  }
  function paintBook() {
    paintBookToday();
    var rows = bookRows();
    var miss = rows.wait.concat(rows.done).reduce(function (a, r) { return a + r.n; }, 0);
    var buff = store.reviewBuff | 0;
    $("bkStat").innerHTML = "待认 <b>" + rows.wait.length + "</b> 个 · 已掌握 <b>" + rows.done.length + "</b> 个 · 累计漏 <b>" + miss + "</b> 次" +
      (buff ? " · 待用护盾 <b>" + buff + "</b>" : "");
    var main = $("bkMain");
    main.innerHTML = "";

    function section(title, list, cls) {
      var sec = document.createElement("div");
      sec.className = "bk-sec " + cls;
      var head = document.createElement("div");
      head.className = "bk-sec-head";
      head.innerHTML = "<span>" + title + "</span><b>" + list.length + "</b>";
      sec.appendChild(head);
      list.forEach(function (r) {
        var row = document.createElement("div");
        row.className = "bk-row" + (r.gone ? " is-gone" : "");
        row.dataset.w = r.w;
        row.tabIndex = 0;
        row.innerHTML =
          '<b class="bk-w">' + escapeHtml(r.w) + "</b>" +
          (r.custom ? '<em class="bk-tag">生词</em>' : "") +
          '<i class="bk-p">' + escapeHtml(r.it.p || "") + "</i>" +
          '<span class="bk-m">' + escapeHtml(r.it.m || "") + "</span>" +
          '<em class="bk-n">漏 ' + r.n + " 次" + (r.miss ? " · 打错 " + r.miss + " 次" : "") + "</em>" +
          '<u class="bk-t">' + bookWhen(r.last) + "</u>" +
          (r.gone ? '<s class="bk-go is-off">练不了</s>' : '<s class="bk-go">练 ›</s>');
        if (r.gone) { sec.appendChild(row); return; }
        var go = function () { audio(); rvOpen("book", [r.it]); };
        tapBind(row, go);
        row.addEventListener("keydown", function (ev) {
          if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); go(); }
        });
        sec.appendChild(row);
      });
      main.appendChild(sec);
    }

    if (!rows.wait.length && !rows.done.length) {
      var empty = document.createElement("p");
      empty.className = "bk-empty";
      empty.textContent = "本子还是空的：同一个词一次里打错超过 3 次、或者整词漏掉，会自动记上来，过多少关都不会丢。";
      main.appendChild(empty);
    } else {
      if (rows.wait.length) section("待认", rows.wait, "is-wait");
      if (rows.done.length) section("已掌握", rows.done, "is-done");
    }

    var trainable = rows.wait.filter(function (r) { return !r.gone; });
    $("btnBkTrain").hidden = !trainable.length;
    $("btnBkTrain").querySelector("span").textContent =
      "练这批待认的词（" + trainable.length + "）";
    if ($("btnBkLoop")) {
      var loopable = loopRows();
      $("btnBkLoop").hidden = !loopable.length;
      $("btnBkLoop").textContent = loopable.length
        ? "循环拼写 · " + loopable.length + " 个词一轮接一轮"
        : "循环拼写 · 本子空了";
    }
    $("bkTip").textContent = rows.wait.length
      ? "按漏词次数与最近一次排的序 · 点任意一行就练那一个词"
      : "没有待认的词了 · 已掌握的也留着，随时翻得回来";
  }
  function openBook() { show("s-book"); paintBook(); bookPendingDone(); }
  /* 错词本顶上的「今天」和最近 7 天：让本子看得见在用。
     今天复习过多少（含地图/首页随手复习）、又错了多少、从本子练了多少、循环了几轮。 */
  function paintBookToday() {
    var el = $("bkToday");
    if (!el) return;
    var t = todayRoll();
    var days = [], max = 1;
    for (var i = 6; i >= 0; i--) {
      var d = new Date();
      d.setDate(d.getDate() - i);
      var k = d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
      var e = (store.revLog && store.revLog[k]) || { r: 0, w: 0, b: 0, bw: 0 };
      if ((e.r | 0) > max) max = e.r | 0;
      days.push({
        k: k,
        label: i === 0 ? "今天" : i === 1 ? "昨天" : (d.getMonth() + 1) + "/" + d.getDate(),
        r: e.r | 0, w: e.w | 0, b: e.b | 0, bw: e.bw | 0
      });
    }
    var html = '<p class="bk-today-line">今天复习 <b>' + (t.reviewed | 0) + "</b> 次 · 又错了 <b>" + (t.wrong | 0) + "</b> 次";
    if (t.bkRev | 0) html += " · 从本子练 <b>" + (t.bkRev | 0) + "</b> 次（又错 <b>" + (t.bkWrong | 0) + "</b>）";
    if (t.loop | 0) html += " · 循环 <b>" + (t.loop | 0) + "</b> 轮";
    if (!(t.reviewed | 0)) html = '<p class="bk-today-line is-idle">今天还没复习 · 下面点「循环拼写」就能一轮轮练下去';
    html += "</p>";
    html += '<div class="bk-days-head"><span>最近 7 天</span><span>复习 / 又错</span></div>';
    html += '<div class="bk-days">';
    days.forEach(function (d) {
      var wpct = d.r ? Math.max(3, Math.round(d.r / max * 100)) : 0;
      var bpct = d.r ? Math.round(d.w / d.r * 100) : 0;
      html += '<div class="bk-day' + (d.r ? "" : " is-idle") + '">' +
        "<span>" + d.label + "</span>" +
        '<i><u style="width:' + wpct + '%"></u><s style="width:' + bpct + '%"></s></i>' +
        "<b>" + d.r + " / " + d.w + "</b></div>";
    });
    html += "</div>";
    el.innerHTML = html;
  }
  function bookTrainWait() {
    var wait = bookRows().wait.filter(function (r) { return !r.gone; })
      .map(function (r) { return r.it; });
    if (!wait.length) return false;
    return rvOpen("book", wait);
  }
  /* 错词本「循环拼写」：只出打词，一轮打完自动接回第一个，练到玩家自己喊停。
     本子上没有释义的残词（词库换版留下的）进不了拼写，直接跳过。 */
  /* 循环拼写练哪些词：先待认；待认练空了就接着练「已掌握」的，
     这样本子一直有得练，不会练到某一批就见底。 */
  function loopRows() {
    var rows = bookRows();
    var wait = rows.wait.filter(function (r) { return !r.gone && r.it.m; });
    if (wait.length) return wait;
    return rows.done.filter(function (r) { return !r.gone && r.it.m; });
  }
  function bookSpellLoop() {
    var rows = loopRows();
    if (!rows.length) return false;
    return rvOpen("book", rows.map(function (r) { return r.it; }), { mode: "spell", loop: true });
  }
  function bookCountSync() {
    if (!$("bookCount")) return;
    var rows = bookRows();
    $("bookCount").textContent = String(rows.wait.length + rows.done.length);
    var btn = $("btnBook");
    if (btn) btn.classList.toggle("is-empty", rows.wait.length === 0);
  }

  /* 有些内嵌 WebView（小红书 / 微信）点击卡片不合成 click，只有 pointerup。
     两边都接，700ms 内只算一次；拖动超过 10px 不算点按。 */
  function tapBind(el, fn) {
    /* 按「手势」去重，不按时间窗：一次 down-up 记一次操作，顺手压掉的只是
       同一手势里紧跟的那颗合成 click。以前用 700ms 时间窗，连点两下会被吞。 */
    var sx = 0, sy = 0, moved = false, skipClick = false;
    el.addEventListener("pointerdown", function (e) {
      sx = e.clientX; sy = e.clientY; moved = false; skipClick = false;
    });
    el.addEventListener("pointermove", function (e) {
      if (Math.abs(e.clientX - sx) > 10 || Math.abs(e.clientY - sy) > 10) moved = true;
    });
    el.addEventListener("pointerup", function (e) {
      if (moved) return;
      skipClick = true;
      fn(e);
    });
    el.addEventListener("pointercancel", function () { moved = true; });
    el.addEventListener("click", function (e) {
      if (skipClick) { skipClick = false; return; }
      fn(e);
    });
  }

  /* ---- 听音辨义 ---- */

  var LR = null;
  var LISTEN_OPTIONS = 6;

  function startListenRoom() {
    var dg = RUN.dg;
    var pool = (dg && dg.group && dg.group.length ? dg.group : WORDS).slice();
    var picks = [], used = {};
    var guard = 0;
    while (pool.length && picks.length < 6 && guard++ < 200) {
      var it = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
      if (!it || !it.w || used[it.w]) continue;
      used[it.w] = 1;
      picks.push(it);
    }
    if (!picks.length) { finishSideRoom("听音房没有词可考，先跳过", 0, 0); return; }
    LR = { i: 0, list: picks, right: 0, wrong: 0, audioFail: 0, done: false, cur: null, t0: performance.now() };
    $("btnListenSkip").classList.remove("is-urgent");
    show("s-listen");
    paintListenRound();
  }

  /* 六个选项：正确答案 + 五个释义不同的干扰项。
     展示的是中文释义而不是拼写——听懂词以后要能认出它的意思，
     不能靠词形长短或首字母蒙。释义必须互不相同，否则会出现两个「都对」。 */
  function listenOptions(it) {
    var opts = [it], guard = 0;
    var need = Math.min(LISTEN_OPTIONS, WORDS.length);
    while (opts.length < need && guard++ < 1200) {
      var cand = WORDS[Math.floor(Math.random() * WORDS.length)];
      if (!cand || !cand.w || cand.w === it.w || !cand.m) continue;
      var dup = false;
      for (var i = 0; i < opts.length; i++) {
        if (opts[i].w === cand.w || opts[i].m === cand.m) dup = true;
      }
      if (dup) continue;
      opts.push(cand);
    }
    return shuffle(opts.slice());
  }

  function paintListenRound() {
    var it = LR.list[LR.i];
    LR.cur = it;
    LR.done = false;
    $("listenKicker").textContent = "听音辨义 · " + (LR.i + 1) + "/" + LR.list.length;
    $("listenState").className = "listen-state";
    $("listenState").textContent = "正在播放…";
    LR.heard = false;
    LR.roundMark = speakLog.length ? speakLog[speakLog.length - 1].i : 0;
    var box = $("listenCards");
    box.innerHTML = "";
    listenOptions(it).forEach(function (o) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "listen-card";
      b.textContent = o.m;
      b.dataset.w = o.w;
      b.setAttribute("aria-label", o.m);
      tapBind(b, function () { chooseListen(o, b); });
      box.appendChild(b);
    });
    playListenWord();
  }

  /* 播放 + 用事件日志判定「真的开口了」。这里不猜：转录到 start 才算出声。
     本机音色排队时开口能晚到五秒多，所以判定窗口给到六秒；
     一轮之内只要这一词开过口就算过，不因为点了「再听一遍」而重复计数。
     手动重听（force）要能打断「正在念 / 已在队里」的去重，否则点了没反应。 */
  function playListenWord(force) {
    var it = LR && LR.cur;
    if (!it) return;
    var mark = LR.roundMark || 0;
    if (force) {
      for (var q = speakQ.length - 1; q >= 0; q--) { if (speakQ[q].w === it.w) speakQ.splice(q, 1); }
    }
    var stateEl = $("listenState");
    if (store.sound === 0) {
      stateEl.textContent = "声音是关着的 · 去打开声音，或跳过本房";
      stateEl.className = "listen-state is-fail";
      $("btnListenSkip").classList.add("is-urgent");
      return;
    }
    speak(it.w, "room", !!force);
    var ticks = 0;
    var timer = setInterval(function () {
      if (!LR || LR.cur !== it) { clearInterval(timer); return; }
      var started = false, errored = false;
      for (var i = speakLog.length - 1; i >= 0; i--) {
        var r = speakLog[i];
        if (r.i <= mark) break;
        if (r.w !== it.w) continue;
        if (r.phase === "start") { started = true; break; }
        if (r.phase === "error") errored = true;
      }
      if (started) {
        clearInterval(timer);
        if (!LR.done && !LR.heard) {
          LR.heard = true;
          stateEl.textContent = "听着选 · 没听清再点一次";
          stateEl.className = "listen-state is-on";
        }
        return;
      }
      /* 发音已经明确报错（没嗓子、网络取不到）就别干等六秒，立刻提示跳过 */
      if (errored) {
        clearInterval(timer);
        if (LR.heard || LR.done) return;
        LR.audioFail++;
        stateEl.textContent = "这台设备没有出声 · 可以再点一次，或跳过本房";
        stateEl.className = "listen-state is-fail";
        $("btnListenSkip").classList.add("is-urgent");
        return;
      }
      if (++ticks > 60) {
        clearInterval(timer);
        if (LR.heard) return;
        LR.audioFail++;
        if (!LR.done) {
          stateEl.textContent = "这台设备没有出声 · 可以再点一次，或跳过本房";
          stateEl.className = "listen-state is-fail";
          $("btnListenSkip").classList.add("is-urgent");
        }
      }
    }, 100);
  }

  function chooseListen(o, el) {
    if (!LR || LR.done) return;
    var it = LR.cur;
    if (o.w === it.w) {
      LR.right++;
      LR.done = true;
      review(it.w, true);
      gainGold(6);
      sfx.win();
      el.classList.add("is-ok");
      $("listenState").className = "listen-state is-ok";
      $("listenState").textContent = "对 · " + it.w + (it.p ? " " + it.p : "") + " · " + (it.m || "");
      setTimeout(nextListen, 750);
    } else {
      if (!LR.wrongMarked) { LR.wrongMarked = true; LR.wrong++; review(it.w, false); }
      sfx.err();
      el.classList.add("is-bad");
      el.disabled = true;
      $("listenState").className = "listen-state is-try";
      $("listenState").textContent = "不是这条释义 · 再听一遍";
      playListenWord();
    }
  }

  function nextListen() {
    if (!LR) return;
    LR.i++;
    LR.wrongMarked = false;
    if (LR.i >= LR.list.length) { finishListen(false); return; }
    paintListenRound();
  }

  function finishListen(skipped) {
    if (!LR) return;
    var total = LR.list.length, right = LR.right, fails = LR.audioFail;
    LR = null;
    if (skipped) {
      finishSideRoom("听音房跳过 · 这台设备放不出声（已记入音频失败记录）", 0, 0);
      return;
    }
    finishSideRoom("听音辨义完成 " + right + "/" + total + (fails ? " · 有 " + fails + " 轮没出声" : ""),
      120, 15);
  }

  /* ---- 语境修复 ---- */

  var CONTEXT_ITEMS = [
    { s: "The new board voted to ____ the outdated rule instead of merely amending it.",
      w: "abolish", p: "v.", m: "废除；取消",
      why: "“instead of merely amending” 是反向线索：不是修修补补，而是彻底废掉。amend 恰恰是被否掉的那个做法。" },
    { s: "She was ____ to sign the contract, so she asked for another week to think it over.",
      w: "reluctant", p: "adj.", m: "不情愿的",
      why: "“asked for another week” 说明她不愿意签，而不是不能签（unable）或被禁止（forbidden）。" },
    { s: "Dust began to ____ on the shelves after the library closed for the summer.",
      w: "accumulate", p: "v.", m: "积累；堆积",
      why: "灰尘是自己一点点变多的，accumulate 强调逐渐累积；collect 通常要有人主动去收。" },
    { s: "The drug may have ____ effects on patients with heart trouble, so it is not prescribed to them.",
      w: "adverse", p: "adj.", m: "不利的；有害的",
      why: "心脏病人不能用，说明药物对他们有坏处，adverse effects 是固定搭配；beneficial 方向相反。" },
    { s: "With both sides refusing to compromise, a strike seemed ____.",
      w: "inevitable", p: "adj.", m: "不可避免的",
      why: "双方都不让步，罢工就是「迟早的事」，inevitable 表必然发生，而不是 possible 那种「有可能」。" },
    { s: "The manuscript is so ____ that readers must wear gloves and turn the pages with care.",
      w: "fragile", p: "adj.", m: "易碎的；脆弱的",
      why: "要戴手套、翻页要轻，指向纸本身极易损坏。valuable 解释不了「必须戴手套」这个动作。" },
    { s: "The evidence was used to ____ the argument rather than challenge it.",
      w: "reinforce", p: "v.", m: "加强；巩固",
      why: "“rather than challenge” 是反义线索：不是质疑它，而是给它加固。" },
    { s: "The lab is ____ to the library, so we can walk there in a minute.",
      w: "adjacent", p: "adj.", m: "邻近的；毗连的",
      why: "走一分钟就到，说明两栋楼挨着，adjacent to 是固定搭配；distant 与之相反。" },
    { s: "The difference between the two shades is so ____ that most people cannot see it.",
      w: "subtle", p: "adj.", m: "细微的；不易察觉的",
      why: "大多数人看不出来，说明差别很小很细，subtle；obvious 与后半句直接矛盾。" },
    { s: "The report warned that a longer drought could ____ the food shortage in the region.",
      w: "aggravate", p: "v.", m: "加剧；使恶化",
      why: "旱情更久只会让缺粮更严重，aggravate 是「让坏的东西更坏」；relieve 方向相反。" },
    { s: "The city plans to ____ more funds to public transport next year.",
      w: "allocate", p: "v.", m: "分配；拨给",
      why: "把钱分给某个用途，是 allocate；collect 是收钱，不是分钱。" },
    { s: "A single careless remark was enough to ____ the whole negotiation.",
      w: "undermine", p: "v.", m: "削弱；暗中破坏",
      why: "一句话就把谈判的地基挖空了，undermine 强调从内部慢慢削弱；support 与之相反。" },
    { s: "Her account of the accident was so ____ that nobody could tell which car had come first.",
      w: "ambiguous", p: "adj.", m: "模糊的；有歧义的",
      why: "分不清先后，说明说法有两解，ambiguous；precise 会让先后一目了然。" },
    { s: "The company had to ____ the staff for the loss of their personal belongings.",
      w: "compensate", p: "v.", m: "补偿；赔偿",
      why: "东西丢了要给钱补上，compensate 就是这个动作；punish 是罚不是赔。" },
    { s: "The evidence against him was ____: three witnesses, a video and a signed receipt.",
      w: "comprehensive", p: "adj.", m: "全面的；综合的",
      why: "并列了三样东西，强调覆盖得全，comprehensive；partial 只覆盖一部分。" },
    { s: "His story ____ itself: he said he was at home, then that he was at the office.",
      w: "contradict", p: "v.", m: "反驳；与…矛盾",
      why: "前后两句对不上，就是自相矛盾，contradict；confirm 是印证。" },
    { s: "Without regular maintenance, the bridge will ____ much faster than expected.",
      w: "deteriorate", p: "v.", m: "恶化；变坏",
      why: "缺乏养护只会越来越差，deteriorate；improve 方向相反。" },
    { s: "The drug can ____ the pain, but it does not cure the disease.",
      w: "alleviate", p: "v.", m: "缓解；减轻",
      why: "只是让疼轻一点、病还在，alleviate 正合；eliminate 会把病也去掉，与后半句冲突。" },
    { s: "Only students who have paid the fee are ____ to use the lab.",
      w: "eligible", p: "adj.", m: "有资格的；合格的",
      why: "交费是门槛，跨过门槛才有资格，eligible；unable 说的是能力不是资格。" },
    { s: "The instructions were ____: a phone number, three steps, and who to call first.",
      w: "explicit", p: "adj.", m: "明确的；清楚的",
      why: "号码、步骤、先打给谁都写出来了，说明说得毫不含糊，explicit；vague 与之相反。" },
    { s: "Cheaper tickets would ____ a larger audience to come to the concerts.",
      w: "facilitate", p: "v.", m: "促进；使便利",
      why: "降价让更多人来变得容易，facilitate 是「使更容易发生」；prevent 相反。" },
    { s: "It is not ____ to rebuild the station this year: the budget covers only half of it.",
      w: "feasible", p: "adj.", m: "可行的；行得通的",
      why: "预算只够一半，方案行不通，feasible；profitable 讨论赚不赚钱，不是能不能做。" },
    { s: "The new tax will ____ a heavy burden on small businesses.",
      w: "impose", p: "v.", m: "施加；强加",
      why: "把负担加到别人身上，固定搭配 impose ... on；remove 是把负担拿掉。" },
    { s: "The donation was ____: no name, no address, just a bank transfer.",
      w: "anonymous", p: "adj.", m: "匿名的；无名的",
      why: "没有名字没有地址，只有一笔转账，anonymous 就是「不留名」；famous 与「没名字」冲突。" },
    { s: "The two events were ____: the power cut and the alarm went off in the same second.",
      w: "simultaneous", p: "adj.", m: "同时发生的",
      why: "同一秒发生，simultaneous 就是「同时」；successive 指一个接一个。" },
    { s: "After months of talks, the two sides finally managed to ____ their differences.",
      w: "reconcile", p: "v.", m: "调和；使和解",
      why: "把分歧摆平、让两边重新合得上，reconcile；ignore 是不理会，谈不到「finally managed」。" },
    { s: "The committee put forward a ____ proposal: the details still need to be worked out.",
      w: "preliminary", p: "adj.", m: "初步的；预备的",
      why: "细节还要再定，说明只是初步方案，preliminary；final 与「还要再定」冲突。" },
    { s: "In this region, dry winds ____ in late autumn and last until spring.",
      w: "prevail", p: "v.", m: "盛行；占优势",
      why: "说的是这段时间里哪种风「为主」，prevail；vanish 是消失，与持续到春天相反。" },
    { s: "The manager asked for a ____ review of the accounts, down to the last receipt.",
      w: "rigorous", p: "adj.", m: "严格的；缜密的",
      why: "查到每一张收据，说明审查很严，rigorous；casual 正好相反。" },
    { s: "The plan came under close ____ after the costs doubled.",
      w: "scrutiny", p: "n.", m: "细看；审查",
      why: "成本翻倍后被人盯着看，under close scrutiny 是固定搭配；applause 是鼓掌。" },
    { s: "He made a ____ offer, ready to walk away if the price went any higher.",
      w: "tentative", p: "adj.", m: "试探性的；暂定的",
      why: "随时准备走人，说明只是试试水，tentative；firm 是铁了心，与「准备走」矛盾。" },
    { s: "The village is ____ to flooding because it sits right beside the river.",
      w: "susceptible", p: "adj.", m: "易受影响的；易感的",
      why: "紧挨着河，容易被淹，susceptible to 是固定搭配；immune 是免疫，正好相反。" },
    { s: "Lack of sleep can ____ the immune system and make you catch colds easily.",
      w: "suppress", p: "v.", m: "抑制；压制",
      why: "免疫被压下去，才容易感冒，suppress；boost 会让免疫更强，与结果相反。" },
    { s: "The two candidates made ____ gains: neither pulled clearly ahead.",
      w: "negligible", p: "adj.", m: "微不足道的",
      why: "谁也没明显领先，说明涨幅小到可以忽略，negligible；huge 与「没拉开」冲突。" }
  ];

  CONTEXT_ITEMS = CONTEXT_ITEMS.concat([
    { s: "The doctor said the pills would ____ the pain but would not cure the disease.",
      w: "alleviate", p: "v.", m: "减轻；缓和",
      why: "“not cure” 说明只是让疼轻一点，alleviate；eliminate 意味着根治，与后半句冲突。" },
    { s: "His answer was so ____ that we still do not know whether he agreed.",
      w: "ambiguous", p: "adj.", m: "模棱两可的",
      why: "听完还不知道他同不同意，就是说得含糊；explicit 是说得明白，方向相反。" },
    { s: "Store owners ____ a rush before the holiday and hired extra staff in advance.",
      w: "anticipate", p: "v.", m: "预料；预期",
      why: "提前雇人，是因为算准了会有客流，anticipate；recall 是回想过去，不是预判。" },
    { s: "The deadline felt ____: nobody could explain why it fell on a Tuesday.",
      w: "arbitrary", p: "adj.", m: "任意的；武断的",
      why: "没人说得出理由，说明是随手定的，arbitrary；rational 是有道理可讲，相反。" },
    { s: "She is not loud, but she is remarkably ____ about what she wants.",
      w: "articulate", p: "adj.", m: "表达清楚的",
      why: "转折在「不吵」，但能把想法说得清楚，articulate；hesitant 是吞吞吐吐，相反。" },
    { s: "The museum confirmed that the painting was ____, not a later copy.",
      w: "authentic", p: "adj.", m: "真的；正宗的",
      why: "“not a copy” 直接否掉了赝品，authentic 是真品；imitation 正是被否定的那个。" },
    { s: "The essay has good ideas, but it never becomes a ____ argument.",
      w: "coherent", p: "adj.", m: "连贯的；条理清楚的",
      why: "有好想法却串不成一条线，coherent 讲的是连贯；fragmented 是支离破碎，相反。" },
    { s: "He worked overtime all week to ____ for the two days he missed.",
      w: "compensate", p: "v.", m: "补偿；弥补",
      why: "用加班把缺的两天补回来，compensate for 是固定搭配；punish 方向完全不对。" },
    { s: "The report is ____: it covers every district, not just the capital.",
      w: "comprehensive", p: "adj.", m: "全面的；综合的",
      why: "“every district” 说明覆盖面是全的，comprehensive；partial 是只覆盖一部分，相反。" },
    { s: "Her red coat made her ____ in a crowd of grey suits.",
      w: "conspicuous", p: "adj.", m: "显眼的；惹眼的",
      why: "红大衣在灰西装里一眼就能看见，conspicuous；invisible 是看不见，相反。" },
    { s: "Women ____ more than half of the students in this department.",
      w: "constitute", p: "v.", m: "构成；占",
      why: "说的是比例上占多少，constitute；exclude 是排除在外，意思不同。" },
    { s: "The plan is ____: the council split almost evenly for and against.",
      w: "controversial", p: "adj.", m: "有争议的",
      why: "票数几乎对半，说明争议很大，controversial；widely accepted 是广受认可，相反。" },
    { s: "Timing is ____ here: two days late and the deal is gone.",
      w: "crucial", p: "adj.", m: "关键的；至关重要的",
      why: "晚两天单子就没了，说明时间点是决定性的，crucial；optional 是可选的，相反。" },
    { s: "His influence began to ____ after he left the board.",
      w: "diminish", p: "v.", m: "减少；减弱",
      why: "离开董事会之后影响力变小，diminish；expand 是扩大，相反。" },
    { s: "Auditors found a ____ between the invoice and the bank record.",
      w: "discrepancy", p: "n.", m: "不一致；差异",
      why: "两张单据对不上，discrepancy 指的就是这种对不上的差额；match 是吻合，相反。" },
    { s: "He gave an ____ explanation, drawing diagrams for twenty minutes.",
      w: "elaborate", p: "adj.", m: "详尽的；精心制作的",
      why: "画了二十分钟图，说明讲得很细，elaborate；brief 是简短，相反。" },
    { s: "The claim sounds reasonable, but there is no ____ evidence for it.",
      w: "empirical", p: "adj.", m: "经验的；实证的",
      why: "“no evidence” 指的是缺实测数据，empirical 对的是理论推导；theoretical 才是它的反面。" },
    { s: "A little salt can ____ the sweetness of the soup.",
      w: "enhance", p: "v.", m: "增强；提升",
      why: "加盐让甜更明显，是提升而不是制造，enhance；reduce 是削弱，相反。" },
    { s: "The new bridge will ____ trade between the two towns.",
      w: "facilitate", p: "v.", m: "促进；使便利",
      why: "修桥是让贸易更顺，facilitate；hinder 是阻碍，正好相反。" },
    { s: "Prices ____ wildly in the weeks before the festival.",
      w: "fluctuate", p: "v.", m: "波动；起伏",
      why: "节前几周大起大落，fluctuate；stabilize 是稳住，相反。" },
    { s: "The data fit the ____ so well that nobody bothered to test another.",
      w: "hypothesis", p: "n.", m: "假设；假说",
      why: "数据吻合的是一套还没被证实的设想，hypothesis；conclusion 是已经得出的结论。" },
    { s: "Her silence was an ____ agreement to the plan.",
      w: "implicit", p: "adj.", m: "含蓄的；默示的",
      why: "没开口但算同意，是默示，implicit；explicit 是明说，相反。" },
    { s: "Tax breaks give firms an ____ to hire young workers.",
      w: "incentive", p: "n.", m: "激励；动机",
      why: "减税是让企业愿意招人的理由，incentive；penalty 是惩罚，方向相反。" },
    { s: "From the wet streets we ____ that it had rained overnight.",
      w: "infer", p: "v.", m: "推断；推论",
      why: "由湿街推出现在下过雨，是间接推断，infer；observe 是直接看到。" },
    { s: "The school tries to ____ new students into campus life in the first week.",
      w: "integrate", p: "v.", m: "使融合；整合",
      why: "让新生融进校园，integrate into；isolate 是隔开，相反。" },
    { s: "Nothing can ____ treating a patient that way.",
      w: "justify", p: "v.", m: "证明…正当",
      why: "“Nothing can” 说明找不到正当理由，justify 是辩护；condemn 是谴责，不是辩护。" },
    { s: "Different cultures ____ silence in very different ways.",
      w: "perceive", p: "v.", m: "察觉；理解成",
      why: "不同文化把沉默理解成不同的意思，perceive；ignore 是不理会，不是理解。" },
    { s: "His excuse was ____, but the timestamp proved it false.",
      w: "plausible", p: "adj.", m: "貌似合理的",
      why: "听着像真的，却被时间戳戳穿，plausible；absurd 是一听就荒唐，相反。" },
    { s: "These are ____ results; the full study ends in June.",
      w: "preliminary", p: "adj.", m: "初步的；预备的",
      why: "六月才结束，现在只是初步数据，preliminary；final 是最终，相反。" },
    { s: "Repeating the rule every morning only ____ the habit.",
      w: "reinforce", p: "v.", m: "强化；加固",
      why: "每天重复让习惯更牢，reinforce；weaken 是削弱，相反。" },
    { s: "The coating helps the roof ____ heat in winter.",
      w: "retain", p: "v.", m: "保留；保持",
      why: "涂层让屋顶把热留住，retain；release 是释放，相反。" },
    { s: "The two explosions were ____, within a second of each other.",
      w: "simultaneous", p: "adj.", m: "同时的",
      why: "相差不到一秒，算同时发生，simultaneous；sequential 是先后来，相反。" },
    { s: "The first attempt failed; ____ attempts went much better.",
      w: "subsequent", p: "adj.", m: "随后的",
      why: "第一次失败，后面几次好转，subsequent 指之后；previous 是之前，相反。" },
    { s: "Heavy rain will ____ trucks from reaching the port on time.",
      w: "impede", p: "v.", m: "阻碍；妨碍",
      why: "大雨让卡车到不了港口，是阻碍，impede；assist 是帮忙，相反。" },
    { s: "The warehouse still holds a ____ of last year's stock.",
      w: "surplus", p: "n.", m: "过剩；盈余",
      why: "去年的货还剩一堆，surplus 指多出来的部分；shortage 是短缺，相反。" },
    { s: "Engineers had to ____ the design after the first test failed.",
      w: "refine", p: "v.", m: "改进；精炼",
      why: "第一次测试失败后把方案往细里改，refine；abandon 是放弃，不是改进。" },
    { s: "Their views ____ on almost every point of the proposal.",
      w: "clash", p: "v.", m: "冲突；抵触",
      why: "几乎每一点都谈不到一块，clash；coincide 是一致，相反。" },
    { s: "Despite the losses, her ____ about next quarter has not faded.",
      w: "optimism", p: "n.", m: "乐观",
      why: "“Despite the losses” 是逆着坏消息仍看好，optimism；despair 是绝望，相反。" },
    { s: "The city will ____ cars in the old town on weekends.",
      w: "curb", p: "v.", m: "限制；抑制",
      why: "周末不让车进老城，curb 是压住数量；encourage 是鼓励，相反。" },
    { s: "This spelling mistake is ____ among beginners.",
      w: "prevalent", p: "adj.", m: "普遍的；流行的",
      why: "初学者里到处都是，prevalent；rare 是罕见，相反。" }
  ]);

  /* 语境房改成「整篇文章填词」：一篇短文里挖 6 个空，空就嵌在句子里，
     读下来是连贯的一篇，而不是 6 条互不相干的例句排成 6 行。
     每篇 6 个答案都取自 CONTEXT_ITEMS 那套词，复习里的语境线索照样能复用。 */
  var PASSAGES = [
    { id: "sleep", title: "Sleep and Memory", zh: "睡眠与记忆",
      text: "When our laboratory first put forward the [[1]] that sleep helps to consolidate memory, we had almost no [[2]] support for it: the idea was elegant, but nothing in the data had yet shown it to be true. Over the following two years we ran a [[3]] programme of tests. Every session was recorded, every score was checked twice by a second researcher, and any session that failed the checks was thrown away, because a careless design would have made the whole exercise worthless.\n\n" +
        "The [[4]] figures, drawn from only twelve volunteers, looked encouraging. Yet something refused to add up: a [[5]] of nine points appeared between the two groups on the second night, and nobody could explain where it had come from. The most [[6]] explanation was that our timing device had drifted by a few minutes. It had. Once the clock was corrected, the effect shrank to almost nothing, and we could not [[7]] it in a rerun.\n\n" +
        "Even so, we published, and we were careful to say that a link of this kind may simply [[8]] with a third factor such as age or general health. Two other laboratories tried to [[9]] our result and failed, which in the end told us less than we had hoped. None of this makes the original question less interesting; it only means that one small study cannot settle it. Looking back, our volunteers were all students, a [[10]] we should have flagged on the first page of the paper.",
      ans: [
        { w: "hypothesis", p: "n.", m: "假设；假说",
          why: "提出来的是一条还没被证实的假设，后面「data had yet shown it」正是在说它缺证据。" },
        { w: "empirical", p: "adj.", m: "经验的；实证的",
          why: "「几乎没有 ___ 支持」= 缺的是可测量的实证数据，不是道理讲不通。" },
        { w: "rigorous", p: "adj.", m: "严格的；严密的",
          why: "每场记录、每个分数核对两遍，说的是流程严密，修饰 programme 用形容词。" },
        { w: "preliminary", p: "adj.", m: "初步的；预备步骤",
          why: "只有十二个人、两年里最早那批数字，属于初步结果。" },
        { w: "discrepancy", p: "n.", m: "差异；不一致",
          why: "两组之间凭空差出九分、又解释不了，是两套数据对不上。" },
        { w: "plausible", p: "adj.", m: "似乎合理的；能说会道的",
          why: "「最 ___ 的解释」= 听起来最说得通的那个，sounds right 但还没验证。" },
        { w: "verify", p: "v.", m: "核实；证实",
          why: "could not ___ it = 重跑一遍也核实不了，前面要用动词原形。" },
        { w: "correlate", p: "v.", m: "关联；相关物",
          why: "may simply ___ with a third factor：只是和年龄、体质这类因素一起变化，不是因果。" },
        { w: "refute", p: "v.", m: "反驳；驳斥",
          why: "另外两个实验室想推翻这个结论却没能做到，tried to ___ 后面接动词。" },
        { w: "bias", p: "n.", m: "偏见；使有偏见",
          why: "志愿者全是学生，样本本身带偏向，是该在首页说明的局限。" }
      ],
      dis: [
        { w: "invariably", p: "adv.", m: "总是；一贯地" },
        { w: "thereby", p: "adv.", m: "从而；因此" },
        { w: "surplus", p: "n./adj.", m: "剩余；过剩的" },
        { w: "fragile", p: "adj.", m: "脆弱的；易碎的" },
        { w: "withstand", p: "v.", m: "承受；抵挡" }
      ] },

    { id: "bridge", title: "The Old River Bridge", zh: "老桥翻修",
      text: "City engineers spent three years arguing about the old river bridge. The steel had begun to [[1]] faster than the annual inspections suggested, and the deck shook whenever a heavy lorry crossed it. A [[2]] survey of all twelve spans, carried out by an outside firm, showed that four of them needed replacing, not the single span the council had assumed.\n\n" +
        "Rebuilding everything at once was not [[3]] within a single budget year, so the council chose a staged plan: the two worst spans first, then the rest in order of risk. They also had to [[4]] money away from a planned car park, which pleased almost nobody in the chamber. To [[5]] congestion during the works, one lane was closed and buses were sent along the road [[6]] to the station. Drivers complained for a month, then discovered that the detour was often faster than the old route had been.\n\n" +
        "None of this came cheap. The council's [[7]] for repairs had been cut for a decade, which goes some way towards explaining the [[8]] condition of the older spans. Engineers had to [[9]] work on the busiest crossing until the school holidays, and the final [[10]] came in twelve per cent above the figure first quoted to the public. The bill, in other words, was the price of years of delay.",
      ans: [
        { w: "decay", p: "v./n.", m: "腐烂；衰退",
          why: "钢材开始 ___ 得比年检估计的更快，begin to 后面接动词原形。" },
        { w: "thorough", p: "adj.", m: "彻底的；细致的",
          why: "十二跨全部查一遍，是一次彻底调查，修饰 survey 用形容词。" },
        { w: "feasible", p: "adj.", m: "可行的；行得通的",
          why: "一个预算年度内一次全修不现实，说的不是「不允许」而是「做不到」。" },
        { w: "divert", p: "v.", m: "转移；使娱乐",
          why: "把钱从停车场的预算里挪走，divert money away from 是固定搭配。" },
        { w: "alleviate", p: "v.", m: "缓解；减轻",
          why: "施工期间关一条车道、改公交线，是为了缓解拥堵而不是消除。" },
        { w: "adjacent", p: "adj.", m: "邻近的；毗连的",
          why: "the road ___ to the station：紧挨着车站的那条路，后面有 to。" },
        { w: "provision", p: "n.", m: "供应；条款；预备",
          why: "the council's ___ for repairs = 市政留出的维修款项，被削了十年。" },
        { w: "fragile", p: "adj.", m: "脆弱的；易碎的",
          why: "老跨的 ___ condition：长期缺钱，桥体已经很脆。" },
        { w: "suspend", p: "v.", m: "暂停；悬挂",
          why: "最忙那座桥上的施工要先停下来，had to 后面接动词原形。" },
        { w: "appraisal", p: "n.", m: "评估；估价",
          why: "the final ___ came in above the figure：最终结算的估价高出原先报价。" }
      ],
      dis: [
        { w: "rigid", p: "adj.", m: "僵硬的；严格的" },
        { w: "quota", p: "n.", m: "配额；定额" },
        { w: "brittle", p: "adj.", m: "易碎的；脆弱的" },
        { w: "subsidy", p: "n.", m: "补贴；津贴" },
        { w: "toll", p: "n./v.", m: "伤亡人数；通行费；敲钟" }
      ] },

    { id: "merger", title: "The Merger Talks", zh: "并购谈判",
      text: "The merger talks nearly collapsed in March. A leaked memo had begun to [[1]] trust between the two boards, and the smaller company's chief executive was [[2]] to sign anything that left his staff unprotected. For ten days neither side would return the other's calls. Shareholders on both sides read the leak as a sign that the talks had never been serious.\n\n" +
        "Then, quite suddenly, both sides agreed to a [[3]] deal: a six-month trial, no compulsory job losses, and a joint committee to review progress. The contract was unusually [[4]] about who would pay for the move, because the earlier draft had left the point vague. Lawyers spent two days trying to [[5]] the two versions of clause nine, which differed by a single word. In the end the larger firm agreed to [[6]] the smaller one for the cost of the audit, and the deal went through with a week to spare. Neither lawyer would say afterwards which version of the clause had been kept.\n\n" +
        "Regulators then put the deal through unusually close [[7]], and the buyer insisted on a [[8]] covering any debt the seller had not disclosed. Once the papers were signed, the two firms began to [[9]] their billing systems, a change that set a [[10]] for every merger that followed in the same industry. Three rivals announced similar reviews within a month, which is exactly what a precedent is for.",
      ans: [
        { w: "undermine", p: "v.", m: "削弱；暗中破坏",
          why: "泄密的备忘录一点一点挖掉两边的信任，begin to 后接动词原形。" },
        { w: "reluctant", p: "adj.", m: "不情愿的；勉强的",
          why: "was ___ to sign：不愿在员工没保障的条款上签字。" },
        { w: "tentative", p: "adj.", m: "试探性的；暂定的",
          why: "六个月试运行、不裁员的协议，是试探性的初步方案。" },
        { w: "explicit", p: "adj.", m: "明确的；直白的",
          why: "旧稿含糊，新合同在谁付搬迁费上写得异常明确。" },
        { w: "reconcile", p: "v.", m: "调和；使和解",
          why: "两个版本只差一个词，律师在做的是把两版对起来、消除出入。" },
        { w: "compensate", p: "v.", m: "补偿；赔偿",
          why: "大公司承担小公司审计费的补偿，agree to 后接动词原形。" },
        { w: "scrutiny", p: "n.", m: "审视；细查",
          why: "监管把交易放进 unusually close ___ 里查，形容词后接名词。" },
        { w: "clause", p: "n.", m: "条款；从句",
          why: "insisted on a ___ covering any debt：要求加一条覆盖未披露债务的条款。" },
        { w: "integrate", p: "v.", m: "整合；使融入",
          why: "签字后两家开始把计费系统并成一套，begin to 后接动词。" },
        { w: "precedent", p: "n.", m: "先例；惯例",
          why: "这次合并给同行业后来的并购立了一个先例。" }
      ],
      dis: [
        { w: "affiliate", p: "v./n.", m: "使隶属；分支机构" },
        { w: "audit", p: "n./v.", m: "审计；查账" },
        { w: "nominal", p: "adj.", m: "名义上的；微不足道的" },
        { w: "thereby", p: "adv.", m: "从而；因此" },
        { w: "consensus", p: "n.", m: "共识；一致" }
      ] },

    { id: "painkiller", title: "The New Painkiller", zh: "新止痛药",
      text: "The clinic's new painkiller works, but not for everyone. In trials it produced [[1]] effects in about one patient in twenty, mostly mild nausea and a headache that passed within an hour. Elderly patients proved especially [[2]] to these reactions, so the dose for anyone over seventy was halved before the drug was released. The pattern was not new: other drugs in the same family had shown it in the 1990s, though nobody had measured it properly.\n\n" +
        "The drug does [[3]] the pain, yet it does nothing about the cause, and taken with alcohol it can [[4]] the damage to the liver. Patients often ask whether a stronger dose would help. The honest answer is that the extra relief would be [[5]] while the risk would not, and that a second reaction, once the first has occurred, is far from [[6]]. Some patients stop taking the drug for that reason alone, without telling anyone.\n\n" +
        "Getting the [[7]] right matters most in [[8]] cases, where the drug is taken for months rather than days. In the trial, half the patients were given a [[9]] instead, and a nurse had to [[10]] every dose taken at home, because the pills were easy to confuse with the patients' other medicines. Nurses also complained that the record sheets had been designed for a hospital ward, not a kitchen table.",
      ans: [
        { w: "adverse", p: "adj.", m: "不利的；相反的",
          why: "吃药后出现的恶心、头痛是不良反应，adverse effects 是固定说法。" },
        { w: "susceptible", p: "adj.", m: "易受影响的；敏感的",
          why: "老年人对这些反应尤其 ___，be susceptible to 是固定搭配。" },
        { w: "alleviate", p: "v.", m: "缓解；减轻",
          why: "does ___ the pain = 确实能减轻疼痛，后面直接接宾语。" },
        { w: "aggravate", p: "v.", m: "加剧；激怒",
          why: "和酒一起服用会加重肝损伤，can 后接动词原形。" },
        { w: "negligible", p: "adj.", m: "微不足道的",
          why: "多加的镇痛效果小到可以忽略，风险却不会跟着变小。" },
        { w: "inevitable", p: "adj.", m: "不可避免的",
          why: "far from ___ = 远不是必然发生，第二次反应并不一定会来。" },
        { w: "regime", p: "n.", m: "政权；制度",
          why: "用药方案（treatment regime）定得对不对最关键，这里指整套吃药安排。" },
        { w: "chronic", p: "adj.", m: "慢性的；长期的",
          why: "要连吃几个月而不是几天的，是慢性病。" },
        { w: "substitute", p: "n./v.", m: "替代品；代替",
          why: "试验里一半人吃的是安慰性替代品，a ___ 作名词。" },
        { w: "supervise", p: "v.", m: "监督；管理",
          why: "在家吃的每一剂要由护士盯着，had to 后接动词原形。" }
      ],
      dis: [
        { w: "symptom", p: "n.", m: "症状；征兆" },
        { w: "immune", p: "adj.", m: "免疫的；不受影响的" },
        { w: "toxic", p: "adj.", m: "有毒的" },
        { w: "impair", p: "v.", m: "损害；削弱" },
        { w: "prescribe", p: "v.", m: "开处方；规定" }
      ] },

    { id: "letter", title: "The Unsigned Letter", zh: "匿名来信",
      text: "The letter arrived without a signature, [[1]], as such things usually are, and the newsroom argued about it for the better part of a week. Its account of the factory fire seemed [[2]] in places: two paragraphs gave different times for the alarm, and a third named a street that does not exist. Worse, it appeared to [[3]] the official report on almost every point, including the number of workers on the night shift. The newsroom had been offered such letters before, and most of them had turned out to be inventions.\n\n" +
        "Before publishing anything, the editor asked for something [[4]]: a photograph, a payroll slip, anything that could be checked by someone outside the office. Nothing came. The envelope itself was [[5]] enough, a cheap brown thing with a typed address, and whoever typed the letter was oddly [[6]] about the order of events, as though copying from a report they had already read. Two reporters were asked to ring the factory and put a single question to whoever answered: how many people had been on shift?\n\n" +
        "No second source could [[7]] the account, and the paper's own [[8]] came under question. Without anything [[9]] to check, the editor refused to [[10]] the earlier story, however convenient that would have been on a quiet news day. The piece ran two lines long, and the letters page filled the rest.",
      ans: [
        { w: "anonymous", p: "adj.", m: "匿名的；无名的",
          why: "没有签名、不知写信人是谁，就是匿名来信。" },
        { w: "erroneous", p: "adj.", m: "错误的",
          why: "两段给出不同时间、还编了一条不存在的街，这些细节是错的。" },
        { w: "contradict", p: "v.", m: "反驳；与…矛盾",
          why: "appeared to ___ the official report：和官方报告在每一点上都对不上。" },
        { w: "tangible", p: "adj.", m: "有形的；可触摸的",
          why: "要的是照片、工资单这类摸得着、查得到的东西。" },
        { w: "crude", p: "adj.", m: "粗糙的；未加工的",
          why: "廉价棕色信封、打字地址，做工很粗。" },
        { w: "consistent", p: "adj.", m: "一致的；始终如一的",
          why: "事件顺序一致得反常，像是照着报告抄的。" },
        { w: "verify", p: "v.", m: "核实；证实",
          why: "没有第二个来源能核实这篇说法，could 后接动词原形。" },
        { w: "integrity", p: "n.", m: "正直；完整",
          why: "来源查不清，报社自身的操守也跟着受质疑。" },
        { w: "authentic", p: "adj.", m: "真实的；可靠的",
          why: "没有一样能证明是真的东西可供核对。" },
        { w: "withdraw", p: "v.", m: "撤回；取款",
          why: "refused to ___ the earlier story = 拒绝撤回先前的报道。" }
      ],
      dis: [
        { w: "disclose", p: "v.", m: "揭露；透露" },
        { w: "testimony", p: "n.", m: "证词；证据" },
        { w: "skeptical", p: "adj.", m: "怀疑的" },
        { w: "fraud", p: "n.", m: "欺诈；骗子" },
        { w: "omit", p: "v.", m: "省略；遗漏" }
      ] },

    { id: "levy", title: "The Empty Homes Levy", zh: "空置房税",
      text: "Few local taxes have been as [[1]] as the levy on empty homes. Supporters point out that empty flats are [[2]] in the old town, where a third of the housing stands dark at night, and that a tax is the cheapest [[3]] to make owners rent them out rather than wait for prices to rise. The sum involved is small, but the principle is not: an empty flat in a housing shortage looks to many voters like a waste that somebody else is paying for.\n\n" +
        "Critics reply that the council cannot [[4]] such a charge without a vote of the full chamber, and that a [[5]] of offices, not homes, is the real problem in the district. After two years of argument the levy was passed by a single vote; whether it will [[6]] is another matter, since three landlords have already gone to court. The council's own lawyers warned that the wording might not survive a challenge.\n\n" +
        "Meanwhile the money raised is smaller than the [[7]] promised at the outset, because owners have found ways to [[8]] the charge: some let a room for a week, others re-register the flat as an office. An [[9]] review is due next spring, and the council has quietly begun to [[10]] its own figures, which suggests that the argument is not over. Whether the tax changes behaviour or merely changes paperwork is, for now, an open question.",
      ans: [
        { w: "controversial", p: "adj.", m: "有争议的",
          why: "后面两段一半支持一半反对，这项税本身就引起争论。" },
        { w: "vacant", p: "adj.", m: "空的；空缺的",
          why: "夜里三分之一房子不亮灯，这些房子是空置的。" },
        { w: "incentive", p: "n.", m: "激励；动机",
          why: "收税是逼房东出租最便宜的激励手段，不是处罚条款。" },
        { w: "impose", p: "v.", m: "强加；征收",
          why: "未经全院表决不能征收这项费用，cannot 后接动词原形。" },
        { w: "deficiency", p: "n.", m: "缺乏；不足",
          why: "a ___ of offices：真正缺的是办公场所，不是住宅。" },
        { w: "persist", p: "v.", m: "坚持；持续",
          why: "whether it will ___ = 这项税能不能撑下去，已经有三个房东起诉。" },
        { w: "projection", p: "n.", m: "预测；投影",
          why: "实际收到的钱比当初的预测少，the ___ promised at the outset。" },
        { w: "evade", p: "v.", m: "逃避；规避",
          why: "出租一周、改登记成办公室，都是绕开这笔税的办法。" },
        { w: "impartial", p: "adj.", m: "公正的；不偏不倚的",
          why: "明年春天的复核要由一个不偏向任何一方的人来做。" },
        { w: "amend", p: "v.", m: "修订；改进",
          why: "市政悄悄开始改自己的数字，说明争论还没完。" }
      ],
      dis: [
        { w: "revenue", p: "n.", m: "收入；税收" },
        { w: "tenant", p: "n.", m: "房客；租户" },
        { w: "exempt", p: "adj./v.", m: "豁免的；免除" },
        { w: "comply", p: "v.", m: "服从；遵守" },
        { w: "nominal", p: "adj.", m: "名义上的；微不足道的" }
      ] },

    /* ---- 以下两篇是真题原文（六级 Part III Section A 选词填空），题干一字未改，
       只是把第 26–35 题的下划线换成了 [[1]]–[[10]]；选项顺序打乱成 A–O 由程序处理。 ---- */
    { id: "cet6-2021-12-1", real: "2021 年 12 月 · 第 1 套", title: "Optimism and a Longer Life", zh: "乐观与长寿",
      text: "If you think life is wonderful and expect it to stay that way, then you may have a good chance of living to a ripe old age, at least that is what the findings of a new study suggest. That study found that participants who reported the highest levels of optimism were far more likely to live to age 85 or [[1]]. This was compared to those participants who reported the lowest levels of optimism. It is [[2]] that the findings held even after the researchers considered factors that could [[3]] the link, including whether participants had health conditions such as heart disease or cancer, or whether they experienced depression.\n\n" +
        "The results add to a growing body of evidence that certain psychological factors may predict a longer life [[4]]. For example, previous studies have found that more optimistic people have a lower risk of developing chronic diseases, and a lower risk of [[5]] death. However, the new study appears to be the first to [[6]] look at the relationship between optimism and longevity.\n\n" +
        "The researchers [[7]] that the link found in the new study was not as strong when they factored in the effects of certain health behaviors, including exercise levels, sleep habits and diet. This suggests that these behaviors may, at least in part, explain the link. In other words, optimism may [[8]] good habits that bolster health. It is also important to note that the study found only a [[9]], as researchers did not prove for certain that optimism leads to a longer life. However, if the findings are true, they suggest that optimism could serve as a psychological [[10]] that promotes health and a longer life.",
      ans: [
        { w: "beyond", p: "adv./prep.", m: "超过；在……之上",
          why: "live to age 85 or ___：活到 85 岁甚至更久，beyond 表示「以上」，与 or 并列。" },
        { w: "noteworthy", p: "adj.", m: "值得注意的；显著的",
          why: "It is ___ that…：这个结论在排除干扰因素后仍成立，值得强调，形容词作表语。" },
        { w: "affect", p: "v.", m: "影响；作用于",
          why: "factors that could ___ the link：能干扰这种关联的因素，could 后接动词原形。" },
        { w: "span", p: "n.", m: "跨度；持续时间",
          why: "a longer life ___：life span 固定搭配，指寿命的长度。" },
        { w: "premature", p: "adj.", m: "过早的；不成熟的",
          why: "a lower risk of ___ death：premature death 过早死亡，健康话题里的固定说法。" },
        { w: "specifically", p: "adv.", m: "具体地；特地",
          why: "the first to ___ look at…：第一次专门研究这层关系，副词修饰 look at。" },
        { w: "conceded", p: "v.", m: "承认；让步",
          why: "The researchers ___ that the link was not as strong：研究者承认结论打了折扣。" },
        { w: "foster", p: "v.", m: "培养；促进",
          why: "optimism may ___ good habits：乐观可能养成好习惯，may 后接动词原形。" },
        { w: "correlation", p: "n.", m: "相关性；关联",
          why: "only a ___：只找到相关、没证明因果，这是相关性的标准表述。" },
        { w: "trait", p: "n.", m: "特征；特质",
          why: "a psychological ___ that promotes health：一种心理特质，被定语从句修饰。" }
      ],
      dis: [
        { w: "henceforth", p: "adv.", m: "从此以后" },
        { w: "lofty", p: "adj.", m: "高耸的；崇高的" },
        { w: "plausibly", p: "adv.", m: "貌似合理地" },
        { w: "reconciled", p: "v.", m: "使和解；调和" },
        { w: "spiral", p: "n./v.", m: "螺旋；螺旋式上升" }
      ] },

    { id: "cet6-2021-06-2", real: "2021 年 6 月 · 第 2 套", title: "Weight Loss by Arithmetic", zh: "用算术管钱",
      text: "I'm always baffled when I walk into a pharmacy and see shelves bursting with various vitamins, extracts and other supplements, all promising to accelerate or promote weight loss. Aisles of marketing genius belie (掩饰) the fact that, [[1]], weight loss is dictated by the laws of arithmetic. Economist Jessica Irvine wrote a book about how she used math to help her lose more than 18 kilograms. If calories taken in are less than calories [[2]], weight shall be lost, and so it is with money.\n\n" +
        "Despite the [[3]] of financial products, services and solutions geared towards accumulating wealth, it all begins with the same [[4]]: getting ahead financially requires a reduction of spending, so that income is greater than expenses. I was reminded of this again recently listening to an interview with Nicole Haddow, the author of Smashed Avocado, explaining how she cracked the property market at 31. It was quite a [[5]], given where she had been two years earlier.\n\n" +
        "Nicole didn't celebrate her 30th birthday as she had [[6]]. She was sobbing at the dinner table with her parents, with whom she had just moved back in. She had no stable income, $12,000 in credit-card debt and no plan, but to her [[7]], her father, an accountant, told her that her financial [[8]] wasn't as bad as she thought. He said, on her income, with some changes, she would be able to buy an investment unit within two years, which she did.\n\n" +
        "Nicole admitted she was fortunate, as she was able to live with her parents and [[9]] her spending—and life—to get herself on track financially. Creating a gap between her income and spending required a paradigm shift and [[10]] sacrifice and commitment, but by going into financial lockdown, Nicole gained financial independence.",
      ans: [
        { w: "ultimately", p: "adv.", m: "最终；归根结底",
          why: "the fact that, ___, weight loss is dictated by arithmetic：插在句中作评注状语，说到底。" },
        { w: "expended", p: "v.", m: "花费；消耗（expend 过去式）",
          why: "calories taken in are less than calories ___：摄入少于消耗，过去分词作后置定语。" },
        { w: "abundance", p: "n.", m: "丰富；大量",
          why: "the ___ of financial products：理财产品铺天盖地，介词 of 前要名词。" },
        { w: "equation", p: "n.", m: "等式；方程式",
          why: "begins with the same ___：收入大于支出，本质是同一个等式。" },
        { w: "feat", p: "n.", m: "壮举；成就",
          why: "cracked the property market at 31 — quite a ___：31 岁买房是件了不起的事。" },
        { w: "envisaged", p: "v.", m: "设想；展望（envisage 过去式）",
          why: "she had ___：她原本设想 30 岁生日的样子，had 后接过去分词。" },
        { w: "astonishment", p: "n.", m: "惊讶；惊愕",
          why: "to her ___：让她意外的是，父亲说她的财务状况没那么糟。" },
        { w: "plight", p: "n.", m: "困境；苦境",
          why: "her financial ___：她的财务窘境，后面说并不像她想的那么糟。" },
        { w: "overhaul", p: "v./n.", m: "彻底检修；全面整顿",
          why: "___ her spending—and life：把开支和生活方式整个翻修一遍。" },
        { w: "entailed", p: "v.", m: "需要；牵涉（entail 过去式）",
          why: "required a paradigm shift and ___ sacrifice：这种转变伴随着牺牲。" }
      ],
      dis: [
        { w: "fiscally", p: "adv.", m: "在财政上" },
        { w: "impetus", p: "n.", m: "推动力；促进因素" },
        { w: "permanently", p: "adv.", m: "永久地" },
        { w: "prosper", p: "v.", m: "繁荣；兴旺" },
        { w: "shatter", p: "v.", m: "粉碎；使破灭" }
      ] },
    { id: "cet6-2021-12-2", real: "2021 年 12 月 · 第 2 套",
      title: "Dress Well, Feel Better", zh: "穿对了，状态就不一样",
      text: "According to psychologist Sharon Draper, our clothing choices can absolutely affect our well-being. When we wear ill-fitting clothes, or feel over- or under-dressed for an event, it's natural to feel self-conscious or even stressed. Conversely, she says, opting for clothes that fit well and [[1]] with your sense of style can improve your confidence.\n\n" +
        "But can you improve your health through your [[2]] clothing, without having to dash out and buy a whole new [[3]]? “Absolutely,” says Draper. If your goal is to improve your thinking, she recommends picking clothes that fit well and are unlikely to encourage restlessness, so, avoid bows, ties and unnecessary [[4]]. It also helps to opt for clothes you [[5]] as tying in with your goals, so, if you want to perform better at work, select pieces you view as professional. Draper says this fits in with the concept of behavioral activation, whereby [[6]] in a behavior (in this case, selecting clothes) can set you on the path to then achieving your goals (working harder).\n\n" +
        "Another way to improve your [[7]] of mind is to mix things up. Draper says we often feel stuck in a rut (常规) if we wear the same clothes — even if they're our favorites — thus opting for an item you don't wear often, or adding something different to an outfit, such as a hat, can [[8]] shift your mood. On days when you're really [[9]] to brave the world, Draper suggests selecting sentimental items of clothing, such as ones you wore on a special day, or given to you by a loved one, as clothes with [[10]] associations can help you tap into constructive emotions.",
      ans: [
        { w: "align", p: "v.", m: "与……一致；对齐",
          why: "fit well and ___ with your sense of style：合身，又跟自己一贯的风格对得上，人就有底气。" },
        { w: "current", p: "adj.", m: "当前的；现在的",
          why: "through your ___ clothing：就靠你此刻身上这套衣服，不必另买。" },
        { w: "wardrobe", p: "n.", m: "衣橱；全部行头",
          why: "a whole new ___：整柜新衣服。dash out and buy 后面接的是买的东西。" },
        { w: "accessories", p: "n.", m: "配饰；附件",
          why: "bows, ties and unnecessary ___：蝴蝶结、领带和多余的饰物，都属于让人坐不住的累赘。" },
        { w: "perceive", p: "v.", m: "认为；看作",
          why: "clothes you ___ as tying in with your goals：你自己觉得能跟目标挂上钩的衣服。" },
        { w: "engaging", p: "v.", m: "参与；投入（engage 的 -ing 形式）",
          why: "whereby ___ in a behavior ... can set you on the path：先动起来，才谈得上走完这条路；介词后接动名词。" },
        { w: "frame", p: "n.", m: "心境；框架",
          why: "your ___ of mind 是固定搭配，frame of mind 指心态、心情。" },
        { w: "positively", p: "adv.", m: "正面地；积极地",
          why: "can ___ shift your mood：把心情往好的方向挪一挪；修饰 shift 用副词。" },
        { w: "reluctant", p: "adj.", m: "不情愿的；勉强的",
          why: "really ___ to brave the world：压根不想出门面对世界的那些日子。" },
        { w: "fond", p: "adj.", m: "喜爱的；带着感情的",
          why: "clothes with ___ associations：带着美好回忆联想的衣服，能勾出积极的情绪。" }
      ],
      dis: [
        { w: "concurrently", p: "adv.", m: "同时地；并发地" },
        { w: "locations", p: "n.", m: "地点；位置（复数）" },
        { w: "profile", p: "n.", m: "简介；轮廓" },
        { w: "prospering", p: "v.", m: "兴旺；繁荣（prosper 的 -ing 形式）" },
        { w: "showcase", p: "v./n.", m: "展示；展柜" }
      ] },
    { id: "cet6-2022-06-1", real: "2022 年 6 月 · 第 1 套",
      title: "Bath: A City Built on Hot Springs", zh: "巴斯：泡在温泉里的城",
      text: "The city of Bath was founded by the Romans almost two thousand years ago. It has been famous for its [[1]] pleasing architecture and healing thermal springs ever since.\n\n" +
        "There are three hot springs in Bath; one is the King's Spring, upon which the Roman Baths and a temple were [[2]]. The other two are the Cross Spring and the Hetling Spring, close to each other in Hot Bath Street. Although Bath is [[3]] known as a Roman and Georgian city, many people came in the intervening centuries to make use of the [[4]] waters.\n\n" +
        "While the Georgians made “taking the waters” or bathing particularly fashionable, it was [[5]] generations who paved the way, creating greater interest in Bath and its springs. Charles II, desperate for an heir and unable to produce a [[6]] son, came to Bath to take the waters in the hope that their magical powers would do something to [[7]] the situation. Craving for a male heir, James and Mary both came to Bath and soon after produced a son, which bred many conspiracy theories about who was the real father of their [[8]]. Regardless, the “miracle” created something of a boom in tourism for Bath and once Queen Anne had paid a visit in 1702, sealing it as the place to be, the whole nation [[9]] to the city.\n\n" +
        "Afterwards, the spas (矿泉疗养浴场) in Bath continued to go in and out of fashion for more than 150 years until they closed completely. The new Bath Spa, which opened in 2006, [[10]] modern architecture with the ancient spring, now the New Royal Bath.",
      ans: [
        { w: "aesthetically", p: "adv.", m: "在审美上；从美感上",
          why: "its ___ pleasing architecture：看着就舒服的建筑；修饰形容词 pleasing 用副词。" },
        { w: "constructed", p: "v.", m: "建造（construct 的过去分词）",
          why: "a temple were ___：罗马浴场和神庙建在泉眼上，被动语态，与 were 搭配。" },
        { w: "principally", p: "adv.", m: "主要地；首要地",
          why: "___ known as a Roman and Georgian city：大家主要把它当罗马和乔治王朝时期的城市。" },
        { w: "natural", p: "adj.", m: "天然的；自然的",
          why: "the ___ waters：天然温泉水，与后面人工的新浴场相对。" },
        { w: "previous", p: "adj.", m: "先前的；以前的",
          why: "it was ___ generations who paved the way：是更早的那几代人先把路铺好的。" },
        { w: "legitimate", p: "adj.", m: "合法的；名正言顺的",
          why: "unable to produce a ___ son：生不出名正言顺的继承人，才跑去泡温泉求子。" },
        { w: "remedy", p: "v.", m: "补救；改善",
          why: "do something to ___ the situation：指望泉水把没有子嗣的局面扭转过来；to 后接动词原形。" },
        { w: "offspring", p: "n.", m: "后代；子女",
          why: "the real father of their ___：他们孩子真正的父亲是谁，才引出那些阴谋论。" },
        { w: "flocked", p: "v.", m: "蜂拥而至（flock 的过去式）",
          why: "the whole nation ___ to the city：女王一来，全国人都往这座城涌。" },
        { w: "incorporates", p: "v.", m: "包含；把……并入",
          why: "___ modern architecture with the ancient spring：把现代建筑和古泉融在一处；incorporate A with B。" }
      ],
      dis: [
        { w: "designates", p: "v.", m: "指定；标明" },
        { w: "extract", p: "v./n.", m: "提取；摘录" },
        { w: "rhetorically", p: "adv.", m: "在修辞上；辞令性地" },
        { w: "sneaked", p: "v.", m: "溜；偷偷地走（sneak 的过去式）" },
        { w: "versatile", p: "adj.", m: "多才多艺的；多用途的" }
      ] },
    { id: "cet6-2022-12-1", real: "2022 年 12 月 · 第 1 套",
      title: "Three Guns in the Classroom", zh: "课堂上那三把枪",
      text: "During the summer, when I was a visiting poet at a residency out of state, an angry, confused woman wandered into my class and said: “I have three guns and I want to use them.” We all [[1]]. It wasn't clear if she had the guns, but we each know that, when we teach in America, we are already in danger.\n\n" +
        "I was dizzy with fear. The woman, who later turned out to be a schizophrenic (精神分裂症患者) without [[2]] to her medications, was, by some force, wrestled out and [[3]] away, then put in a hospital for observation, in a step that was actually safer for everyone than any one of us pressing charges. My class went on; we talked about poems. But despite the fact that the rest of our days on campus passed [[4]], I was rattled. I couldn't shake the sense that in this country we always live at [[5]] risk.\n\n" +
        "A few months later, crisis [[6]] again. While my husband was locking his bike to drop off our 3-year-old daughter for her preschool-aged day camp, a different woman approached. Swiftly and for no [[7]] reason, she bent down, picked up our daughter, and began to carry her down the street. It was so fast and confusing that my daughter [[8]] cried. My husband, in a burst of speed, chased the woman and reclaimed our daughter. The woman, clearly confused, retreated into the public library. A [[9]] of homeless people who generally know the other homeless in the area said they did not recognize the woman. The woman was so clearly unwell that when she was taken into custody she was incoherent. Heartbreakingly, she called our daughter by the name of someone else's child. Each part of the episode was as haunting as it was [[10]].",
      ans: [
        { w: "froze", p: "v.", m: "僵住；呆住（freeze 的过去式）",
          why: "We all ___. 主语后面缺谓语，听到「我有三把枪」全场本能地僵住。" },
        { w: "access", p: "n.", m: "接触的机会；使用权",
          why: "without ___ to her medications：without access to 是固定搭配，没药可用。" },
        { w: "escorted", p: "v.", m: "护送；押送（escort 的过去分词）",
          why: "was wrestled out and ___ away：与 wrestled、put 并列，被架出去、押走。" },
        { w: "peacefully", p: "adv.", m: "平静地；安宁地",
          why: "the rest of our days on campus passed ___：日子过得平静，可我心里还是发毛。" },
        { w: "incredible", p: "adj.", m: "极大的；难以置信的",
          why: "we always live at ___ risk：at ... risk 中间填形容词，这里是「冒着天大的风险」。" },
        { w: "struck", p: "v.", m: "突然发生；打击（strike 的过去式）",
          why: "crisis ___ again：危机又一次袭来，crisis struck 是固定说法。" },
        { w: "apparent", p: "adj.", m: "明显的；表面上的",
          why: "for no ___ reason：for no apparent reason 意思是「没有明显理由」。" },
        { w: "barely", p: "adv.", m: "几乎不；勉强",
          why: "my daughter ___ cried：事发太快太乱，孩子几乎没哭出来。" },
        { w: "network", p: "n.", m: "网络；相互联系的一群人",
          why: "A ___ of homeless people：一群彼此认识的无家可归者，形成一张关系网。" },
        { w: "terrifying", p: "adj.", m: "令人恐惧的",
          why: "as haunting as it was ___：既让人挥之不去，又让人害怕，与 haunting 并列。" }
      ],
      dis: [
        { w: "dedication", p: "n.", m: "奉献；专注" },
        { w: "indignant", p: "adj.", m: "愤慨的；气愤的" },
        { w: "overriding", p: "adj.", m: "首要的；压倒一切的" },
        { w: "presumably", p: "adv.", m: "大概；据推测" },
        { w: "stifled", p: "v.", m: "压抑；闷住（stifle 的过去式）" }
      ] },
    { id: "cet6-2022-06-2", real: "2022 年 6 月 · 第 2 套",
      title: "Kind Thoughts, Kinder Body", zh: "对自己好一点，身体也会好",
      text: "Thinking kind thoughts about yourself and your loved ones can prove beneficial for your overall wellbeing, empirical evidence has shown. Researchers carried out an investigation to explore the [[1]] between having kind thoughts and a person's psychological state.\n\n" +
        "For the study, five groups of participants were presented with a different set of audio instructions, some of which encouraged the participants to think [[2]] about themselves and others which persuaded them to think in a self-critical manner. After listening to the audio instructions, the participants were asked to answer a series of questions. These included whether they felt agitated, how likely they were to show kindness to themselves and how [[3]] they felt to other individuals.\n\n" +
        "The participants who were instructed to think kindly about themselves were more likely to exhibit a bodily response associated with being relaxed and feeling safe. Their heart rates also dropped, which is a healthy sign of a heart that can respond flexibly to situations. Yet, [[4]], those who listened to the critical audio clips were noted as having a higher heart rate and sweat response afterwards, both of which [[5]] feelings of threat and distress.\n\n" +
        "Having the ability to switch off the body's natural threat response can [[6]] a person's immune system. This, in turn, gives them a greater likelihood of recovering quickly from illness. These findings help us to further understand some of our clinical trials research findings, where we show that individuals with [[7]] depression benefit particularly from self-awareness-based [[8]] therapy. They essentially learn to become more sympathetic to themselves.\n\n" +
        "The sense is that for people [[9]] to depression, meeting their negative thoughts and feelings with [[10]] is a radically different way; that these thoughts are not facts. It introduces a different way of being and knowing that is quite transformative for many people.",
      ans: [
        { w: "correlation", p: "n.", m: "相关性；关联",
          why: "explore the ___ between having kind thoughts and ...：研究两者之间的相关程度。" },
        { w: "amiably", p: "adv.", m: "友善地；和蔼地",
          why: "think ___ about themselves：善意地想着自己，与下一句 self-critical 相对。" },
        { w: "connected", p: "adj.", m: "有联系的；感到亲近的",
          why: "how ___ they felt to other individuals：感到跟别人多亲近。" },
        { w: "adversely", p: "adv.", m: "不利地；负面地",
          why: "Yet, ___, those who listened to the critical audio clips：转折，听批评录音的人反应相反。" },
        { w: "signify", p: "v.", m: "表示；意味着",
          why: "both of which ___ feelings of threat：心率和出汗都说明有威胁感。" },
        { w: "boost", p: "v.", m: "增强；提升",
          why: "can ___ a person's immune system：能增强免疫系统，后面说更易康复。" },
        { w: "recurrent", p: "adj.", m: "反复发作的；周期性的",
          why: "individuals with ___ depression：反复发作的抑郁症患者。" },
        { w: "cognitive", p: "adj.", m: "认知的",
          why: "self-awareness-based ___ therapy：以自我觉察为基础的认知疗法。" },
        { w: "prone", p: "adj.", m: "易于……的；有……倾向的",
          why: "for people ___ to depression：prone to 是固定搭配，容易抑郁的人。" },
        { w: "compassion", p: "n.", m: "同情；慈悲",
          why: "meeting their negative thoughts with ___：用善意和同情去面对消极念头。" }
      ],
      dis: [
        { w: "fascinated", p: "adj.", m: "着迷的；被吸引的" },
        { w: "indignantly", p: "adv.", m: "愤慨地；气愤地" },
        { w: "insulation", p: "n.", m: "隔离；绝缘" },
        { w: "lavish", p: "adj.", m: "大量的；奢华的" },
        { w: "surpass", p: "v.", m: "超过；胜过" }
      ] },
    { id: "cet6-2023-06-1", real: "2023 年 6 月 · 第 1 套",
      title: "How Clever Is a Dog, Really?", zh: "狗到底有多聪明",
      text: "Scientists recently examined studies on dog intelligence and compared them with research into the minds of other intelligent animals. The researchers found that dogs are among the more intelligent carnivores (食肉动物), social hunters and domestic animals, but that their intelligence does not [[1]] other intelligent animals in any of those categories. Though a significant body of research has examined dog cognition [[2]], the authors of this new study found little to warrant the [[3]] of work that has been devoted to the topic.\n\n" +
        "Stephen Lea, lead author of the new study, argues that many researchers seem to have designed their studies to [[4]] how clever dogs are, rather than simply to study dogs' brains. Lea and a colleague examined more than 300 studies of dog cognition, comparing the studies' results with those from research into other animals. The researchers made specific comparisons between the different species in different categories of intelligence. These comparisons [[5]] that dogs are intelligent, but their intelligence is not as [[6]] as some researchers might have believed.\n\n" +
        "In many areas, though, comparisons were not possible. For example, the researchers noted that both dogs and cats are known to be able to recognize and [[7]] human voices. But the investigators could not find any data to indicate which species can remember a greater number of [[8]] human voices, so it was impossible to compare the two on that front. However, not all researchers agree [[9]] with the findings of this study. Zachary Silver, an American researcher, believes the authors of the new study [[10]] the idea that an excessive amount of research has been devoted to dogs, as the field of dog cognition is young, and there is much to be learned about how dogs think.",
      ans: [
        { w: "surpass", p: "v.", m: "超过；胜过",
          why: "does not ___ other intelligent animals：狗的智力并没有超过这几类里的其他动物。" },
        { w: "previously", p: "adv.", m: "先前；以前",
          why: "has examined dog cognition ___：此前已有大量研究，修饰 examined 的时间。" },
        { w: "volume", p: "n.", m: "量；总量；体积",
          why: "the ___ of work that has been devoted：投入这项课题的工作量，与 little 形成反差。" },
        { w: "prove", p: "v.", m: "证明；证实",
          why: "designed their studies to ___ how clever dogs are：研究是为了证明狗聪明，而不是单纯研究。" },
        { w: "affirmed", p: "v.", m: "证实；肯定（affirm 的过去式）",
          why: "These comparisons ___ that dogs are intelligent：这些比较证实了狗聪明这一点。" },
        { w: "formidable", p: "adj.", m: "令人敬畏的；强大的",
          why: "not as ___ as some researchers might have believed：没有一些人以为的那么厉害。" },
        { w: "differentiate", p: "v.", m: "区分；辨别",
          why: "recognize and ___ human voices：recognize 与 differentiate 并列，听出并分辨人声。" },
        { w: "distinct", p: "adj.", m: "不同的；清晰的",
          why: "a greater number of ___ human voices：能记住多少个不同的人声。" },
        { w: "completely", p: "adv.", m: "完全地；彻底地",
          why: "not all researchers agree ___ with the findings：并非所有人都完全同意；修饰 agree。" },
        { w: "overstated", p: "v.", m: "夸大；言过其实（overstate 的过去式）",
          why: "believes the authors ___ the idea that ...：他认为作者夸大了「研究过多」这一说法。" }
      ],
      dis: [
        { w: "approximately", p: "adv.", m: "大约；近似地" },
        { w: "domain", p: "n.", m: "领域；范围" },
        { w: "outperformed", p: "v.", m: "表现优于（outperform 的过去式）" },
        { w: "pledge", p: "v./n.", m: "保证；承诺" },
        { w: "prospective", p: "adj.", m: "潜在的；未来的" }
      ] },
    { id: "cet6-2023-12-1", real: "2023 年 12 月 · 第 1 套",
      title: "The Desert Is Deceiving", zh: "沙漠会骗人",
      text: "The desert is deceiving. At first glance it looks lifeless, barren, and bone-dry. For most passersby humming through the Mojave on their way to try their luck in Las Vegas or heading towards the Grand Canyon, it's just a [[1]] stretch of land with some mountains in the distance and more [[2]] to be a setting for a movie that takes place on Mars. The desert, however, is [[3]] with life, mystery, and magic.\n\n" +
        "The Mojave desert sees less than two inches of rain a year, and like most deserts, is a land of [[4]]. Temperature fluctuations vary from freezing to [[5]] hot, not only between seasons, but even within the same day.\n\n" +
        "At the heart of this vast, 25,000-square-mile desert is Mojave National Preserve. The folks managing and working there wear the wide-brimmed (宽边的) hats that have become [[6]] with places like Yosemite. The preserve is rich with history, culture, biodiversity, and endless opportunities to [[7]] your interest, especially for anyone who loves the outdoors. For a photographer, it requires patience and [[8]] a few spare tires to maneuver the network of unpaved “roads”, but the rewards are plenty.\n\n" +
        "Photographing here requires a good, [[9]] pair of shoes and a lot of preparation. Plenty of water, spare tires, and a full tank of gas are needed to explore this unit of the national park system, which is the third largest in the country.\n\n" +
        "Like all deserts, though, if you are patient, you will be rewarded, as they often reveal their secrets slowly. During my last outing, I was surprised to see how much of the area was shaped by ancient volcanoes and geological forces, much of which remains today, giving the area a [[10]] feel and painting a colorful background for great photographs.",
      ans: [
        { w: "flat", p: "adj.", m: "平坦的；单调的",
          why: "a ___ stretch of land：一大片平坦的地，路过的人眼里沙漠就是这样。" },
        { w: "apt", p: "adj.", m: "易于……的；恰当的（be apt to）",
          why: "more ___ to be a setting for a movie：更像火星电影的取景地。" },
        { w: "overflowing", p: "adj.", m: "充满的；溢出的",
          why: "is ___ with life：be overflowing with 是固定搭配，满是生机。" },
        { w: "extremes", p: "n.", m: "极端（extreme 的复数）",
          why: "a land of ___：一年下不了两英寸雨，冷热都到极点，a land of extremes 是沙漠的常见说法。" },
        { w: "burning", p: "adj.", m: "灼热的；燃烧的",
          why: "from freezing to ___ hot：从冰点到灼热，与前文 freezing 对照。" },
        { w: "synonymous", p: "adj.", m: "同义的；让人直接联想到的",
          why: "become ___ with places like Yosemite：宽边帽已经和优胜美地这类地方绑在一起。" },
        { w: "stimulate", p: "v.", m: "激发；刺激",
          why: "opportunities to ___ your interest：激发兴趣，to 后接动词原形。" },
        { w: "probably", p: "adv.", m: "大概；很可能",
          why: "requires patience and ___ a few spare tires：还得备上几条备胎。" },
        { w: "sturdy", p: "adj.", m: "结实的；坚固的",
          why: "a good, ___ pair of shoes：走这种烂路要一双结实耐走的鞋。" },
        { w: "unique", p: "adj.", m: "独特的；独一无二的",
          why: "giving the area a ___ feel：火山地貌给这片地方一种独有的气质。" }
      ],
      dis: [
        { w: "fractions", p: "n.", m: "分数；小部分（fraction 的复数）" },
        { w: "parasites", p: "n.", m: "寄生虫（parasite 的复数）" },
        { w: "sparingly", p: "adv.", m: "少量地；节俭地" },
        { w: "sprinkle", p: "v.", m: "撒；洒" },
        { w: "steer", p: "v.", m: "驾驶；引导" }
      ] },
    { id: "cet6-2024-06-1", real: "2024 年 6 月 · 第 1 套",
      title: "How a Rainbow Works", zh: "彩虹是怎么来的",
      text: "A rainbow is a multi-colored, arc-shaped phenomenon that can appear in the sky. The colors of a rainbow are produced by the reflection and [[1]] of light through water droplets (小滴) present in the atmosphere. An observer may [[2]] a rainbow to be located either near or far away, but this phenomenon is not actually located at any specific spot. Instead, the appearance of a rainbow depends entirely upon the position of the observer in [[3]] to the direction of light. In essence, a rainbow is an [[4]] illusion.\n\n" +
        "Rainbows present a [[5]] made up of seven colors in a specific order. In fact, school children in many English-speaking countries are taught to remember the name “Roy G. Biv” as an aid for remembering the colors of a rainbow and their order. “Roy G. Biv” [[6]] for: red, orange, yellow, green, blue, indigo, and violet. The outer edge of the rainbow arc is red, while the inner edge is violet.\n\n" +
        "A rainbow is formed when light (generally sunlight) passes through water droplets [[7]] in the atmosphere. The light waves change direction as they pass through the water droplets, resulting in two processes: reflection and refraction (折射). When light reflects off a water droplet, it simply [[8]] back in the opposite direction from where it [[9]]. When light refracts, it takes a different direction. Some individuals refer to refracted light as “bent light waves.” A rainbow is formed because white light enters the water droplet, where it bends in several different directions. When these bent light waves reach the other side of the water droplet, they reflect back out of the droplet instead of [[10]] passing through the water. Since the white light is separated inside of the water, the refracted light appears as separate colors to the human eye.",
      ans: [
        { w: "dispersion", p: "n.", m: "色散；分散",
          why: "reflection and ___ of light：与 reflection 并列，光在水滴里的反射与色散。" },
        { w: "perceive", p: "v.", m: "察觉；认为",
          why: "may ___ a rainbow to be located ...：人会觉得彩虹在近处或远处。" },
        { w: "relation", p: "n.", m: "关系；联系",
          why: "in ___ to the direction of light：in relation to 是固定搭配，相对于光的方向。" },
        { w: "optical", p: "adj.", m: "光学的；视觉的",
          why: "an ___ illusion：光学错觉，彩虹本质上是眼睛看到的现象。" },
        { w: "spectrum", p: "n.", m: "光谱；范围",
          why: "a ___ made up of seven colors：由七种颜色组成的光谱。" },
        { w: "stands", p: "v.", m: "代表（stand for）",
          why: "“Roy G. Biv” ___ for: red, orange ...：stand for 表示每个字母代表什么颜色。" },
        { w: "hanging", p: "adj.", m: "悬挂着的（hang 的 -ing 形式）",
          why: "water droplets ___ in the atmosphere：悬在空气里的小水滴，作后置定语。" },
        { w: "bounces", p: "v.", m: "弹回；反射",
          why: "it simply ___ back in the opposite direction：光被反射回去，bounce back。" },
        { w: "originates", p: "v.", m: "发源；来自",
          why: "from where it ___：原本从哪儿来，就朝反方向回去。" },
        { w: "completely", p: "adv.", m: "完全地；彻底地",
          why: "instead of ___ passing through the water：而不是干脆穿过去；修饰 passing。" }
      ],
      dis: [
        { w: "eccentric", p: "adj.", m: "古怪的；离心的" },
        { w: "permeates", p: "v.", m: "渗透；弥漫" },
        { w: "ponder", p: "v.", m: "沉思；琢磨" },
        { w: "preceding", p: "adj.", m: "前面的；先前的" },
        { w: "recklessly", p: "adv.", m: "鲁莽地；不顾后果地" }
      ] },
    { id: "cet6-2024-12-1", real: "2024 年 12 月 · 第 1 套",
      title: "In Praise of Spending", zh: "花钱也有道理",
      text: "With the rapid progress in the economy, it is natural that people's ideology is bound for change. Being [[1]] is no longer a virtue to some people, and they are not alone in holding this view. Each might have different viewpoints on how to lead one's lifestyle: some prefer simplicity, some love luxuries, some spend [[2]], some accumulate as much as they can like a country mouse. As I was born poor and in the countryside, the simple rural life seldom loses its [[3]] to me, but as my station changes, I have an opportunity to [[4]] with the newly rich, an experience which has revolutionized my view of lifestyle.\n\n" +
        "It is evil or sinful to spend little and to save much, an idea only recently being revealed to me. Actually the whole world is in a [[5]] to borrow and to spend, with the USA leading the trend. The USA is still the richest and most powerful country in the world, but the [[6]] is that they borrow money from us. Though a [[7]] of economics, at least I know that investing with borrowed money will turn the borrower into the [[8]] rather than the decent and kind lender. An apparent case is real estate. Those who are [[9]] and have got loans from the bank become relatively rich by selling their purchased home at a price several folds higher. Even education is not immune from this theory. Many of those poor parents who have the vision to send their children to college have benefited from this investment, even though they have to [[10]] a living. It is reasonable to conclude that spending is praiseworthy, supposing it is not beyond your means.",
      ans: [
        { w: "thrifty", p: "adj.", m: "节俭的；节约的",
          why: "Being ___ is no longer a virtue：节俭在一些人眼里已不算美德。" },
        { w: "extravagantly", p: "adv.", m: "挥霍地；奢侈地",
          why: "some spend ___：与 prefer simplicity、love luxuries 并列，花钱大手大脚。" },
        { w: "appeal", p: "n.", m: "吸引力；魅力",
          why: "seldom loses its ___ to me：乡村生活对我一直有吸引力。" },
        { w: "mingle", p: "v.", m: "交往；混在一起",
          why: "to ___ with the newly rich：跟新富们打交道，mingle with 是固定搭配。" },
        { w: "rage", p: "n.", m: "风尚；狂热（in a rage to）",
          why: "the whole world is in a ___ to borrow and to spend：全世界都在狂热地借钱花钱。" },
        { w: "irony", p: "n.", m: "讽刺；反讽",
          why: "but the ___ is that they borrow money from us：最富的国家反倒向我们借钱，这是讽刺。" },
        { w: "layman", p: "n.", m: "门外汉；外行",
          why: "Though a ___ of economics：虽然我不懂经济学，但至少明白借钱投资的风险。" },
        { w: "predator", p: "n.", m: "掠夺者；捕食者",
          why: "turn the borrower into the ___：借钱的人反过来成了掠夺者，与 lender 对照。" },
        { w: "shrewd", p: "adj.", m: "精明的；机敏的",
          why: "Those who are ___ and have got loans：脑子活、敢贷款的人靠卖房赚了钱。" },
        { w: "scrape", p: "v.", m: "勉强维持（scrape a living）",
          why: "have to ___ a living：供孩子上大学，自己得省吃俭用勉强过日子。" }
      ],
      dis: [
        { w: "intrinsically", p: "adv.", m: "本质上；内在地" },
        { w: "literally", p: "adv.", m: "字面上；确实地" },
        { w: "majestic", p: "adj.", m: "雄伟的；庄严的" },
        { w: "malicious", p: "adj.", m: "恶意的；怀有恶意的" },
        { w: "meadow", p: "n.", m: "草地；牧场" }
      ] },
    { id: "cet6-2025-06-1", real: "2025 年 6 月 · 第 1 套",
      title: "Herbicide-Free Campus", zh: "无除草剂校园",
      text: "In her second year, Charlene Duong learned of the use of poisonous, synthetic pesticides on her college campus. Shocked but not surprised, she knew she had to do something. Along with a couple of classmates, Charlene did a quick web search and discovered a small but growing movement led by the organization, Herbicide-Free Campus (HFC), to rid college campuses of artificial herbicides (灭草剂). They were [[1]].\n\n" +
        "Like many, Charlene experiences climate anxiety—a [[2]] fear of a climate catastrophe—and was, at the time, looking for an [[3]]. When she discovered the HFC movement, she said she felt she \"had found a specific area to focus on that still fit into the larger picture of fighting for a healthier, safer, cleaner [[4]] for all.\"\n\n" +
        "Toxic herbicide use in university land care is not unique. Most institutions of higher education rely on synthetic pesticides and fertilizers to achieve [[5]] goals. Having a \"beautiful\" campus means green and perfectly maintained lawns along with flower beds and paved sidewalks. But these [[6]] managed campuses can come at a cost: increased cancer risk, [[7]] waterways, poisoned wildlife and lifeless soil.\n\n" +
        "Pesticide use on college campuses also contributes to our global climate crisis. The use of chemicals to get rid of insects or unwanted plant life can increase indirect [[8]], as they can include petroleum-based ingredients. Pesticide use also decreases the life in soil, [[9]] the ability of soils to absorb carbon or retain water and thus reducing campuses' ability to recover quickly from climate-related extreme weather events like droughts and floods.\n\n" +
        "Instead of using toxic chemicals, students working with HFC help out with [[10]] the campus grounds.\n\n" +
        "\"This work reminds me to be in the present moment as I play my role in reducing herbicide use and keeping my campus safe and healthy,\" says Charlene.",
      ans: [
        { w: "intrigued", p: "adj.", m: "被吸引的；好奇的",
          why: "They were ___：他们被这个运动吸引住了。intrigued 形容人的感受，不是 interesting。" },
        { w: "chronic", p: "adj.", m: "长期的；慢性的",
          why: "a ___ fear of a climate catastrophe：对气候灾难长期存在的恐惧，chronic 修饰情绪和病症都行。" },
        { w: "outlet", p: "n.", m: "出口；发泄途径",
          why: "looking for an ___：她当时在找一个出口/寄托，an 提示元音开头的名词。" },
        { w: "environment", p: "n.", m: "环境",
          why: "a healthier, safer, cleaner ___ for all：更健康、更安全、更清洁的环境。" },
        { w: "aesthetic", p: "adj.", m: "审美的；美学的",
          why: "achieve ___ goals：追求「好看」，后面接的正是草坪、花坛、人行道这些颜值工程。" },
        { w: "conventionally", p: "adv.", m: "传统地；按惯例地",
          why: "these ___ managed campuses：修饰 managed，指按传统方式打药养护的校园。" },
        { w: "contaminated", p: "adj.", m: "被污染的",
          why: "___ waterways：与 poisoned wildlife、lifeless soil 并列，都是打药的代价。" },
        { w: "emissions", p: "n.", m: "排放物；排放",
          why: "increase indirect ___：增加间接排放，后文点明含石油基成分。" },
        { w: "hampering", p: "v.", m: "阻碍；妨碍（hamper 的 -ing 形式）",
          why: "___ the ability of soils to absorb carbon：现在分词作结果状语，削弱土壤吸碳保水的能力。" },
        { w: "weeding", p: "n.", m: "除草（weed 的动名词）",
          why: "help out with ___：with 后接动名词，学生帮忙除草而不是打药。" }
      ],
      dis: [
        { w: "incidentally", p: "adv.", m: "顺便提一句；偶然地" },
        { w: "infringement", p: "n.", m: "侵犯；违反" },
        { w: "juvenile", p: "adj.", m: "少年的；幼稚的" },
        { w: "rotating", p: "adj.", m: "旋转的；轮换的" },
        { w: "vibrations", p: "n.", m: "振动；颤动（vibration 的复数）" }
      ] },
    { id: "cet6-2025-12-1", real: "2025 年 12 月 · 第 1 套",
      title: "Is It Ever Too Late to Start Exercising?", zh: "开始锻炼，什么时候都不算晚？",
      text: "By now, it is generally accepted that regular exercise comes with an assortment of health benefits for people who maintain the habit over time. But is it [[1]] too late to start?\n\n" +
        "New research looked at people who increased their exercise levels after their 40s beyond levels they had when they were younger and those individuals showed declines in their risk of early [[2]], which were similar to those of people who exercised consistently throughout their lives. This was a [[3]] of 32% to 35% compared to people who did not exercise. Those who began exercising in middle age also saw reductions in their incidence of [[4]] diseases, such as heart disease and cancer, which were similar to the steady exercisers.\n\n" +
        "So why bother exercising consistently throughout your life? The authors of the study [[5]] that some might interpret the study's findings to mean that they can delay starting an exercise program, but this would be a mistake. There are other benefits, both mental and physical, to staying consistently active that we should not [[6]]. These real health benefits include better [[7]] functioning and lowered risk of gaining weight. The latter is [[8]] important given the global obesity epidemic. In addition, experts assert that starting younger is better because, if you make a habit of exercising when you are young, you are more likely to keep up those [[9]] later in life. It is ideal, then, for people to start exercising when they are children or [[10]], and it is good to maintain an active lifestyle at all times regardless of your age. However, this study does indicate that, if you have not been active, you can still benefit if you start becoming active in your 40s and 50s.",
      ans: [
        { w: "ever", p: "adv.", m: "曾经；究竟（疑问句里加强语气）",
          why: "is it ___ too late to start：到底会不会太晚，ever 在疑问句里就是「究竟」。" },
        { w: "mortality", p: "n.", m: "死亡率；死亡",
          why: "risk of early ___：早逝风险，early mortality 是固定说法。" },
        { w: "drop", p: "n.", m: "下降；减少",
          why: "This was a ___ of 32% to 35%：下降了 32% 到 35%。" },
        { w: "chronic", p: "adj.", m: "慢性的；长期的",
          why: "___ diseases, such as heart disease and cancer：慢性病，与 acute 相对。" },
        { w: "concede", p: "v.", m: "承认（不利的事实）；让步",
          why: "The authors ___ that some might interpret...：作者承认有人会误读研究结论。" },
        { w: "disregard", p: "v.", m: "忽视；不理会",
          why: "benefits... that we should not ___：不该被忽略的好处。" },
        { w: "cognitive", p: "adj.", m: "认知的；思维的",
          why: "better ___ functioning：更好的认知功能，和后面体重风险并列。" },
        { w: "particularly", p: "adv.", m: "尤其；特别",
          why: "The latter is ___ important：后者尤其重要，修饰 important。" },
        { w: "patterns", p: "n.", m: "模式；习惯（pattern 的复数）",
          why: "keep up those ___ later in life：把这些（运动）习惯保持下去，those 提示复数。" },
        { w: "adolescents", p: "n.", m: "青少年（adolescent 的复数）",
          why: "when they are children or ___：从儿童或青少年时期开始。" }
      ],
      dis: [
        { w: "arbitrarily", p: "adv.", m: "任意地；武断地" },
        { w: "maneuver", p: "n./v.", m: "策略；巧妙移动" },
        { w: "refute", p: "v.", m: "反驳；驳斥" },
        { w: "stereotype", p: "n.", m: "刻板印象；成见" },
        { w: "vocal", p: "adj.", m: "直言不讳的；嗓音的" }
      ] },
    { id: "cet6-2026-06-1", real: "2026 年 6 月 · 第 1 套",
      title: "Capping the Rent", zh: "给房租设上限",
      text: "Two proposals are before the state legislature that look to put some limits on ever-increasing rent prices, which some lawmakers say are contributing to rising homelessness rates.\n\n" +
        "The proposals [[1]] caps on rent increases, preventing landlords in the state from raising rent more than the rate of inflation in most cases. There are exceptions for buildings less than 10 years old, public housing, improvements beyond maintenance, and a hardship [[2]].\n\n" +
        "In a 2020 study, researchers at the U.S. Government Accountability Office estimated that every $100 in rent increase is [[3]] to a 9% rise in homelessness. Rent increases have an even more detrimental effect on some demographic groups, such as racial minorities.\n\n" +
        "Representative Alex Ramel explained why he thought that this kind of legislation was so important, telling the story of a [[4]] struggling to live in the community.\n\n" +
        "Ramel pointed out the [[5]] effect of double-digit rent increases, saying that he made the decision to introduce the legislation while talking to a young man in Bellingham. \"He's a recent graduate from Western Washington University and just got a new job,\" Ramel said. \"He was leaving our community because his landlord [[6]] him that his rent was going to go up by $600 a month.\"\n\n" +
        "The Rental Housing Association of Washington opposes the legislation. The association [[7]] that the policy won't actually solve the problem of rental prices. Instead, it will punish small landlords and allow wealthy renters easy access to cheap housing.\n\n" +
        "\"The rent control policy has failed everywhere it has been [[8]] in this country. It has not fixed one housing problem [[9]]. It also does not distinguish between rich and poor when [[10]] who gets the benefits of rent control,\" said Chester Baldwin with the Rental Housing Coalition.",
      ans: [
        { w: "impose", p: "v.", m: "施加；强行推行",
          why: "___ caps on rent increases：impose caps/limits on 是固定搭配，对租金涨幅设上限。" },
        { w: "exemption", p: "n.", m: "豁免；免除",
          why: "a hardship ___：与 exceptions 呼应，因困难而获得的豁免。" },
        { w: "correlated", p: "v.", m: "相关联的（be correlated to/with）",
          why: "is ___ to a 9% rise in homelessness：租金每涨 100 美元就与无家可归率上升 9% 相关。" },
        { w: "constituent", p: "n.", m: "选民；选区居民",
          why: "the story of a ___ struggling to live：议员讲的是自己选区里的一位选民。" },
        { w: "devastating", p: "adj.", m: "毁灭性的；破坏力极大的",
          why: "the ___ effect of double-digit rent increases：两位数涨幅带来的毁灭性影响。" },
        { w: "notified", p: "v.", m: "通知（notify 的过去式）",
          why: "his landlord ___ him that his rent was going to go up：房东通知他涨租，notify sb that 是固定结构。" },
        { w: "asserts", p: "v.", m: "断言；坚称",
          why: "The association ___ that the policy won't actually solve...：协会坚称政策解决不了问题。" },
        { w: "enacted", p: "v.", m: "颁布；实施（enact 的过去分词）",
          why: "everywhere it has been ___：在所有实施过租控的地方都失败了。" },
        { w: "anywhere", p: "adv.", m: "在任何地方",
          why: "It has not fixed one housing problem ___：一个问题都没在任何地方解决过。" },
        { w: "determining", p: "v.", m: "决定；判定（determine 的 -ing 形式）",
          why: "when ___ who gets the benefits：在决定谁能受益时，不分贫富。" }
      ],
      dis: [
        { w: "entails", p: "v.", m: "需要；牵涉（entail 的三单形式）" },
        { w: "notwithstanding", p: "prep./adv.", m: "尽管；虽然" },
        { w: "presume", p: "v.", m: "假定；推测" },
        { w: "rehabilitation", p: "n.", m: "康复；修复；改造" },
        { w: "reproaching", p: "v.", m: "责备；指责（reproach 的 -ing 形式）" }
      ] },
    { id: "cet6-2025-06-2", real: "2025 年 6 月 · 第 2 套",
      title: "The Toughest Animal on Earth", zh: "地球上最坚韧的动物",
      text: "No beast on Earth is tougher than the tiny tardigrade（缓步类动物）. It can [[1]] being frozen at -272° Celsius, being exposed to the vacuum of outer space and even being [[2]] with 500 times the dose of X-rays that would kill a human. In other words, the creature can endure conditions that don't even exist on Earth. And researchers are looking to the microscopic animals to learn how to prepare humans and crops to handle the [[3]] of space travel.\n\n" +
        "The tardigrade's indestructibility stems from its [[4]] to its environment—which may seem surprising, since it lives in [[5]] comfortable places, like the cool, wet patches of moss（青苔） that dot a garden wall.\n\n" +
        "But it turns out that a tardigrade's damp, mossy home can dry out many times each year. Drying is pretty [[6]] for most living things. It does damage to cells in some of the same ways that freezing, vacuum and radiation do. Tardigrades, however, have [[7]] special strategies for dealing with these kinds of damage.\n\n" +
        "As a tardigrade dries out, its cells produce several strange proteins that are unlike anything found in other animals. In water, the proteins are shapeless. But as water disappears, the proteins self-assemble into long fibers that fill the cell's [[8]]. The fibers support the cell's membranes（细胞膜） and proteins, preventing them from breaking or [[9]].\n\n" +
        "Emulating tardigrades could one day help humans colonize outer space. Food crops could be engineered to produce tardigrade proteins, allowing these organisms to grow more efficiently on spacecraft where levels of radiation are elevated compared with on Earth.\n\n" +
        "So if humans ever succeed in reaching the stars, they may accomplish this [[10]], in part, by standing on the shoulders of the tiny eight-legged endurance specialists in your backyard.",
        ans: [
          { w: "survive", p: "v.", m: "幸存；承受住", why: "情态动词 can 后接动词原形，survive 后直接带动名词表示“经受住”。" },
          { w: "blasted", p: "v.", m: "轰击；猛烈照射（blast 的过去分词）", why: "being ___ with 500 times the dose of X-rays 是被动结构，be blasted with 指被高强度射线轰击。" },
          { w: "rigors", p: "n.", m: "严酷条件（rigor 的复数）", why: "handle the ___ of space travel 需要“严酷考验”这一名词，the rigors of 是固定搭配。" },
          { w: "adaptations", p: "n.", m: "适应（adaptation 的复数）", why: "its ___ to its environment 指“对环境的适应”，与下文 evolve special strategies 呼应。" },
          { w: "seemingly", p: "adv.", m: "看似；表面上", why: "修饰形容词 comfortable，表“看上去舒服”，与 which may seem surprising 形成反差。" },
          { w: "catastrophic", p: "adj.", m: "灾难性的", why: "is 后接表语形容词，下句说干燥会像冷冻、真空、辐射一样损伤细胞，程度只能是灾难性的。" },
          { w: "evolved", p: "v.", m: "演化出（evolve 的过去分词）", why: "have ___ special strategies 为现在完成时，evolve 在此作及物动词“演化出”。" },
          { w: "interior", p: "n.", m: "内部", why: "fill the cell's ___ 指填满细胞内部，下文纤维支撑细胞膜正说明它在细胞里面。" },
          { w: "unfolding", p: "v.", m: "解折叠；展开（unfold 的 -ing 形式）", why: "from breaking or ___ 并列动名词，蛋白质受损的两种方式是断裂与解折叠。" },
          { w: "feat", p: "n.", m: "壮举", why: "this 后接单数名词，accomplish this feat 是“完成这一壮举”的固定搭配。" }
        ],
        dis: [
          { w: "probing", p: "v.", m: "探测（probe 的 -ing 形式）" },
          { w: "recurrence", p: "n.", m: "复发；再次发生" },
          { w: "tempt", p: "v.", m: "诱惑；引诱" },
          { w: "thrill", p: "n./v.", m: "兴奋；使激动" },
          { w: "unanimously", p: "adv.", m: "一致地" }
        ] },
    { id: "cet6-2025-06-3", real: "2025 年 6 月 · 第 3 套",
      title: "Women in Elective Office", zh: "女性与民选公职",
      text: "The slow progress of women in elective office is frustrating for some political observers and experts—including myself. Achieving gender equality in Congress is an important goal. This is because the number of women involved in legislative decisions has significant [[1]] for all the policies that governments [[2]]. Female legislators are more likely than men to introduce, speak about and work to pass policies that disproportionately affect women and girls, such as paid family leave, pay [[3]] and gender-based violence.\n\n" +
        "Having more women in Congress also fosters a greater sense of connection between female voters and government. In addition, it [[4]] women's sense that government cares about their concerns and inspires young women to become more politically engaged.\n\n" +
        "While women are underrepresented in governments around the globe, it is a particularly [[5]] problem in the United States. Currently, the U.S. ranks 73rd in the world when it comes to female representation in government.\n\n" +
        "But the reason women are so [[6]] underrepresented in U.S. government is not because they face resistance from voters or struggle to raise money. On the contrary, decades of research shows that female candidates raise as much money and win as often as male politicians with similar [[7]].\n\n" +
        "Rather, the slow progress of women in politics is a tale of two political parties.\n\n" +
        "In the next Congress, there will be 107 female Democratic lawmakers and 42 female Republican lawmakers in the Senate and House combined.\n\n" +
        "In order for women to gain half of the seats in Congress, more women need to run, [[8]] on Republican tickets. This will require the Republican Party as a whole to [[9]] recruiting women—and not just for one election cycle, but in a [[10]] way.",
        ans: [
          { w: "consequences", p: "n.", m: "后果；影响（consequence 的复数）", why: "have consequences for 是“对……产生影响”的固定搭配，significant 修饰程度。" },
          { w: "enact", p: "v.", m: "制定；颁布", why: "定语从句 that governments ___ 缺谓语，enact policies 即“制定政策”。" },
          { w: "equity", p: "n.", m: "公平；公平待遇", why: "与 paid family leave、gender-based violence 并列的性别议题，pay equity 指同工同酬。" },
          { w: "bolsters", p: "v.", m: "增强；支撑（bolster 的三单形式）", why: "it ___ women's sense 缺谓语，bolster one's sense 是“增强某人的感受”。" },
          { w: "formidable", p: "adj.", m: "棘手的；令人敬畏的", why: "a particularly ___ problem 需要形容词，formidable problem 指难对付的问题。" },
          { w: "dramatically", p: "adv.", m: "大幅度地；显著地", why: "修饰 underrepresented 表程度，呼应美国排第 73 位的严重不足。" },
          { w: "credentials", p: "n.", m: "资历；证书（credential 的复数）", why: "politicians with similar ___ 指“资历相当的政客”，是公平比较的基准。" },
          { w: "especially", p: "adv.", m: "尤其；特别是", why: "逗号后引出聚焦对象，especially on Republican tickets 把重点落在共和党。" },
          { w: "prioritize", p: "v.", m: "优先处理；把……放在首位", why: "to ___ recruiting women，prioritize doing 是“优先做某事”。" },
          { w: "sustained", p: "adj.", m: "持续的；持久的", why: "与 not just for one election cycle 对照，in a sustained way 指长期坚持。" }
        ],
        dis: [
          { w: "evasively", p: "adv.", m: "回避地；含糊其辞地" },
          { w: "impetus", p: "n.", m: "推动力；促进因素" },
          { w: "lavish", p: "adj.", m: "奢华的；大量的" },
          { w: "suffices", p: "v.", m: "足够（suffice 的三单形式）" },
          { w: "tenured", p: "adj.", m: "终身聘任的" }
        ] },
    { id: "cet6-2025-12-2", real: "2025 年 12 月 · 第 2 套",
      title: "Are Humans Still Special?", zh: "人类还特殊吗？",
      text: "We humans love to believe we are special, but science and technology have repeatedly proved this conviction wrong. People [[1]] thought that humans were the only animals to use tools, to form teams or to propagate culture, but science has shown that other animals do each of these things.\n\n" +
        "Meanwhile, technology has quashed（使无效）, one by one, claims that [[2]] tasks require a human brain. The first adding machine was invented in 1623. This past year, a computer-generated work won an art contest. I believe the moment when computers meet and [[3]] human intelligence is on the horizon.\n\n" +
        "How will human intelligence and creativity be valued when machines become smarter and more creative than the brightest people? There will likely be a spectrum. In some [[4]], people still value humans doing things, even if a computer can do it better. It's been a quarter of a century since a computer beat world champion Garry Kasparov, but human chess hasn't gone away.\n\n" +
        "In other fields, human skill will seem costly and [[5]]. Take illustration for example: most readers don't care whether the graphic [[6]] a magazine article was drawn by a person or a computer — they just want it to be relevant, new and perhaps [[7]].\n\n" +
        "And, of course, this question isn't black or white. Many fields will be a [[8]], where some humans find a lucky place, but most of the work is done by computers, like in manufacturing today, where much of the work is accomplished by robots, but some humans must be there to [[9]] the machines.\n\n" +
        "If history is any guide, it's almost certain that advances in AI will cause more jobs to [[10]], that creative workers with human-only skills will become richer but fewer in number, and that those who own creative technology will become the new ultra-rich.",
        ans: [
          { w: "once", p: "adv.", m: "曾经；一度", why: "修饰 thought，表示“人们曾经以为”，与后半句 but science has shown 形成今昔对比。" },
          { w: "cognitive", p: "adj.", m: "认知的", why: "修饰 tasks，cognitive tasks 指需要脑力的认知任务。" },
          { w: "surpass", p: "v.", m: "超越；胜过", why: "computers meet and ___ human intelligence 与 meet 并列，指电脑达到并超过人类智能。" },
          { w: "domains", p: "n.", m: "领域（domain 的复数）", why: "In some ___ 指“在某些领域”，与下文 In other fields 对照。" },
          { w: "redundant", p: "adj.", m: "多余的；冗余的", why: "与 costly 并列作表语，指人工技能变得昂贵且多余。" },
          { w: "accompanying", p: "adj.", m: "随附的；搭配的", why: "the graphic ___ a magazine article 指“为文章配的插图”，现在分词作定语。" },
          { w: "entertaining", p: "adj.", m: "有趣的；娱乐性的", why: "与 relevant、new 并列作补语，读者希望插图有意思。" },
          { w: "hybrid", p: "n.", m: "混合体", why: "a ___ where some humans find a lucky place, but most work is done by computers 指人机混合。" },
          { w: "oversee", p: "v.", m: "监督；监管", why: "humans must be there to ___ the machines 与 robots 做大部分工作相对，人负责监管。" },
          { w: "vanish", p: "v.", m: "消失；消亡", why: "cause more jobs to ___ 中 to 后接动词原形，指岗位消失。" }
        ],
        dis: [
          { w: "evoking", p: "v.", m: "唤起（evoke 的 -ing 形式）" },
          { w: "impetus", p: "n.", m: "推动力；促进因素" },
          { w: "intuitive", p: "adj.", m: "直觉的" },
          { w: "stances", p: "n.", m: "立场；姿态（stance 的复数）" },
          { w: "tentatively", p: "adv.", m: "试探性地；暂定地" }
        ] },
    { id: "cet6-2025-12-3", real: "2025 年 12 月 · 第 3 套",
      title: "What Is an Accent, Really?", zh: "口音到底是什么？",
      text: "It's best to think of an accent as a distinct, systematic and rule-governed way of speaking. Accent is not a [[1]] for dialect, but it's related. Dialect is an umbrella term for the way a community pronounces words, creates words, and orders words; accent refers to that first part only.\n\n" +
        "Many [[2]] presume that there is a single standard way of speaking in each country, with one single standard accent, and that this perceived standard is [[3]] the best form of speech, but linguists（语言学家） often point out that the concept of a standard accent is better understood as an ideal rather than a [[4]]. In other words, no one speaks \"standard English\"; rather, it is an imagined way of using language that exists only in grammar and style books.\n\n" +
        "One reason linguists agree there is no one true standard is that, through the years, there have been [[5]] supposed standards, depending on time and place. The standard for English in British newsreels（新闻片） from the 1950s, for example, differs greatly from the standard found on American national news broadcasts today. In fact, there has never been a single standard that's been fully agreed upon — and broadcast outlets across the [[6]] have never consistently held to those standards anyway.\n\n" +
        "Even so, this idea of a standard accent is [[7]] and many workplace and educational environments perpetuate the idea that accents that [[8]] from the current standard are less appropriate, or even inappropriate. Scholars have found that southern US accent features are more accepted in [[9]] such as government, law and service-oriented workplaces, but less accepted in the technology sector. The acceptability of nonstandard accents may [[10]] with differences in class and culture, with newer or higher prestige industries expecting more standard speech in the workplace.",
        ans: [
          { w: "synonym", p: "n.", m: "同义词", why: "a ___ for dialect 指口音不是方言的同义词，下文紧接着区分二者。" },
          { w: "laymen", p: "n.", m: "外行；门外汉（layman 的复数）", why: "Many ___ presume 需要复数名词作主语，与后文 linguists 构成外行对专家的对照。" },
          { w: "inherently", p: "adv.", m: "本质上；内在地", why: "位于 be 与表语之间修饰“本质上就是最好的说话方式”。" },
          { w: "reality", p: "n.", m: "现实；实际存在", why: "an ideal rather than a ___ 是经典对照，下文说标准只存在于语法书。" },
          { w: "multiple", p: "adj.", m: "多个的；不止一个的", why: "there have been ___ supposed standards 后接复数名词，指标准历来不止一个。" },
          { w: "spectrum", p: "n.", m: "范围；谱系", why: "across the ___ 指各类广播机构，从一端到另一端。" },
          { w: "influential", p: "adj.", m: "有影响力的", why: "作表语说明“标准口音”这一观念仍有影响，与 Even so 的让步呼应。" },
          { w: "deviate", p: "v.", m: "偏离；背离", why: "accents that ___ from the current standard，deviate from 是固定搭配。" },
          { w: "domains", p: "n.", m: "领域（domain 的复数）", why: "in ___ such as government, law... 需要能由政府、法律举例的上位名词。" },
          { w: "correlate", p: "v.", m: "相关联", why: "may ___ with differences in class and culture，correlate with 指与……相关。" }
        ],
        dis: [
          { w: "affix", p: "v./n.", m: "贴上；词缀" },
          { w: "properties", p: "n.", m: "属性；财产（property 的复数）" },
          { w: "reciprocally", p: "adv.", m: "相互地" },
          { w: "specimen", p: "n.", m: "标本；样品" },
          { w: "unanimous", p: "adj.", m: "一致同意的" }
        ] },
    { id: "cet6-2026-06-2", real: "2026 年 6 月 · 第 2 套",
      title: "Gaming the Banking System", zh: "把银行系统当赌局",
      text: "Most financial crises have plenty in common: they tend to start in the banking sector and involve excessive borrowing, together with an asset bubble. The [[1]] crisis of 2008 was no different, with the asset bubble focused on US real estate. But my research suggests this crisis had another [[2]] cause—that some people in the banking sector were playing or \"gaming\" the system for their own financial gain.\n\n" +
        "The game being played had several important features. The first was the deliberate complexity of the financial products at its core. Then there are the [[3]] biases that permeate decision-making at all levels of the banking industry. Banking often attracts people with certain personality [[4]], including those who are overconfident and take excessive risks.\n\n" +
        "Such people tend to like complexity for its own sake, but they often do not fully understand the [[5]] of that complexity for the stability of the financial system as a whole. Often they do not care—they are primarily interested in gaming the system to [[6]] their bonuses.\n\n" +
        "The next element is risk. There are parts of the banking sector that will always be [[7]] to risk, but many bankers have come to feel immune to its potential impact, because they [[8]] that, however recklessly banks behave, governments will always be there to bail them out.\n\n" +
        "Gaming in the banking sector seems virtually impossible to [[9]]. The only effective measure to end it would be to make bankers [[10]] liable for losses, but no government has ever passed such a law, and no single government could do so on its own, since this would immediately cause their entire national banking sector to move wholesale to another jurisdiction.",
        ans: [
          { w: "global", p: "adj.", m: "全球的", why: "The ___ crisis of 2008 指 2008 年全球金融危机，与 Most financial crises 的普遍性呼应。" },
          { w: "underlying", p: "adj.", m: "根本的；潜在的", why: "another ___ cause 指另一个深层原因，与上文资产泡沫这一表层原因相对。" },
          { w: "behavioural", p: "adj.", m: "行为的", why: "修饰 biases，指影响决策的行为偏差，下文谈过度自信等性格特征。" },
          { w: "traits", p: "n.", m: "特质；特征（trait 的复数）", why: "personality ___ 是固定搭配，由 including those who are overconfident 举例说明。" },
          { w: "implications", p: "n.", m: "影响；含义（implication 的复数）", why: "the ___ of that complexity for the stability 指复杂性对金融系统稳定的影响。" },
          { w: "maximise", p: "v.", m: "使最大化", why: "to ___ their bonuses 表目的，指把奖金做到最大。" },
          { w: "prone", p: "adj.", m: "易于……的；倾向于……的", why: "be prone to risk 是固定搭配，指银行某些部门天生容易冒风险。" },
          { w: "presume", p: "v.", m: "想当然地认为；假定", why: "they ___ that governments will always bail them out 指银行家想当然认为政府会兜底。" },
          { w: "eliminate", p: "v.", m: "消除；根除", why: "impossible to ___ 指这种“玩游戏”的行为几乎无法消除，下文给出唯一办法。" },
          { w: "personally", p: "adv.", m: "个人地；本人地", why: "make bankers ___ liable for losses 指让银行家个人对损失负责。" }
        ],
        dis: [
          { w: "fragile", p: "adj.", m: "脆弱的" },
          { w: "overlapping", p: "adj.", m: "重叠的" },
          { w: "prototypes", p: "n.", m: "原型；样机（prototype 的复数）" },
          { w: "reassure", p: "v.", m: "使安心；使打消疑虑" },
          { w: "skeptically", p: "adv.", m: "怀疑地" }
        ] },
    { id: "cet6-2026-06-3", real: "2026 年 6 月 · 第 3 套",
      title: "Your Personal Space Buffer Zone", zh: "你的个人空间缓冲带",
      text: "Imagine you and a stranger are sitting on a couch. How close would you sit to them? It turns out that how much of a [[1]] zone you prefer may reveal a lot about your personality.\n\n" +
        "In one study, researchers sought to [[2]] how our personality may be linked to our preferred amount of personal space. The researchers found that people who scored higher in the [[3]] of agreeableness tended to sit closer to others, as did people who were more open and outgoing.\n\n" +
        "Other individual differences, such as gender and age, can also affect how much personal space we [[4]]. Women tend to prefer more physical distance from strangers or acquaintances and older adults also generally tend to prefer to keep more distance between themselves and others.\n\n" +
        "Beyond reflecting our personality and [[5]], the amount of personal space we prefer is also linked to our cultural backgrounds. In a study involving participants from 42 countries, researchers found that around the world people's desired amount of personal space varied [[6]]. For example, in Romania, the average amount of personal space people said they would prefer from a stranger was more than 4 feet, whereas in Argentina it was roughly half that.\n\n" +
        "What might [[7]] this variation? The researchers looked at a number of [[8]] factors, but the only one that was significantly [[9]] with preferred interpersonal distance was average temperature. The warmer the place, it seems, the \"warmer\" the people and the less space they needed between them and others.\n\n" +
        "Personal space may also reflect interpersonal attraction. Researchers have found that our chosen physical [[10]] also appears to reflect how much we like others. The more people would like to be friends with the other person, the closer they sat to them.",
        ans: [
          { w: "buffer", p: "n.", m: "缓冲；缓冲带", why: "a ___ zone 指人与人之间的缓冲地带，即个人空间。" },
          { w: "ascertain", p: "v.", m: "查明；确定", why: "sought to ___ how our personality may be linked 指研究想弄清楚这一关联。" },
          { w: "trait", p: "n.", m: "特质；特性", why: "the ___ of agreeableness 指“宜人性”这一性格特质。" },
          { w: "crave", p: "v.", m: "渴望；非常需要", why: "personal space we ___ 中缺谓语，指我们需要的个人空间大小。" },
          { w: "demographics", p: "n.", m: "人口特征（demographic 的复数）", why: "与 personality 并列，指性别、年龄等人口统计特征。" },
          { w: "substantially", p: "adv.", m: "大幅度地；相当多地", why: "修饰 varied，下文罗马尼亚 4 英尺与阿根廷一半的对比说明差异很大。" },
          { w: "underlie", p: "v.", m: "构成……的基础；是……的成因", why: "What might ___ this variation 指什么因素造成了这种差异。" },
          { w: "potential", p: "adj.", m: "潜在的；可能的", why: "a number of ___ factors 指研究者考察的一批可能因素。" },
          { w: "correlated", p: "adj.", m: "相关的", why: "be significantly ___ with 是固定搭配，指与个人间距显著相关。" },
          { w: "proximity", p: "n.", m: "接近；距离近", why: "physical ___ 指身体上的接近程度，与 how much we like others 呼应。" }
        ],
        dis: [
          { w: "entail", p: "v.", m: "需要；牵涉" },
          { w: "legitimately", p: "adv.", m: "正当地；合理地" },
          { w: "mandated", p: "adj.", m: "强制规定的" },
          { w: "rigid", p: "adj.", m: "僵硬的；严格的" },
          { w: "statistics", p: "n.", m: "统计数据；统计学" }
        ] },
    { id: "cet6-2024-06-2", real: "2024 年 6 月 · 第 2 套",
      title: "The Sun Is Also a Star", zh: "《太阳也是一颗星星》",
      text: "The Sun Is Also a Star is a truly lovely story of love, romance, fate, and destiny.\n\n" +
        "Natasha is a Jamaican-born immigrant living [[1]] in America, not by choice exactly. Her parents brought her over and created the situation she [[2]] to be out of.\n\n" +
        "Daniel is an American born of Korean immigrants. He believes in true love, fate, and all that other nonsense that Natasha [[3]] through scientific reasoning.\n\n" +
        "Daniel and Natasha meet by [[4]] on the streets of New York on the day that she is to be [[5]]. She doesn't tell him that but does allow him to keep her company while he tries to get her to fall in love with him over the course of the day.\n\n" +
        "Natasha is me. I found her so similar to myself. She's scientifically-minded, practical, somewhat cynical, and always [[6]]. Her obsession with the universe through a scientific lens is infectious and I [[7]] Daniel seeing that too.\n\n" +
        "Daniel is charming and passionate and has a way with words that even [[8]] Natasha's tough outer shell. By the end of the book I fell in love with both of them.\n\n" +
        "I used to find romance stories to always be cheap or laughable. I think now I can see the value in escaping into a story of pure optimism. I got [[9]] in The Sun Is Also a Star and finished it cover to cover in a weekend. I couldn't wait to get to what I hoped would be a happy ending.\n\n" +
        "It's nice every once in a while to give in to magic. It doesn't have to be a hard fantasy novel with actual spells, it can be the magic found between two people who just have that special something. That [[10]] that causes them to react and spark when they're near each other.",
        ans: [
          { w: "illegally", p: "adv.", m: "非法地", why: "修饰 living，说明娜塔莎在美属非法居留，后半句 not by choice exactly 才接得上。" },
          { w: "strives", p: "v.", m: "努力；力图（strive 的三单形式）", why: "she ___ to be out of 后接 to be，strive to do 表努力摆脱这一处境。" },
          { w: "dismisses", p: "v.", m: "不予理会；驳回（dismiss 的三单形式）", why: "定语从句里 Natasha 后缺谓语，她用科学推理把真爱命运这类说法“驳回”。" },
          { w: "coincidence", p: "n.", m: "巧合；偶然", why: "meet by coincidence 是固定搭配，指两人街头偶遇。" },
          { w: "deported", p: "v.", m: "驱逐出境（deport 的过去分词）", why: "be to be ___ 是被动不定式，当天正是她将被遣返的日子，与 illegally 呼应。" },
          { w: "skeptical", p: "adj.", m: "怀疑的", why: "与 scientifically-minded、practical、cynical 并列作表语，构成同一性格侧面。" },
          { w: "adore", p: "v.", m: "非常喜欢；热爱", why: "I ___ Daniel seeing that too，adore sb doing 表很爱看某人这样。" },
          { w: "cracks", p: "v.", m: "攻破；使裂开（crack 的三单形式）", why: "宾语是 tough outer shell，“凿开坚硬外壳”是 crack 的典型搭配。" },
          { w: "lost", p: "adj.", m: "沉浸的；入迷的", why: "get lost in 指沉浸在一本书里，下文一个周末读完正是这种状态。" },
          { w: "chemistry", p: "n.", m: "化学反应；默契", why: "That ___ that causes them to react and spark 中 react、spark 都是化学动作，正指人际默契。" }
        ],
        dis: [
          { w: "appraise", p: "v.", m: "评估；鉴定" },
          { w: "assaults", p: "v.", m: "攻击（assault 的三单形式）" },
          { w: "perpetually", p: "adv.", m: "永久地；不断地" },
          { w: "prescribed", p: "v.", m: "开处方；规定（prescribe 的过去分词）" },
          { w: "shrewd", p: "adj.", m: "精明的；敏锐的" }
        ] },
    { id: "cet6-2024-12-2", real: "2024 年 12 月 · 第 2 套",
      title: "Keeping Dialogue in Balance", zh: "让对话保持平衡",
      text: "Ever been talking about something important with someone you care about and found the discussion frustrating instead of fruitful? Negative energy can then cast a [[1]] over your efforts to build a shared understanding.\n\n" +
        "In fact collaborative problem-solving conversations require skills. Strong listening skills are essential. Sprinkling in positivity via appreciation, [[2]] smiles, and warm comments helps. So does the essential ability to keep your emotional tone in the calm zone. If the tone of a dialogue heats up and anger erupts, the dialogue [[3]] from collaborative to adversarial, and progress is likely to come to an immediate [[4]].\n\n" +
        "In addition, effective dialogue generally has another important characteristic: symmetry.\n\n" +
        "Symmetry in dialogue refers to the balance of how much each partner talks. Are you each getting equal airtime? When one participant does most of the talking, this asymmetry or lack of balance tends to become annoying to one or both of you. The silent partner [[5]] tires of only listening, while the talker can feel [[6]]. Usually, both would prefer more equal give and take.\n\n" +
        "Different rates of speech and levels of voice volume can [[7]] symmetry as well. The faster or louder partner can easily begin taking up more airtime. The slower-talking or softer-voiced one can have trouble getting the floor.\n\n" +
        "Conversations also lose balance when one partner's opinions count more than the other's. One person's input may carry more sway because their style of expression is more [[8]]. One viewpoint may tend to get lost because it is expressed more [[9]].\n\n" +
        "If either partner fairly consistently [[10]] or evaporates, modifying the pattern will be helpful. The dialogue will feel more productive, and at the same time, the relationship overall is likely to feel more positive.",
        ans: [
          { w: "shadow", p: "n.", m: "阴影", why: "cast a shadow over 是“给……蒙上阴影”的固定搭配，宾语正是 efforts to build a shared understanding。" },
          { w: "affectionate", p: "adj.", m: "亲切的；充满关爱的", why: "与 appreciation、warm comments 并列修饰 smiles，指亲切的笑容。" },
          { w: "flips", p: "v.", m: "翻转；突变（flip 的三单形式）", why: "flip from X to Y 表状态骤变，与 anger erupts 的突变语气一致。" },
          { w: "halt", p: "n.", m: "停止；中止", why: "come to a halt 是“戛然而止”的固定搭配，与 immediate 连用表进展立刻停住。" },
          { w: "typically", p: "adv.", m: "通常；一般地", why: "插在主谓之间修饰 tires，陈述常态规律。" },
          { w: "overburdened", p: "adj.", m: "负担过重的", why: "feel 后接表语，与前半句沉默方“厌倦只听”形成对照，话多一方不堪重负。" },
          { w: "erode", p: "v.", m: "侵蚀；逐渐削弱", why: "can ___ symmetry 缺动词原形，语速音量差异会逐渐侵蚀对称。" },
          { w: "vigorous", p: "adj.", m: "有力的；强势的", why: "more ___ 修饰 style of expression，风格强势才使意见更有分量。" },
          { w: "tentatively", p: "adv.", m: "试探性地；犹豫地", why: "修饰 expressed，与 vigorous 形成对照，因而观点容易被忽视。" },
          { w: "predominates", p: "v.", m: "占主导；占优势（predominate 的三单形式）", why: "与 or evaporates 并列，一极是长期主导，一极是几乎不参与。" }
        ],
        dis: [
          { w: "approximately", p: "adv.", m: "大约；近似地" },
          { w: "elapses", p: "v.", m: "（时间）流逝（elapse 的三单形式）" },
          { w: "flattered", p: "adj.", m: "受宠若惊的" },
          { w: "propagate", p: "v.", m: "传播；繁殖" },
          { w: "scenario", p: "n.", m: "设想；情景" }
        ] },
    { id: "cet6-2024-12-3", real: "2024 年 12 月 · 第 3 套",
      title: "Who Should Give to Charity?", zh: "谁该捐给慈善",
      text: "About 23% of the global population lives in absolute poverty. In developing countries there is a low life expectancy, a high infant [[1]] rate, high levels of unemployment and illiteracy, nutritional levels below acceptable standards and widespread disease with very little or poor quality medical assistance. Others live [[2]] wealthy and luxurious lives and so the wealth is distributed in a very [[3]] manner. These are the central problems to questions of charity though charity also includes many other areas such as assisting the elderly.\n\n" +
        "We all [[4]] when very rich people pledge to give away most of their billions, but they are usually left with millions to pass on, still much more than most people would expect to earn in their lifetime. Even comparatively [[5]] salaries in the west are very high when compared globally. Someone on £ 20,000 could easily afford to give away £ 2,000 per year and still have plenty to live on plus some luxuries.\n\n" +
        "Most people agree that giving to charity is morally [[6]] but charitable behaviour tends to be regarded as above and beyond the call of duty. Some argue, however, that charitable behaviour is morally required. This means that to fail to behave charitably would be wrong. The majority of arguments in this vein refer to giving aid to poorer nations but they may also refer to giving time within one's [[7]] community. Arguments tend to place different requirements on people in different income brackets and [[8]] entirely people who are merely making ends meet. Some argue that people should all contribute a certain percentage of their earnings. I will [[9]] together all those arguments that place a moral requirement on people to give to charity, despite the fact that there is wide disagreement as to the [[10]] of that moral requirement.",
        ans: [
          { w: "mortality", p: "n.", m: "死亡率；死亡", why: "infant mortality rate 是“婴儿死亡率”的固定术语，与 low life expectancy 并列。" },
          { w: "incredibly", p: "adv.", m: "极其；难以置信地", why: "修饰 wealthy and luxurious，强调富人生活的奢华程度。" },
          { w: "unequal", p: "adj.", m: "不平等的；不均衡的", why: "in a very ___ manner 需要形容词，前文极贫与极奢的对比指向分配不均。" },
          { w: "applaud", p: "v.", m: "称赞；鼓掌", why: "主语后缺谓语，后接 when 从句；后文 but 转折说明前半句是正面反应。" },
          { w: "moderate", p: "adj.", m: "中等的；适度的", why: "comparatively ___ salaries 与 are very high when compared globally 构成让步对比。" },
          { w: "praiseworthy", p: "adj.", m: "值得称赞的", why: "is morally ___ 作表语，与后文 above and beyond the call of duty 呼应。" },
          { w: "immediate", p: "adj.", m: "身边的；紧邻的", why: "one's ___ community 指身边社区，与上句给贫穷国家援助形成远近对照。" },
          { w: "exclude", p: "v.", m: "排除；把……排除在外", why: "and 后缺谓语，exclude entirely 指把仅能维持生计的人整体排除在道德要求之外。" },
          { w: "group", p: "v.", m: "把……归为一组", why: "will ___ together 缺动词原形，group together 是固定搭配，指把论点归并到一起。" },
          { w: "extent", p: "n.", m: "程度；范围", why: "the ___ of that moral requirement 是 of 短语中心词，分歧的对象是要求的程度。" }
        ],
        dis: [
          { w: "casualty", p: "n.", m: "伤亡人员；受害者" },
          { w: "hierarchical", p: "adj.", m: "等级制的；分层的" },
          { w: "overt", p: "adj.", m: "公开的；明显的" },
          { w: "sceptically", p: "adv.", m: "怀疑地" },
          { w: "probe", p: "v./n.", m: "探查；调查" }
        ] },
    { id: "cet6-2023-06-2", real: "2023 年 6 月 · 第 2 套",
      title: "Insatiable Hunger", zh: "永不满足的饥饿",
      text: "Imagine sitting down to a big dinner: a massive steak, a large portion of fried potatoes, and cake for dessert. After eating so much, you should be too full to eat another bite. But some people experience a powerful urge to keep eating, even after [[1]] in a huge meal, a behavior that makes little sense, as most adults are well-versed in the dangers of obesity, which researchers have shown correlates with [[2]] health issues and is even linked to increased [[3]] risk. But some people still keep eating long after they should stop, a phenomenon Dr. Susan Thompson calls \"insatiable(永不满足的) hunger.\" It is characterized by two main [[4]]: not being satisfied by eating, and having a desire to stay sedentary(久坐不动的).\n\n" +
        "This is at [[5]] with how humans are biologically programmed. When there was a great deal of food available, ancient people would gorge on calories; this massive calorie intake was accompanied by an urge to get active. Humans were also programmed for something called \"compensation,\" which is the brain's [[6]] mechanism for preventing the accumulation of excess weight. With compensation, if you eat one large meal in the morning, you are naturally [[7]] to eat less for the rest of the day.\n\n" +
        "But recent studies show that 70% of American adults have lost the ability to naturally compensate for the calories they consume; worse [[8]], a significant number of them report [[9]] hunger halfway through an eating session, but, by the end of the meal, they feel the same or higher levels of hunger than when they sat down. Dr. Thompson argues that the main cause of this phenomenon is the modern diet, which is [[10]] of food high in sugar, carbohydrates and calories.",
        ans: [
          { w: "indulging", p: "v.", m: "纵情享用（indulge 的动名词）", why: "after ___ in 需要动名词，indulge in 指纵情大吃，与开头的大餐场景对应。" },
          { w: "innumerable", p: "adj.", m: "数不清的；无数的", why: "修饰 health issues，指肥胖牵连的健康问题多到数不清。" },
          { w: "mortality", p: "n.", m: "死亡率；死亡", why: "increased ___ risk 是固定搭配，指死亡风险升高，与 even 的递进语气相配。" },
          { w: "attributes", p: "n.", m: "特征；属性（attribute 的复数）", why: "two main ___ 后接冒号列两条，attributes 指两大特征。" },
          { w: "odds", p: "n.", m: "几率；（at odds with）相矛盾", why: "at odds with 是固定搭配，指与人类生物本能相悖。" },
          { w: "regulatory", p: "adj.", m: "调节的；调控的", why: "the brain's ___ mechanism 指大脑防止体重堆积的调节机制。" },
          { w: "inclined", p: "adj.", m: "倾向于……的", why: "be inclined to do 是固定搭配，指自然会少吃一些。" },
          { w: "still", p: "adv.", m: "更；still（worse still 更糟的是）", why: "worse still 是固定插入语，承接更严重的事实，far 只能前置成 far worse。" },
          { w: "diminishing", p: "v.", m: "正在减弱的（diminish 的现在分词）", why: "report ___ hunger 指报告饥饿感在进食中途正在减弱，与后文 but 转折对照。" },
          { w: "comprised", p: "v.", m: "由……组成（be comprised of）", why: "be ___ of 是固定结构，指现代饮食由高糖高碳水食物构成。" }
        ],
        dis: [
          { w: "conceded", p: "v.", m: "承认；让步（concede 的过去式）" },
          { w: "conservation", p: "n.", m: "保护；保存" },
          { w: "far", p: "adv.", m: "远；远远地" },
          { w: "plights", p: "n.", m: "困境（plight 的复数）" },
          { w: "unmatchable", p: "adj.", m: "无与伦比的" }
        ] },
    { id: "cet6-2023-06-3", real: "2023 年 6 月 · 第 3 套",
      title: "How Well Do You Know Yourself?", zh: "你到底有多了解自己",
      text: "You might not know yourself as well as you think. According to a new study, people are [[1]] accurate judges of only some of their behaviors. While most previous studies on how well people know themselves have been done on long-term personality traits, this new study [[2]] how well people understand how they are acting from one moment to the next. Researchers asked participants to wear audio recorders that automatically [[3]] every 9.5 minutes between 7 a.m. and 2 a.m. to record 30 seconds of audio. These participants were then emailed surveys four times a day asking them to [[4]] how outgoing, agreeable, or conscientious they were during a particular hour of the day. The study used data from 248 participants, all of whom answered questions about their behavior for two [[5]] weeks and wore the audio device for one of those weeks.\n\n" +
        "Six laboratory assistants rated each participant's audio clips to see how their observations compared with people's [[6]] of themselves. The six assistants were generally in agreement with one another about how the people they were observing acted. Further, participants' ratings of their own behaviors agreed with observers' for how outgoing and how conscientious they were being. But the agreement between participants and outside observers was much smaller for agreeableness. Some of this [[7]] could be because the observers used only audio clips, and thus could not read [[8]] like body language, but there are [[9]] other explanations, as people should be able to hear when a participant is being kind versus being rude. The weak agreement between how participants thought they were acting and what observers heard could be because people would rather [[10]] rude behavior.",
        ans: [
          { w: "relatively", p: "adv.", m: "相对地；比较地", why: "修饰 accurate，与 only some of their behaviors 的“只对一部分准”相配。" },
          { w: "probes", p: "v.", m: "探究；深入调查（probe 的三单形式）", why: "this new study ___ how... 指研究深入考察，与前句“过去研究只做长期人格”形成对比。" },
          { w: "activated", p: "v.", m: "启动；激活（activate 的过去式）", why: "录音设备 automatically ___ every 9.5 minutes，指自动启动录音。" },
          { w: "recall", p: "v.", m: "回忆；回想", why: "asking them to ___ how outgoing... 指请参与者回想某个小时的表现。" },
          { w: "consecutive", p: "adj.", m: "连续的；接连的", why: "two ___ weeks 指连续两周，下文“其中一周戴设备”说明时段是连续的。" },
          { w: "assessment", p: "n.", m: "评估；评价", why: "people's ___ of themselves 指参与者的自评，与前面 observations 形成他评对自评。" },
          { w: "discrepancy", p: "n.", m: "差异；不一致", why: "this ___ 回指上句自评与他评在 agreeableness 上的分歧。" },
          { w: "cues", p: "n.", m: "线索；提示（cue 的复数）", why: "read ___ like body language 指读取肢体语言这类线索。" },
          { w: "probably", p: "adv.", m: "很可能；大概", why: "there are ___ other explanations，用推测语气承接前句 could be。" },
          { w: "deny", p: "v.", m: "否认；拒绝承认", why: "would rather ___ rude behavior，指人们宁可否认自己粗鲁。" }
        ],
        dis: [
          { w: "articulates", p: "v.", m: "清晰表达（articulate 的三单形式）" },
          { w: "random", p: "adj.", m: "随机的" },
          { w: "saturated", p: "adj.", m: "饱和的；浸透的" },
          { w: "symptoms", p: "n.", m: "症状（symptom 的复数）" },
          { w: "terminate", p: "v.", m: "终止；结束" }
        ] },
    { id: "cet6-2023-12-2", real: "2023 年 12 月 · 第 2 套",
      title: "Facts vs Possibilities in the Brain", zh: "大脑眼里的事实与可能",
      text: "Our brains respond to language expressing facts differently than they do to words conveying possibility, scientists at New York University have recently found. Their work offers new insights into the impact word choice has on how we [[1]] between statements expressing what is real versus what is merely possible. The researchers assert their findings are important because we are presented with false information all the time. Some of this is [[2]], as is the case with deceptive advertisements, but the problem is [[3]] by individuals who believe they are sharing correct information. Thus, it is more important than ever to separate the factual from the possible or merely [[4]] in how we communicate. This is especially true as the study makes clear that information presented as fact [[5]] special responses in our brains, which are distinct from when we process the same content with clear indicators of [[6]].\n\n" +
        "In their new study, the scientists intended to [[7]] how the brain computes possibilities as expressed by words such as \"may,\" \"might,\" and \"if.\" The researchers compared brain responses to statements expressing factual [[8]] and those expressing possibility. \"There is a monster under my bed\" exemplifies a factual statement. \"I will stay home,\" is also factual. This is opposed to statements that express possibility, like \"There might be a monster under my bed,\" or \"If it rains, I will stay home.\" The results of the study showed that factual language [[9]] a rapid increase in brain activity, with the brain responding more powerfully and showing more engagement with factual phrases compared to those communicating possibility. Thus, facts rule when it comes to the brain. Brain regions involved in processing [[10]] rapidly distinguish facts from possibilities. Further, these regions respond in a much more robust fashion to factual statements.",
        ans: [
          { w: "differentiate", p: "v.", m: "区分；辨别", why: "differentiate between A and B 是固定搭配，指在真实与可能之间作区分。" },
          { w: "deliberate", p: "adj.", m: "蓄意的；故意的", why: "is ___ 作表语，与 deceptive advertisements 同向，指有意造假。" },
          { w: "aggravated", p: "v.", m: "加剧；使恶化（aggravate 的过去分词）", why: "be ___ by 被动结构，指自以为在分享正确信息的人让问题更严重。" },
          { w: "speculative", p: "adj.", m: "推测的；猜测性的", why: "与 possible 并列，or merely ___ 把“可能”进一步弱化为“纯属推测”。" },
          { w: "evokes", p: "v.", m: "引起；唤起（evoke 的三单形式）", why: "主语 information 为单数、句子为一般现在时，evoke responses 是固定搭配。" },
          { w: "uncertainty", p: "n.", m: "不确定性", why: "indicators of ___ 与 fact 对照，指带有不确定标记的表达。" },
          { w: "ascertain", p: "v.", m: "查明；确定", why: "intended to ___ how the brain computes，指研究想弄清楚大脑如何运算可能性。" },
          { w: "scenarios", p: "n.", m: "情景；设想（scenario 的复数）", why: "factual ___ 与 statements expressing possibility 对照，指事实性情景陈述。" },
          { w: "activated", p: "v.", m: "激活；引起（activate 的过去式）", why: "主句 showed 为过去时，从句用 activated，指事实性语言引发脑活动激增。" },
          { w: "discourse", p: "n.", m: "话语；论述", why: "processing ___ 指参与话语加工的脑区，收束全文“语言加工”这条线。" }
        ],
        dis: [
          { w: "inhibit", p: "v.", m: "抑制；阻止" },
          { w: "manuscript", p: "n.", m: "手稿；原稿" },
          { w: "marvels", p: "n.", m: "奇迹（marvel 的复数）" },
          { w: "remnants", p: "n.", m: "残余物（remnant 的复数）" },
          { w: "unanimous", p: "adj.", m: "一致同意的" }
        ] },
    { id: "cet6-2023-12-3", real: "2023 年 12 月 · 第 3 套",
      title: "Cities Built for Walking", zh: "为步行而建的城市",
      text: "Modern U.S. cities were designed to make exercise unnecessary. Cars and elevators once symbolized urban areas as machines for more efficient living. Now it is clear that these improvements provide great benefits but also [[1]] health costs. Recent studies show that urban [[2]] encourages more driving and is associated with heavier weight. This [[3]] suggests that the layout and design of cities can hinder or promote healthier lifestyle choices and it is [[4]] that urban planners bear this in mind.\n\n" +
        "Unfortunately, urban planning still centers in large part on solving the problems of the past. Of course cities still need to [[5]] standard public health practices, such as separating toxic facilities from homes and restricting heavy truck traffic through [[6]] residential areas. But it's also important to create healthier cities—and the discussion is already underway. More and more city planners are paying increasing attention to encouraging physical activity by making it easier and safer for people to recreate, walk, bike and take public transportation. Many studies of [[7]] show that people live the longest in environments where physical activity is part of everyday life.\n\n" +
        "Providing more walkable spaces, better protected bike lanes and more [[8]] spaces are important steps. But even smaller changes can be effective.\n\n" +
        "Cities can close off streets on weekends to encourage communities to get out and walk. They also can provide more seating in public places, so that less-fit residents can rest during their journeys. Using public spaces in cities as places where people can exercise promotes [[9]], rather than allowing physical activity to become restricted to private gyms with often-expensive monthly fees that [[10]] less wealthy people from joining.",
        ans: [
          { w: "impose", p: "v.", m: "强加；招致（成本、负担）", why: "impose costs 是固定搭配，but also ___ health costs 与 provide benefits 形成转折并列。" },
          { w: "sprawl", p: "n.", m: "（城市的）无序扩张", why: "urban sprawl 是城市规划术语，指城市摊大饼式扩张，正解释“更多开车、体重更重”。" },
          { w: "correlation", p: "n.", m: "相关性；关联", why: "This ___ suggests 回指上一句揭示的相关关系。" },
          { w: "imperative", p: "adj.", m: "至关重要的；势在必行的", why: "it is ___ that 句型，且从句用原形 bear，正合 imperative 引导的虚拟语气。" },
          { w: "foster", p: "v.", m: "促进；推行；培育", why: "need to ___ standard public health practices 指城市仍需推行标准公共卫生做法。" },
          { w: "dense", p: "adj.", m: "密集的；稠密的", why: "___ residential areas 指人口稠密的住宅区，限制重卡穿行才有意义。" },
          { w: "longevity", p: "n.", m: "长寿；寿命", why: "studies of ___ 与后文 people live the longest 直接呼应。" },
          { w: "recreational", p: "adj.", m: "娱乐的；休闲的", why: "more ___ spaces 与 walkable spaces、bike lanes 并列，指休闲活动空间。" },
          { w: "equity", p: "n.", m: "公平；公正", why: "promotes ___ 与 rather than 后“昂贵健身房把穷人挡在门外”形成正反对照。" },
          { w: "deter", p: "v.", m: "阻止；使打消念头", why: "deter sb. from doing 是固定搭配，指高月费让不富裕的人不敢加入。" }
        ],
        dis: [
          { w: "irrespective", p: "adj.", m: "不考虑的；无关的（常与 of 连用）" },
          { w: "navigate", p: "v.", m: "导航；穿行" },
          { w: "rotten", p: "adj.", m: "腐烂的；糟糕的" },
          { w: "vibrate", p: "v.", m: "振动；颤动" },
          { w: "vicinity", p: "n.", m: "附近；邻近地区" }
        ] },
  ];

  var CR = null;

  /* 六级选词填空（Banked Cloze）：一篇短文、10 个空、词库 15 个词、一词只能用一次，
     填满了一起判。干扰项优先挑同词性的 —— 语法上都塞得进，
     只能靠上下文语义线索挑，跟六级一个路子。 */
  function ctxWordPool() {
    var seen = {}, out = [];
    CONTEXT_ITEMS.forEach(function (x) {
      if (!seen[x.w]) { seen[x.w] = 1; out.push(x); }
    });
    return out;
  }
  /* 语境房按队列出题：26 套先轮一遍再重来，不会连着碰上同一篇。
     队列存在存档里，关掉页面明天再来也接着往下轮。 */
  function ctxNextPaper() {
    var ids = PASSAGES.map(function (x) { return x.id; });
    var q = (store.ctxQueue || []).filter(function (id) { return ids.indexOf(id) >= 0; });
    if (!q.length) {
      q = ids.slice();
      if (store.ctxLast && q.length > 1) {
        var at = q.indexOf(store.ctxLast);
        if (at >= 0) { q.splice(at, 1); q.push(store.ctxLast); }
      }
      q = shuffle(q);
    }
    var id = q.shift();
    store.ctxQueue = q;
    store.ctxLast = id;
    save();
    for (var i = 0; i < PASSAGES.length; i++) if (PASSAGES[i].id === id) return PASSAGES[i];
    return PASSAGES[0];
  }
  function startContextRoom() {
    var p = ctxNextPaper();
    var used = {}, bank = [];
    p.ans.forEach(function (a) { used[a.w] = 1; bank.push(a); });
    /* 每篇自带 5 个干扰项，和答案词性搭配相近，合起来正好是六级那种 A–O 十五选十 */
    (p.dis || []).forEach(function (d) {
      if (bank.length >= 15 || used[d.w]) return;
      used[d.w] = 1; bank.push(d);
    });
    var pool = ctxWordPool().filter(function (x) { return !used[x.w]; });
    p.ans.forEach(function (a) {
      if (bank.length >= 15) return;
      for (var i = 0; i < pool.length; i++) {
        if (!used[pool[i].w] && (pool[i].p || "?") === (a.p || "?")) {
          used[pool[i].w] = 1; bank.push(pool[i]); return;
        }
      }
    });
    for (var i = 0; i < pool.length && bank.length < 15; i++) {
      if (used[pool[i].w]) continue;
      used[pool[i].w] = 1;
      bank.push(pool[i]);
    }
    /* 这篇自己的 15 个词都带着词性和释义，正文点词、收词、错词本都靠它，
       真题里的词哪怕不在 1037 词库，也能显示「n. · 困境」这种完整释义 */
    var info = {};
    bank.forEach(function (b) { if (b && b.w) info[b.w] = { w: b.w, p: b.p || "", m: b.m || "" }; });
    CR = {
      p: p, info: info, items: p.ans, bank: shuffle(bank.slice()), rows: [], slots: {},
      sel: null, submitted: false, right: 0, t0: performance.now()
    };
    show("s-context");
    paintContextRoom();
  }

  /* 语境房点词：太短或纯功能词不收，免得「the」也进错题本 */
  var CTX_STOP = {};
  "the a an and or but if so as at by for from in into of on onto out over per to up via with without within about above across after against along among around before behind below beneath beside between beyond down during except inside near off past since than that though through throughout till toward under until upon while who whom whose which what when where why how all any both each either few many more most much neither no nor not only own same some such every other another any each".split(" ").forEach(function (x) { CTX_STOP[x] = 1; });
  "am is are was were be been being do does did doing have has had having will would shall should can could may might must ought to be this these those there here their theirs him his her hers its it we us our ours you your yours he she they them I me my mine one ones also just very too then thus hence yet still even ever never always often sometimes already again once both".split(" ").forEach(function (x) { CTX_STOP[x] = 1; });  /* 整篇正文按词切：词库里的词包成可点的小块，其它词保持原样 */
  function appendCtxWords(p, text) {
    var re = /[A-Za-z][A-Za-z'-]*/g, last = 0, m;
    while ((m = re.exec(text))) {
      if (m.index > last) p.appendChild(document.createTextNode(text.slice(last, m.index)));
      var raw = m[0], low = raw.toLowerCase();
      /* 冠词、介词、be 动词这些点了也没意义，跳过；剩下的全文都能点：
         词库里的词按原词收，词库外的按「生词」收（复习里用听写练） */
      if (low.length <= 2 || CTX_STOP[low]) { p.appendChild(document.createTextNode(raw)); last = m.index + raw.length; continue; }
      var sp = document.createElement("span");
      sp.className = "ctx-word" + (wordBooked(low) ? " is-booked" : "") + (deckHas(low) ? "" : " is-new");
      sp.dataset.w = low;
      sp.textContent = raw;
      p.appendChild(sp);
      last = m.index + raw.length;
    }
    if (last < text.length) p.appendChild(document.createTextNode(text.slice(last)));
  }

  function wordBooked(w) {
    var c = store.cards[w];
    return !!(c && (c.lapses | 0) > 0);
  }

  /* 点正文里的词先摊开释义，想收再收 —— 顺手念一遍，认词认发音一起过 */
  var ctxSheetWord = null;
  function ctxWordInfo(w) {
    /* 先看这篇自己的词库（真题词也带释义），再落到 1037 词表 */
    if (CR && CR.info && CR.info[w]) return CR.info[w];
    for (var i = 0; i < WORDS.length; i++) if (WORDS[i].w === w) return WORDS[i];
    return null;
  }
  function markCtxBooked(w) {
    var all = document.querySelectorAll('#ctxPassage .ctx-word[data-w="' + w + '"]');
    for (var i = 0; i < all.length; i++) all[i].classList.add("is-booked");
  }
  function closeCtxSheet() {
    var host = document.getElementById("s-context");
    var sh = host && host.querySelector(".ctx-sheet");
    if (sh) sh.classList.remove("is-on");
    ctxSheetWord = null;
  }
  function onCtxWordTap(node) {
    if (!node.dataset.w) return;
    openCtxSheet(node.dataset.w);
  }
  function openCtxSheet(w) {
    var host = document.getElementById("s-context");
    if (!host) return;
    var sh = host.querySelector(".ctx-sheet");
    if (!sh) {
      sh = document.createElement("div");
      sh.className = "ctx-sheet";
      sh.innerHTML = '<div class="cs-box" role="dialog" aria-label="词语释义">' +
        '<b class="cs-w"></b><span class="cs-p"></span><p class="cs-m"></p>' +
        '<div class="cs-actions"><button type="button" class="cs-add">＋ 收进错题本</button>' +
        '<button type="button" class="cs-close">关闭</button></div></div>';
      host.appendChild(sh);
      /* 点空白处关掉，跟手机上的小卡片一致 */
      sh.addEventListener("click", function (ev) { if (ev.target === sh) closeCtxSheet(); });
      sh.querySelector(".cs-close").addEventListener("click", function (ev) {
        ev.stopPropagation(); closeCtxSheet();
      });
      sh.querySelector(".cs-add").addEventListener("click", function (ev) {
        ev.stopPropagation();
        var word = ctxSheetWord;
        if (!word) return;
        if (!bookAddWord(word, true, ctxWordInfo(word))) { ctxToast("「" + word + "」收不了"); return; }
        markCtxBooked(word);
        sfx.hit();
        ctxToast("「" + word + "」已收进错题本");
        closeCtxSheet();
      });
    }
    ctxSheetWord = w;
    var info = ctxWordInfo(w);
    var card = store.cards[w];
    var booked = !!(card && (card.lapses | 0) > 0);
    sh.querySelector(".cs-w").textContent = w;
    sh.querySelector(".cs-p").textContent = info && info.p ? info.p : "";
    sh.querySelector(".cs-m").textContent = info && info.m
      ? info.m
      : "词库里没有这个词 · 收进去按生词练：先听发音，再把拼写打出来";
    var add = sh.querySelector(".cs-add");
    add.disabled = booked;
    add.textContent = booked ? "已在错题本" : "＋ 收进错题本";
    sh.classList.add("is-on");
    if (rvAudioOk()) { hushSpeak(0); speak(w, true); }
  }

  /* 语境房里的一行小提示，2 秒后自己淡掉 */
  var ctxToastTimer = null;
  function ctxToast(msg) {
    var host = document.getElementById("s-context");
    if (!host) return;
    var t = host.querySelector(".ctx-toast");
    if (!t) { t = document.createElement("div"); t.className = "ctx-toast"; host.appendChild(t); }
    t.textContent = msg;
    t.classList.add("is-on");
    if (ctxToastTimer) clearTimeout(ctxToastTimer);
    ctxToastTimer = setTimeout(function () { t.classList.remove("is-on"); }, 2000);
  }

  function paintContextRoom() {
    var room = CR;
    var passage = $("ctxPassage");
    passage.innerHTML = "";
    room.rows = [];
    /* 整篇按段落铺开，[[n]] 就地换成第 n 个空；空是行内的，读句子不会断 */
    String(room.p.text).split(/\n\n+/).forEach(function (para) {
      var p = document.createElement("p");
      p.className = "ctx-para";
      var bits = para.split(/\[\[(\d{1,2})\]\]/);
      bits.forEach(function (chunk, i) {
        if (i % 2 === 1) {
          var k = parseInt(chunk, 10) - 1;
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "ctx-slot";
          btn.dataset.i = String(k);
          btn.setAttribute("aria-label", "第 " + (k + 1) + " 空");
          /* 真题按卷面编号 26–35，模拟题按 1–10；空里只留编号，不加问号，跟卷面一致 */
          btn.innerHTML = '<i class="ctx-slot-n">' + (room.p.real ? 26 + k : k + 1) + "</i><em></em>";
          (function (kk) { tapBind(btn, function () { onSlotTap(kk); }); })(k);
          p.appendChild(btn);
        } else if (chunk) {
          appendCtxWords(p, chunk);
        }
      });
      passage.appendChild(p);
      room.rows.push(p);
    });
    /* 正文里凡是词库里的词都能点一下收进错题本；正文重画不影响这条委托 */
    if (!passage.dataset.wordTap) {
      passage.dataset.wordTap = "1";
      passage.addEventListener("click", function (ev) {
        var t = ev.target;
        while (t && t.nodeType === 1 && t !== passage) {
          if (t.classList.contains("ctx-word")) { onCtxWordTap(t); return; }
          t = t.parentNode;
        }
      });
    }
    var titleEl = document.querySelector("#s-context .reward-title");
    if (titleEl) titleEl.textContent = "读完这一篇，把 " + room.items.length + " 个空填上";
    $("ctxKicker").textContent = room.p.real ? "真题 · " + room.p.real : "模拟题 · 整篇 " + room.items.length + " 空";
    $("ctxSub").textContent = (room.p.real ? "「真题 " + room.p.real + "」" : "「") + room.p.title + "」" + (room.p.zh ? "（" + room.p.zh + "）" : "") +
      (room.p.real ? " · 六级 Part III Section A 原文，题干一字未改，只把十个下划线换成空格。" : "") +
      " A–O 一共 " + room.bank.length +
      " 个词，文中 " + room.items.length + " 个空，每个词只能用一次。先点词，再点空；点错了再点一下空就撤回来。正文里任何词点一下都能看释义，想收就收进错题本。";
    $("ctxBankN").textContent = String(room.bank.length);
    $("ctxExplain").hidden = true;
    $("ctxExplain").innerHTML = "";
    $("btnCtxNext").hidden = true;
    $("btnCtxSubmit").hidden = false;
    paintCtxBank();
    paintCtxBar();
  }

  /* 词库：已经填进某个空的词变暗并在角上标空号，一眼知道还剩哪些没用 */
  function paintCtxBank() {
    var room = CR;
    var box = $("ctxBank");
    box.innerHTML = "";
    room.bank.forEach(function (w) {
      var at = -1;
      for (var k in room.slots) if (room.slots[k] === w.w) at = +k;
      var b = document.createElement("button");
      b.type = "button";
      b.className = "ctx-chip" + (at >= 0 ? " is-used" : "") + (room.sel === w.w ? " is-sel" : "");
      var html = '<i class="ctx-chip-l">' + String.fromCharCode(65 + room.bank.indexOf(w)) + "</i><b>" + escapeHtml(w.w) + "</b>";
      if (at >= 0) html += '<i class="ctx-chip-at">' + (at + 1) + "</i>";
      if (room.submitted && at < 0) html += '<i class="ctx-chip-m">' + escapeHtml(w.m || "") + "</i>";
      b.innerHTML = html;
      if (room.submitted) {
        if (at >= 0) {
          b.disabled = true;
        } else {
          /* 交卷后没被用掉的词：点一下就能收进错题本，已经在本子上的标出来 */
          var booked = wordBooked(w.w);
          b.classList.add("is-pick");
          b.classList.toggle("is-booked", booked);
          var tag = document.createElement("i");
          tag.className = "ctx-chip-add";
          tag.textContent = booked ? "已在错题本" : "＋ 收进错题本";
          b.appendChild(tag);
          (function (ww, node, tip) {
            tapBind(node, function () {
              if (node.classList.contains("is-booked")) return;
              if (!bookAddWord(ww, true, { p: w.p, m: w.m })) { ctxToast("「" + ww + "」收不了"); return; }
              node.classList.add("is-booked");
              tip.textContent = "已在错题本";
              sfx.hit();
              ctxToast("「" + ww + "」已收进错题本");
            });
          })(w.w, b, tag);
        }
      } else tapBind(b, function () { pickCtxWord(w.w); });
      box.appendChild(b);
    });
  }

  function paintCtxBar() {
    var room = CR;
    var n = Object.keys(room.slots).length, total = room.items.length;
    $("ctxCount").textContent = n + "/" + total;
    var btn = $("btnCtxSubmit");
    if (!btn) return;
    btn.disabled = n < total;
    btn.querySelector("span").textContent = n < total ? "还差 " + (total - n) + " 个空" : "交卷 · 看对几个";
    /* 手机上一屏放不下 15 个词，填满最后一个空时把交卷按钮带到眼前 */
    if (n >= total && !room.submitted && btn.scrollIntoView) {
      btn.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }

  function pickCtxWord(w) {
    if (!CR || CR.submitted) return;
    CR.sel = CR.sel === w ? null : w;
    paintCtxBank();
  }

  function fillCtxSlot(k, w) {
    var s = document.querySelector('.ctx-slot[data-i="' + k + '"]');
    if (!s) return;
    s.classList.toggle("is-filled", !!w);
    s.querySelector("em").textContent = w || "?";
  }

  function onSlotTap(k) {
    if (!CR || CR.submitted) return;
    if (CR.sel) {
      var w = CR.sel;
      /* 一词只能进一个空：这个词如果在别的空里，先把那个空腾出来 */
      for (var j in CR.slots) {
        if (CR.slots[j] === w && +j !== k) {
          delete CR.slots[j];
          fillCtxSlot(+j, null);
        }
      }
      CR.slots[k] = w;
      CR.sel = null;
      fillCtxSlot(k, w);
    } else if (CR.slots[k]) {
      delete CR.slots[k];
      fillCtxSlot(k, null);
    } else {
      return;
    }
    paintCtxBank();
    paintCtxBar();
  }

  function submitCtx() {
    var room = CR;
    if (!room || room.submitted) return;
    if (Object.keys(room.slots).length < room.items.length) return;
    room.submitted = true;
    var right = 0, list = [];
    room.items.forEach(function (it, k) {
      var got = room.slots[k] || "";
      var ok = got === it.w;
      if (ok) { right++; gainGold(5); sfx.win(); } else sfx.err();
      /* 真题答案词多半不在 1037 词库里：先把它的词性和释义记到卡上，
         错词本才显示得出中文，复习也能走「看中文拼写」而不是只靠听写 */
      if (!deckHas(it.w)) {
        var wc = store.cards[it.w] || (store.cards[it.w] = { master: 0, seen: 0, due: 0, last: 0 });
        wc.custom = 1;
        if (it.m) { wc.m = it.m; wc.p = it.p || ""; }
      }
      review(it.w, ok);
      var slot = document.querySelector('.ctx-slot[data-i="' + k + '"]');
      if (slot) {
        slot.classList.add(ok ? "is-ok" : "is-bad", "is-locked");
        slot.querySelector("em").textContent = ok ? it.w : (got || "?");
      }
      /* 空在句子里是行内的，答案和线索没法挂在空下面（会把一句话撑断），
         所以统一收到文章底部：第几个空、对不对、正确答案、线索。 */
      /* 交卷后每个词都能单独收进错题本：错词本只归档，不从本子上删。
         已经在本子上的直接标「已在」，省得重复点。 */
      var inBook = !!(store.cards[it.w] && store.cards[it.w].lapses);
      list.push('<div class="ctx-tip ' + (ok ? "is-ok" : "is-bad") + '">' +
        '<p class="ctx-answer"><span class="ctx-no">' + (room.p.real ? 26 + k : k + 1) + " · " + String.fromCharCode(65 + room.bank.indexOf(it)) + "</span>" +
        (ok ? "对 · " : "<s>" + escapeHtml(got) + "</s> → ") +
        "<b>" + escapeHtml(it.w) + "</b> <i>" +
        escapeHtml((it.p ? it.p + " " : "") + (it.m || "")) + "</i></p>" +
        '<p class="ctx-why">' + escapeHtml(it.why) + "</p>" +
        '<button type="button" class="ctx-add' + (inBook ? " is-on" : "") + '" data-w="' +
        escapeHtml(it.w) + '">' + (inBook ? "已在错题本" : "＋ 收进错题本") + "</button></div>");
    });
    room.right = right;
    paintCtxBank();
    $("btnCtxSubmit").hidden = true;
    var ex = $("ctxExplain");
    ex.hidden = false;
    ex.innerHTML = "交卷 · 对了 <b>" + right + "</b> / " + room.items.length +
      (RUN.mode === "free" ? "（自由练习不计金币）" : "，+" + (right * 5) + " 金币") +
      "。答案、词义和线索都在下面，没用的词也标了意思。" +
      '<div class="ctx-anslist">' + list.join("") + "</div>";
    /* 解析里那排「收进错题本」：点一下加一笔漏词，本子上立刻能看到 */
    Array.prototype.forEach.call(ex.querySelectorAll(".ctx-add"), function (b) {
      b.addEventListener("click", function () {
        if (b.classList.contains("is-on")) return;
        if (!bookAddWord(b.dataset.w, true, ctxWordInfo(b.dataset.w))) return;
        b.classList.add("is-on");
        b.textContent = "已在错题本";
        sfx.hit();
      });
    });
    var nx = $("btnCtxNext");
    nx.hidden = false;
    nx.querySelector("span").textContent = "收房回地图";
  }

  /* 手动收词：只加一笔漏词记录，不动熟练度、不排复习间隔，也不从本子上删 */
  /* 手动收词：只加一笔漏词记录，不动熟练度、不排复习间隔，也不从本子上删。
     allowNew 为真时，词库外的词也能收——按「生词」记着，复习里用听写练。 */
  function bookAddWord(w, allowNew, info) {
    if (!w) return false;
    var inDeck = deckHas(w);
    if (!inDeck && !allowNew) return false;
    var c = store.cards[w] || (store.cards[w] = { master: 0, seen: 0, due: 0, last: 0 });
    if (!inDeck) {
      c.custom = 1;
      /* 真题词库里带着词性和释义，收进来就记在卡上：错词本能显示中文、复习能看中文拼写，
         不用一律退回「生词听写」 */
      if (info && info.m) { c.m = info.m; c.p = info.p || ""; }
    }
    c.lapses = (c.lapses | 0) + 1;
    c.last = Date.now();
    save();
    bookCountSync();
    return true;
  }

  function nextContext() {
    if (!CR) return;
    if (!CR.submitted) return;
    var right = CR.right, total = CR.items.length;
    CR = null;
    finishSideRoom(RUN.mode === "free"
      ? "选词填空 " + right + "/" + total + " · 自由练习不计金"
      : "选词填空 " + right + "/" + total + " · 奖励 " + (10 + right * 5) + " 金",
      150, 10 + right * 5);
  }

  /* 先不做也能走：房间不算清掉，节点还是「下一站」，随时能再进来；
     不看答案、不发金币，也不记漏词。 */
  function exitContext() {
    if (!CR) return;
    CR = null;
    if (!RUN.dg) { show("s-home"); return; }
    renderMap();
    mapFlash("语境房先放着 · 回地图，随时能再进来");
  }

  function roomWon() {
    var dg = RUN.dg;
    RUN.curse = null;
    G.curse = null;
    var nd = dg.pendingNode;
    dg.roomsDone++;
    if (nd) nd.visited = true;

    /* 巢房收尾：把这一间的实测数记下来 —— 首枚孵化前敲了几下、房间总时长、
       多孵了几只。调参和回归都按这三个数说话，不靠手感。 */
    if (G.nest) {
      G.nest.totalMs = Math.round(performance.now() - G.nest.startedAt);
      G.nestRoomReport = {
        inputsAtFirst: G.nest.inputsAtFirst,
        hatched: G.nest.hatched,
        broke: G.nest.broke,
        eggsLeft: G.nest.eggs,
        totalMs: G.nest.totalMs,
        spawns: G.nest.spawns,
        canceled: G.nest.canceled,
        firstHatchMs: G.nest.firstHatchAt ? Math.round(G.nest.firstHatchAt - G.nest.startedAt) : 0,
        eggsOutMs: G.nest.eggsOutAt ? Math.round(G.nest.eggsOutAt - G.nest.startedAt) : 0,
        tailBlockMs: G.nest.tailBlockAt ? Math.round(G.nest.tailBlockAt - G.nest.startedAt) : 0,
        room: dg.lastType || ""
      };
    }

    if (nd && nd.type === "guard") { levelClear(); return; }

    G.running = false;
    cancelAnimationFrame(G.raf);

    var scoreBefore = RUN.score;
    var goldBefore = RUN.gold;

    if (dg.lastType === "elite") RUN.score += 200;
    if (dg.lastType === "trial") RUN.score += 300;
    if (dg.lastType === "form") RUN.score += 150;

    /* 借债：每过一个房间还一笔 */
    if (hasRelic("debt")) RUN.gold = Math.max(0, RUN.gold - 6);

    var deeper = false;
    if (dg.endless) {
      dg.depth++;
      if (hasBoon("tithe")) gainGold(15);
      if (nd && nd.f === dg.map.total - 1) {
        withMapSeed(function () { buildMap(dg, 5); });
        deeper = true;
      }
    } else {
      gainGold(2);
    }

    /* 刚打完的节点在地图上扩散一圈光 */
    dg.justId = deeper ? null : (nd ? nd.id : null);

    sfx.win();
    renderMap(deeper ? "更深一层" : undefined);

    var bits = [];
    var ds = RUN.score - scoreBefore;
    var dgold = RUN.gold - goldBefore;
    if (ds > 0) bits.push("+" + ds + " 分");
    if (dgold > 0) bits.push("+" + dgold + " 金");
    if (dgold < 0) bits.push(dgold + " 金");
    mapFlash((deeper ? "下潜到第 " + (dg.depth + 1) + " 层" : "房间清空") +
      (bits.length ? " · " + bits.join(" · ") : ""));

    checkAchievements({ survived: true, clean: RUN.leaked === 0 });

    var jid = dg.justId;
    if (jid) setTimeout(function () { if (dg.justId === jid) dg.justId = null; }, 900);

    /* 每下潜 5 层开一次工坊 */
    if (dg.endless && dg.depth > 0 && dg.depth % 5 === 0) {
      setTimeout(function () {
        if (RUN.active && RUN.mode === "endless" && RUN.dg === dg) showBoon();
      }, 420);
    }
  }

  /* ---------------- 孵化巢 ----------------
     4 枚蛋，每枚到点就孵出一只新词。打死一个词会踩碎一枚蛋（+2 金），
     所以「手快」本身就是奖励：踩碎的越多，房间越短、越干净；
     拖久了，孵出来的词得陪你到最后。

     蛋数为什么是 4（实测定下来的）：
       巢房的初始词就是 4 个（WORDS_PER_ROOM），而踩蛋要拿命换——打死一个词才碎一枚。
       三种输入节奏各跑一遍（1.6 / 4 / 7.5 字每秒）：蛋只有 3 枚时，正常和快的玩家
       都在 7 秒内把 3 枚踩光，计时器一次都没响，巢房等于白送 6 金；
       蛋数对齐到 4 之后，8 秒内一般只来得及踩 3 枚，一定会孵出一只，
       快的玩家多打一只、房间 12 秒收尾，慢的玩家会连孵两只但仍不掉血。

     计时口径（这一版改的）：
       · 第一枚不再从「进房」起算，而是从「第一个可操作的词出现」起算 —
         进房到出词之间那几百毫秒是过场，算进倒计时等于白扣时间。
       · 第一枚 8 秒、之后每枚 6 秒，作为试玩起点；面板上给出剩余秒数。
       · 暂停、切后台、首次教学提示期间同步停表（shiftDeadlines 平移）。 */
  var NEST_EGGS = 4;
  var NEST_FIRST = 8000;
  var NEST_GAP = 6000;

  /* 调参用：只在 ?debug=1 的自动化里改这三个数，下一间巢房立刻按新值跑。
     线上没有入口，默认值就是上面这三个。 */
  function tuneNest(o) {
    if (o) {
      if (o.eggs) NEST_EGGS = o.eggs;
      if (o.first) NEST_FIRST = o.first;
      if (o.gap) NEST_GAP = o.gap;
    }
    return { eggs: NEST_EGGS, first: NEST_FIRST, gap: NEST_GAP };
  }

  function beginNest() {
    G.nest = {
      eggs: NEST_EGGS,
      nextAt: 0,             /* 0 = 还没开始计时，等第一只词 */
      armed: false,
      armedAt: 0,
      startedAt: performance.now(),
      broke: 0,
      hatched: 0,
      inputsAtFirst: 0,
      totalMs: 0,
      /* h 版：巢尾收束的实测数（取消了几个未启动刷新、一共刷出几个词、蛋清空的时刻） */
      canceled: 0,
      spawns: 0,
      firstHatchAt: 0,
      lastHatchAt: 0,
      eggsOutAt: 0,
      tailBlockAt: 0
    };
    paintNest("打掉一个词踩碎一枚蛋");
    nestIntro();
  }

  /* 第一次进巢房给一次教学：讲清「蛋在倒计时、打掉词能踩碎」。
     教学期间战斗真的停着，恢复时把停掉的这段补回所有 deadline。 */
  function nestIntro() {
    var box = $("nestIntro");
    if (!box || store.nestIntro) return;
    store.nestIntro = 1;
    save();
    pauseBattle();
    var t0 = performance.now();
    box.hidden = false;
    var done = false;
    var close = function () {
      if (done) return;
      done = true;
      box.hidden = true;
      box.removeEventListener("click", close);
      shiftDeadlines(performance.now() - t0);
      resumeBattle();
    };
    setTimeout(function () { if (!done) box.addEventListener("click", close); }, 240);
    setTimeout(close, 2600);
  }

  function paintNest(msg) {
    var chip = $("nestChip");
    if (!G.nest) { if (chip) chip.remove(); return; }
    if (!chip) {
      chip = document.createElement("div");
      chip.id = "nestChip";
      chip.className = "nest-chip";
      chip.setAttribute("role", "status");
      field.appendChild(chip);
    }
    var eggs = "", n = G.nest.eggs, i;
    for (i = 0; i < n; i++) eggs += '<i class="egg"></i>';
    for (i = n; i < NEST_EGGS; i++) eggs += '<i class="egg off"></i>';
    chip.innerHTML =
      '<span class="nest-tt">孵化巢</span>' +
      '<span class="nest-eggs">' + eggs + '</span>' +
      '<span class="nest-next"></span>' +
      '<span class="nest-hint">打掉一个词踩碎一枚蛋</span>' +
      '<span class="nest-msg"></span>';
    chip.querySelector(".nest-msg").textContent = msg || "";
    G.nest.msgAt = msg ? performance.now() : 0;
    paintNestTick(performance.now());
    chip.classList.remove("pop");
    void chip.offsetWidth;
    chip.classList.add("pop");
  }

  /* 剩余时间每帧刷一次（只改文本，不重建 DOM）。
     还没出词时明确写「等第一只词」——别让人以为计时坏了。 */
  function paintNestTick(t) {
    var n = G.nest;
    if (!n) return;
    var chip = $("nestChip");
    if (!chip) return;
    var el = chip.querySelector(".nest-next");
    if (!el) return;
    var txt;
    if (n.eggs <= 0) txt = "蛋碎光了 · 清掉剩下的词";
    else if (!n.armed) txt = "等第一只词出现";
    else txt = "下一枚 " + Math.max(0, (n.nextAt - t) / 1000).toFixed(1) + "s";
    if (el.textContent !== txt) el.textContent = txt;
    /* 事件提示（「踩碎 2 枚」「首枚 8 秒后孵出」）只留 2.2 秒，
       免得倒计时旁边一直挂着旧消息，看着像同一条 */
    var msgEl = chip.querySelector(".nest-msg");
    if (msgEl && msgEl.textContent && n.msgAt && t - n.msgAt > 2200) {
      msgEl.textContent = "";
      n.msgAt = 0;
    }
    chip.classList.toggle("is-urgent", n.armed && n.eggs > 0 && (n.nextAt - t) < 2000);
  }

  function crackNest(e) {
    if (!G.nest || G.nest.eggs <= 0) return;
    G.nest.eggs--;
    G.nest.broke++;
    if (G.nest.eggs === 0 && !G.nest.eggsOutAt) G.nest.eggsOutAt = performance.now();
    gainGold(2);
    floatText(e, "蛋碎 +2 金", "#fbbf24", 22, -6);
    paintNest("踩碎 " + G.nest.broke + " 枚");
  }

  function hatchNest() {
    if (!G.nest) return;
    G.nest.eggs--;
    G.nest.hatched++;
    if (!G.nest.firstHatchAt) G.nest.firstHatchAt = performance.now();
    G.nest.lastHatchAt = performance.now();
    if (G.nest.eggs === 0 && !G.nest.eggsOutAt) G.nest.eggsOutAt = performance.now();
    if (G.nest.hatched === 1 && !G.nest.inputsAtFirst) {
      G.nest.inputsAtFirst = G.inputs || 0;   /* 首枚孵化前敲了几下 */
    }
    var dg = RUN.dg, job = null;
    if (dg && dg.pool && dg.pool.length) job = dg.pool.shift();
    if (!job && dg && dg.group && dg.group.length) {
      var g = pickOne(dg.group);
      job = { kind: "normal", w: g.w, m: g.m, p: g.p, ipa: g.ipa };
    }
    if (!job) {
      var fb = pickWord({});
      job = { kind: "normal", w: fb.w, m: fb.m, p: fb.p, ipa: fb.ipa };
    }
    if (job) {
      job.kind = "normal";
      job.mod = rollMod();
      /* 已经孵出来的词是「承诺」：HUD 上已经写了「已孵出 N 只」，
         所以它不许被巢尾收束裁掉，必须上场、必须被清掉。 */
      job.committed = true;
      job.tHatchAt = performance.now();   /* 孵出时刻，只用于复盘「孵出→上场」的排队等待 */
      G.pending.push(job);
    }
    G.spawnTimer = Math.min(G.spawnTimer || 700, 160);
    skillFlash("孵出一只 · 清掉它才能出房间");
    quake(2);
    paintNest("已孵出 " + G.nest.hatched + " 只");
  }

  /* ---------------- 巢尾收束 ----------------
     慢速玩家的长尾：蛋早就踩光了（倒计时压力归零），可队列里还排着没出生的刷新，
     于是房间退化成「普通清词房 + 尾巴」——实测能拖到 40 秒以上。

     规则（只动「还没出生的刷新」，不动任何已经承诺的东西）：
       1. 蛋必须已经清空（eggs === 0）；
       2. 玩家在这一间里确实踩碎过蛋（broke > 0）——没有击杀就没有收束，
          只是站着不动的人不会因此被自动放行；
     满足时，把队列里没有 committed 标记的刷新整体取消，committed（已孵出）照常上场。
     已在场上的敌人一律照常下落、照常结算，金币/经验/地图进度按真实完成算。

     为什么不等「场上至多一词」：实测（wt-h-nest-probe.js）队列在蛋清空时还压着 1–3 个
     没出生的刷新，可场上一直有 2–3 个词，等到 ≤1 词时队列早已排空、收束拖到 40.8 秒才触发，
     一个词也没裁掉。所以取消点前移到「蛋清空」；场上敌人本来就不归这里管，
     它们照常结算，因此收束不会变成自动放行。 */
  function nestTailClosed() {
    var n = G.nest;
    if (!n || n.eggs > 0) return false;
    if (!n.broke) return false;
    return true;
  }

  function trimNestQueue() {
    var n = G.nest;
    if (!n) return 0;
    var keep = [], cut = 0;
    G.pending.forEach(function (j) {
      if (j && j.committed) keep.push(j); else cut++;
    });
    G.pending = keep;
    if (cut) {
      n.canceled += cut;
      if (!n.tailBlockAt) n.tailBlockAt = performance.now();
      paintNest("巢已空 · 少刷 " + n.canceled + " 个，清掉场上就能走");
      n.msgAt = performance.now() + 1600;   /* 这句多留一会儿，值一次读秒 */
    }
    if (keep.length) spawn();   /* 已承诺的词立刻上场，别卡在队列里 */
    return cut;
  }

  function startBattle(pending) {
    G.enemies.forEach(function (e) { e.el.remove(); });
    G.enemies = [];
    unlock();
    hushSpeak();        /* 上一关的残留（含 grace 期）先掐掉，别串到这一关 */
    G.lastT = 0;
    G.combo = 0;
    G.freeze = 0;
    G.pending = pending || [];
    G.endless = false;
    var depth = (RUN.dg && RUN.dg.endless) ? Math.min(12, RUN.dg.depth) : 0;
    G.spawnGap = Math.max(1400, 2400 - (runRound() - 1) * 150 - depth * 70);
    G.spawnTimer = 700;
    G.boss = null;
    G.bossCast = null;
    G.bossNext = 0;
    G.rageUntil = 0;
    G.blackoutUntil = 0;
    G.slowUntil = 0;
    G.slowMul = 1;
    G.curse = RUN.curse ? RUN.curse.id : null;
    G.nest = null;    /* 孵化巢只在巢房里生效，别带进别的战斗 */
    G.recent = [];    /* 重听条只留这一场的词 */
    G.castAt = 0;
    G.inputs = 0;
    RUN.magnetUntil = 0;
    RUN.magnetLv = 0;
    RUN.magnetWords = [];
    /* 错词本整批复完攒下的复习护盾：每场开场消耗 1 枚，最多叠到 3 层盾 */
    if ((store.reviewBuff | 0) > 0 && RUN.shield < 3) {
      RUN.shield++;
      store.reviewBuff = (store.reviewBuff | 0) - 1;
      save();
      skillFlash("复习护盾 · 开场 +1 盾");
    }
    paintReplay();
    clearPauseState(); /* 上一局若停在暂停状态退出，遮罩不能带进新局 */

    /* 主题区：换背景光；雾港再补一条「开场释义被雾遮住」的轻量规则 */
    var bz = zoneOf();
    if (bz) field.dataset.zone = bz.id; else delete field.dataset.zone;
    G.fogUntil = bz && bz.id === "fog" ? performance.now() + 2500 : 0;

    /* 变异词：只有普通卡、且不是变形题才带词条 */
    G.pending.forEach(function (j) {
      if (!j.mod && !j.form && j.kind === "normal") j.mod = rollMod();
    });

    field.querySelectorAll(".enemy, .spark, .float, .wordpop, .nest-chip").forEach(function (n) { n.remove(); });

    updateHud();
    paintCombo();
    renderRelicBar($("battleRelics"), false);
    paintSkillBtn();
    paintTyping();
    show("s-game");
    if (RUN.curse) skillFlash("诅咒生效 · " + RUN.curse.name);

    requestAnimationFrame(function () {
      measure();
      G.running = true;
      G.raf = requestAnimationFrame(loop);
    });
    measure();

    if (ghost && !isTouch) { try { ghost.focus({ preventScroll: true }); } catch (e) {} }
  }

  /* 这一关漏掉的词，作为下一关的「重考名单」：
     同一个词在一关里可能漏两次（补打又漏），这里按单词去重，
     最多带 8 个，只保留本关的——进下一关开打时就用掉了。 */
  function carryLeaks() {
    var out = [], seen = {};
    (RUN.leaks || []).forEach(function (x) {
      if (!x || !x.w || seen[x.w]) return;
      seen[x.w] = 1;
      out.push({ w: x.w, m: x.m, p: x.p, ipa: x.ipa, form: x.form || "", type: x.type || "", base: x.base || "" });
    });
    /* 拼错但打掉的词也排进重考：它们同样没记住，只是没掉血 */
    (RUN.missed || []).forEach(function (x) {
      if (!x || !x.w || seen[x.w]) return;
      seen[x.w] = 1;
      out.push({ w: x.w, m: x.m, p: x.p, ipa: x.ipa, form: x.form || "", type: x.type || "", base: x.base || "" });
    });
    return out.slice(0, 8);
  }

  /* 只有闯关模式才把漏词名单写进存档：深渊和今日挑战的漏词
     不该跑到下一关战役里去重考 */
  function saveCarryLeak() {
    RUN.carry = carryLeaks();
    if (RUN.mode === "levels") store.carryLeak = RUN.carry;
  }

  function levelClear() {
    if (!G.running) return;
    G.running = false;
    RUN.curse = null;
    G.curse = null;
    cancelAnimationFrame(G.raf);
    hushSpeak(1300);   /* 这一关最后一个词刚念出口，让它读完再清 */
    sfx.win();

    /* 自由练习：不分星级、不写进度，直接给一份回顾 */
    if (RUN.mode === "free") { showResult(true, { free: true }); return; }

    if (RUN.mode === "daily") {
      saveCarryLeak();
      finishDaily();
      return;
    }

    var hpBonus = RUN.hp * 30;
    RUN.score += hpBonus;
    RUN.hpBonus = hpBonus;

    RUN.goldBonus = 0;

    var stars = RUN.leaked === 0 ? 3 : RUN.leaked <= 2 ? 2 : 1;
    var rec = store.levels[RUN.level] || { score: 0, stars: 0 };
    rec.score = Math.max(rec.score, RUN.score);
    rec.stars = Math.max(rec.stars, stars);
    store.levels[RUN.level] = rec;

    saveCarryLeak();

    var finishedRound = RUN.level >= LEVELS.length;
    if (finishedRound) {
      store.progress.round++;
      store.progress.unlocked = 1;
      RUN.relics = [];
      RUN.carryRelic = null;      /* 新一轮从零开始，不继承上一轮的遗物 */
      RUN.carried = null;
      RUN.carryInit = false;
      store.carry = null;
      store.goldRun = null;      /* 新一轮金币从初始额度开始 */
    } else {
      store.progress.unlocked = Math.max(store.progress.unlocked, RUN.level + 1);
    }
    store.progress.gold = RUN.gold;
    if (RUN.mode === "levels") store.goldRun = RUN.gold;   /* 剩下的金币带进下一关 */
    store.levelRun = null;   /* 这关打完了，中途存档作废 */
    save();

    showResult(true, { stars: stars, finishedRound: finishedRound });
  }

  function loseLevel() {
    G.running = false;
    cancelAnimationFrame(G.raf);
    hushSpeak(900);   /* 漏掉的最后一个词刚补念，别立刻掐断 */
    sfx.over();
    if (RUN.mode === "free") { showResult(false, { free: true }); return; }
    RUN.curse = null;
    G.curse = null;

    if (RUN.mode === "daily") {
      var drec = dailyRec();
      drec.runs++;
      store.daily = drec;
      save();
      leaveDailyRng();
      saveCarryLeak();
      showResult(false, { daily: true, best: drec.best });
      return;
    }
    if (RUN.mode === "endless") clearEndless();
    saveCarryLeak();
    /* 这关没守住，遗物就留在这一关里，不往下带 */
    RUN.carryRelic = null;
    RUN.carryInit = false;
    store.carry = null;
    store.progress.gold = RUN.gold;
    /* 没守住这关：金库退回进关那一刻的数额，不然能靠反复失败攒钱刷商店 */
    if (RUN.mode === "levels" && typeof RUN.goldAtStart === "number") {
      store.goldRun = RUN.goldAtStart;
    }
    store.levelRun = null;   /* 这关没守住，中途存档一并清掉 */
    save();
    showResult(false);
  }

  /* ---------------- 通关结算：挑一件遗物带走 ----------------
     这一步以前藏在「下一关」按钮后面，玩家点「选关」「回首页」就直接丢了。
     现在放在结算页上：一通关就默认挑好最近拿到的那件，随便点哪个出口都带着。 */

  function paintCarryPick(survived, extra) {
    extra = extra || {};
    var block = $("carryBlock");
    if (!block) return;

    var showIt = RUN.mode === "levels" && survived && !extra.finishedRound && RUN.relics.length > 0;
    if (!showIt) { block.hidden = true; return; }
    block.hidden = false;

    if (!RUN.carryInit) {
      RUN.carryInit = true;
      if (RUN.carryRelic === null || RUN.carryRelic === undefined) {
        RUN.carryRelic = RUN.relics[RUN.relics.length - 1];
      }
      store.carry = RUN.carryRelic ? { id: RUN.carryRelic, from: RUN.level } : null;
      save();
    }

    renderCarryList();
  }

  function renderCarryList() {
    var box = $("carryList");
    if (!box) return;
    box.innerHTML = "";

    RUN.relics.forEach(function (id) {
      var r = relicById(id);
      if (!r) return;
      var on = RUN.carryRelic === id;
      var b = document.createElement("button");
      b.className = "carry-card kind-" + (r.kind || "dmg") + (r.rare ? " rare" : "") + (on ? " on" : "");
      b.type = "button";
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.innerHTML =
        '<span class="cc-top">' +
          '<span class="cc-icon">' + r.icon + "</span>" +
          '<span class="cc-name">' + r.name + "</span>" +
        "</span>" +
        '<span class="cc-desc">' + r.desc + "</span>" +
        (on ? '<span class="cc-check">带这件</span>' : "");
      b.addEventListener("click", function () { takeCarryPick(id); });
      box.appendChild(b);
    });

    var off = document.createElement("button");
    off.className = "carry-card carry-off" + (RUN.carryRelic ? "" : " on");
    off.type = "button";
    off.innerHTML =
      '<span class="cc-top"><span class="cc-icon">空</span><span class="cc-name">什么都不带</span></span>' +
      '<span class="cc-desc">下一关从零开始</span>';
    off.addEventListener("click", function () { takeCarryPick(null); });
    box.appendChild(off);

    var note = $("carryNote");
    if (note) {
      var cur = RUN.carryRelic ? relicById(RUN.carryRelic) : null;
      note.textContent = cur
        ? "下一关开局就带着「" + cur.name + "」· 点别的可以换"
        : "下一关从零开始";
    }
  }

  function takeCarryPick(id) {
    RUN.carryRelic = id;
    store.carry = id ? { id: id, from: RUN.level } : null;
    save();
    sfx.key();
    renderCarryList();
  }

  function nextLevel() {
    var justCleared = RUN.level;
    var n = justCleared >= LEVELS.length ? 1 : justCleared + 1;
    startLevel(n);
  }

  /* ---------------- 词形变形（变形试炼房） ----------------
     考的是「给原形 + 一个形态要求，打出变形后的拼写」。
     六级最容易丢分的就是不规则变化，所以这里以手工表为准：
     表里有的直接用，没有的才走规则，规则只覆盖绝对不会出错的情形。 */

  var FORM_LABEL = { past: "过去式", pp: "过去分词", pl: "复数", adv: "副词" };

  /* 不规则动词：[过去式, 过去分词] */
  var IRREG_V = {
    arise: ["arose", "arisen"], awake: ["awoke", "awoken"], bear: ["bore", "borne"],
    beat: ["beat", "beaten"], become: ["became", "become"], begin: ["began", "begun"],
    bend: ["bent", "bent"], bind: ["bound", "bound"], bite: ["bit", "bitten"],
    bleed: ["bled", "bled"], blow: ["blew", "blown"], break: ["broke", "broken"],
    breed: ["bred", "bred"], bring: ["brought", "brought"], build: ["built", "built"],
    burst: ["burst", "burst"], buy: ["bought", "bought"], catch: ["caught", "caught"],
    choose: ["chose", "chosen"], cling: ["clung", "clung"], come: ["came", "come"],
    creep: ["crept", "crept"], deal: ["dealt", "dealt"], dig: ["dug", "dug"],
    draw: ["drew", "drawn"], drink: ["drank", "drunk"], drive: ["drove", "driven"],
    eat: ["ate", "eaten"], fall: ["fell", "fallen"], feed: ["fed", "fed"],
    feel: ["felt", "felt"], fight: ["fought", "fought"], find: ["found", "found"],
    flee: ["fled", "fled"], fling: ["flung", "flung"], fly: ["flew", "flown"],
    forbid: ["forbade", "forbidden"], forget: ["forgot", "forgotten"],
    forgive: ["forgave", "forgiven"], freeze: ["froze", "frozen"],
    get: ["got", "gotten"], give: ["gave", "given"], go: ["went", "gone"],
    grind: ["ground", "ground"], grow: ["grew", "grown"], hang: ["hung", "hung"],
    hear: ["heard", "heard"], hide: ["hid", "hidden"], hold: ["held", "held"],
    keep: ["kept", "kept"], kneel: ["knelt", "knelt"], know: ["knew", "known"],
    lay: ["laid", "laid"], lead: ["led", "led"], leap: ["leapt", "leapt"],
    leave: ["left", "left"], lend: ["lent", "lent"], light: ["lit", "lit"],
    lose: ["lost", "lost"], make: ["made", "made"], mean: ["meant", "meant"],
    meet: ["met", "met"], mislead: ["misled", "misled"],
    mistake: ["mistook", "mistaken"], overcome: ["overcame", "overcome"],
    overtake: ["overtook", "overtaken"], pay: ["paid", "paid"],
    ride: ["rode", "ridden"], ring: ["rang", "rung"], rise: ["rose", "risen"],
    run: ["ran", "run"], say: ["said", "said"], see: ["saw", "seen"],
    seek: ["sought", "sought"], sell: ["sold", "sold"], send: ["sent", "sent"],
    shake: ["shook", "shaken"], shine: ["shone", "shone"], shoot: ["shot", "shot"],
    show: ["showed", "shown"], shrink: ["shrank", "shrunk"],
    sing: ["sang", "sung"], sink: ["sank", "sunk"], sleep: ["slept", "slept"],
    slide: ["slid", "slid"], speak: ["spoke", "spoken"], speed: ["sped", "sped"],
    spend: ["spent", "spent"], spin: ["spun", "spun"], spit: ["spat", "spat"],
    spring: ["sprang", "sprung"], stand: ["stood", "stood"],
    steal: ["stole", "stolen"], stick: ["stuck", "stuck"], sting: ["stung", "stung"],
    stink: ["stank", "stunk"], strike: ["struck", "struck"],
    strive: ["strove", "striven"], swear: ["swore", "sworn"],
    sweep: ["swept", "swept"], swim: ["swam", "swum"], swing: ["swung", "swung"],
    take: ["took", "taken"], teach: ["taught", "taught"], tear: ["tore", "torn"],
    tell: ["told", "told"], think: ["thought", "thought"],
    throw: ["threw", "thrown"], thrust: ["thrust", "thrust"],
    understand: ["understood", "understood"], undertake: ["undertook", "undertaken"],
    upset: ["upset", "upset"], wake: ["woke", "woken"], wear: ["wore", "worn"],
    weave: ["wove", "woven"], weep: ["wept", "wept"], win: ["won", "won"],
    shed: ["shed", "shed"], split: ["split", "split"], spread: ["spread", "spread"],
    shut: ["shut", "shut"], thrust: ["thrust", "thrust"],
    wind: ["wound", "wound"], withdraw: ["withdrew", "withdrawn"],
    withstand: ["withstood", "withstood"], write: ["wrote", "written"]
  };

  /* 不规则复数 */
  var IRREG_N = {
    analysis: "analyses", axis: "axes", basis: "bases", crisis: "crises",
    diagnosis: "diagnoses", emphasis: "emphases", hypothesis: "hypotheses",
    oasis: "oases", parenthesis: "parentheses", synthesis: "syntheses",
    thesis: "theses", appendix: "appendices", index: "indices",
    matrix: "matrices", vertex: "vertices", bacterium: "bacteria",
    criterion: "criteria", curriculum: "curricula", datum: "data",
    medium: "media", memorandum: "memoranda", phenomenon: "phenomena",
    stimulus: "stimuli", stratum: "strata", alumnus: "alumni",
    nucleus: "nuclei", radius: "radii", foot: "feet", tooth: "teeth",
    goose: "geese", mouse: "mice", louse: "lice", man: "men",
    woman: "women", child: "children", person: "people"
  };

  /* 多音节但末音节重读、需要双写辅音的词 */
  var DOUBLE_V = {
    admit: 1, commit: 1, refer: 1, prefer: 1, occur: 1, permit: 1,
    submit: 1, transfer: 1, regret: 1, control: 1, patrol: 1, compel: 1,
    repel: 1, expel: 1, propel: 1, deter: 1, abhor: 1, omit: 1,
    begin: 1, equip: 1, recur: 1, confer: 1, defer: 1, infer: 1
  };

  /* -f / -fe 变 -ves 的（roof 变 roofs 这种例外不进表，靠白名单兜住） */
  var F_VES = {
    leaf: "leaves", life: "lives", wife: "wives", knife: "knives",
    half: "halves", shelf: "shelves", thief: "thieves", wolf: "wolves",
    self: "selves", calf: "calves", loaf: "loaves", scarf: "scarves",
    elf: "elves", sheaf: "sheaves", hoof: "hooves"
  };

  /* -o 结尾要加 -es 的 */
  var O_ES = { hero: 1, echo: 1, veto: 1, potato: 1, tomato: 1, volcano: 1, torpedo: 1, embargo: 1, mosquito: 1 };

  /* 副词里不守规则的那几个 */
  var ADV_EXC = {
    true: "truly", whole: "wholly", due: "duly", public: "publicly",
    full: "fully", dull: "dully", shy: "shyly", sly: "slyly",
    good: "well", gay: "gaily"
  };

  /* 单复数同形，不能出题 */
  var NO_PLURAL = {
    series: 1, species: 1, means: 1, sheep: 1, deer: 1, fish: 1,
    aircraft: 1, spacecraft: 1, offspring: 1, headquarters: 1, corps: 1
  };

  /* 六级词库剔掉了高考词，剩下的不规则动词只有几个，
     变形房全靠规则 -ed 就变成机械重复了。所以另立一份「核心不规则表」：
     这些词虽然基础，但恰恰是写作/改错里最容易错的地方。
     格式 "原形|过去式|过去分词|释义"，过去分词与过去式相同时不重复出题。 */
  var CORE_V = [
    "give|gave|given|给；给予", "take|took|taken|拿；带走", "break|broke|broken|打破",
    "choose|chose|chosen|选择", "speak|spoke|spoken|说话", "write|wrote|written|写",
    "drive|drove|driven|驾驶", "ride|rode|ridden|骑", "rise|rose|risen|上升",
    "arise|arose|arisen|出现；产生", "see|saw|seen|看见", "eat|ate|eaten|吃",
    "fall|fell|fallen|落下", "forget|forgot|forgotten|忘记", "freeze|froze|frozen|结冰",
    "hide|hid|hidden|躲藏", "bite|bit|bitten|咬", "shake|shook|shaken|摇动",
    "steal|stole|stolen|偷", "wear|wore|worn|穿", "tear|tore|torn|撕",
    "swear|swore|sworn|发誓", "begin|began|begun|开始", "drink|drank|drunk|喝",
    "sing|sang|sung|唱", "swim|swam|swum|游泳", "ring|rang|rung|响",
    "sink|sank|sunk|下沉", "grow|grew|grown|生长", "know|knew|known|知道",
    "throw|threw|thrown|扔", "blow|blew|blown|吹", "fly|flew|flown|飞",
    "draw|drew|drawn|画", "become|became|become|变成", "come|came|come|来",
    "run|ran|run|跑", "go|went|gone|去", "do|did|done|做",
    "make|made|made|制作", "say|said|said|说", "pay|paid|paid|付款",
    "lay|laid|laid|放置", "lead|led|led|引导", "meet|met|met|遇见",
    "keep|kept|kept|保持", "sleep|slept|slept|睡", "feel|felt|felt|感觉",
    "leave|left|left|离开", "lose|lost|lost|丢失", "mean|meant|meant|意味着",
    "send|sent|sent|寄送", "spend|spent|spent|花费", "build|built|built|建造",
    "lend|lent|lent|借出", "bend|bent|bent|弯曲", "hold|held|held|握住",
    "stand|stood|stood|站", "understand|understood|understood|理解",
    "win|won|won|赢", "fight|fought|fought|战斗", "buy|bought|bought|买",
    "bring|brought|brought|带来", "think|thought|thought|认为",
    "catch|caught|caught|抓住", "teach|taught|taught|教", "seek|sought|sought|寻找",
    "find|found|found|找到", "hear|heard|heard|听见", "strike|struck|struck|击打",
    "stick|stuck|stuck|粘住", "dig|dug|dug|挖", "hang|hung|hung|悬挂",
    "shoot|shot|shot|射击", "show|showed|shown|展示", "prove|proved|proven|证明",
    "forbid|forbade|forbidden|禁止", "mistake|mistook|mistaken|弄错",
    "overcome|overcame|overcome|克服", "undertake|undertook|undertaken|承担",
    "withdraw|withdrew|withdrawn|撤回", "mislead|misled|misled|误导",
    "breed|bred|bred|繁殖", "cling|clung|clung|紧抓", "strive|strove|striven|努力",
    "weep|wept|wept|哭泣", "sweep|swept|swept|清扫", "creep|crept|crept|爬行",
    "kneel|knelt|knelt|跪", "leap|leapt|leapt|跳跃", "flee|fled|fled|逃跑",
    "feed|fed|fed|喂养", "bleed|bled|bled|流血", "shrink|shrank|shrunk|收缩",
    "spring|sprang|sprung|跳跃", "spin|spun|spun|旋转", "swing|swung|swung|摆动",
    "slide|slid|slid|滑动", "shut|shut|shut|关上", "spread|spread|spread|传播",
    "split|split|split|分裂", "bite|bit|bitten|咬", "wake|woke|woken|醒来",
    "freeze|froze|frozen|结冰", "upset|upset|upset|使不安"
  ];

  /* 核心不规则复数："单数|复数|释义" */
  var CORE_N = [
    "analysis|analyses|分析", "crisis|crises|危机", "thesis|theses|论文",
    "hypothesis|hypotheses|假设", "emphasis|emphases|强调", "basis|bases|基础",
    "phenomenon|phenomena|现象", "criterion|criteria|标准", "datum|data|数据",
    "medium|media|媒介", "bacterium|bacteria|细菌", "stimulus|stimuli|刺激",
    "nucleus|nuclei|原子核", "radius|radii|半径", "appendix|appendices|附录",
    "index|indices|索引", "matrix|matrices|矩阵", "foot|feet|脚",
    "tooth|teeth|牙齿", "goose|geese|鹅", "mouse|mice|老鼠", "man|men|男人",
    "woman|women|女人", "child|children|孩子", "person|people|人",
    "leaf|leaves|叶子", "life|lives|生命", "wife|wives|妻子",
    "knife|knives|刀", "half|halves|一半", "shelf|shelves|架子",
    "thief|thieves|小偷", "wolf|wolves|狼"
  ];

  function splitCore(rows, kind) {
    var out = [], i, f, p1, p2;
    for (i = 0; i < rows.length; i++) {
      f = rows[i].split("|");
      if (kind === "v") {
        p1 = f[0]; p2 = f[1];
        if (okForm(p1, p2)) out.push({ base: p1, ans: p2, type: "past", m: f[3], p: "v.", core: 1 });
        var pp = f[2];
        if (pp && pp !== p2 && okForm(p1, pp)) {
          out.push({ base: p1, ans: pp, type: "pp", m: f[3], p: "v.", core: 1 });
        }
      } else {
        p1 = f[0]; p2 = f[1];
        if (okForm(p1, p2)) out.push({ base: p1, ans: p2, type: "pl", m: f[2], p: "n.", core: 1 });
      }
    }
    return out;
  }

  function vowelGroups(w) {
    var m = w.match(/[aeiouy]+/g);
    return m ? m.length : 1;
  }

  function rulePast(v) {
    if (/e$/.test(v)) return v + "d";
    if (/[^aeiou]y$/.test(v)) return v.slice(0, -1) + "ied";
    if (DOUBLE_V[v]) return v + v.slice(-1) + "ed";
    /* 单音节 + 辅音-元音-辅音结尾才双写（stop 变 stopped，visit 变 visited） */
    if (vowelGroups(v) === 1 && /[^aeiou][aeiou][bcdfgklmnprstvz]$/.test(v)) {
      return v + v.slice(-1) + "ed";
    }
    return v + "ed";
  }

  function rulePlural(n) {
    if (F_VES[n]) return F_VES[n];
    if (/[^aeiou]y$/.test(n)) return n.slice(0, -1) + "ies";
    if (/(s|x|z|ch|sh)$/.test(n)) return n + "es";
    if (O_ES[n]) return n + "es";
    return n + "s";
  }

  function ruleAdv(a) {
    if (ADV_EXC[a]) return ADV_EXC[a];
    if (/[^aeiou]y$/.test(a)) return a.slice(0, -1) + "ily";
    if (/ic$/.test(a)) return a + "ally";
    if (/[^aeiou]le$/.test(a)) return a.slice(0, -1) + "y";
    if (/ll$/.test(a)) return a + "y";
    return a + "ly";
  }

  /* 变形池：把词库里能安全变形的词全挑出来。
     第一次进变形房才建，建完缓存，不占首屏时间。 */
  var formPool = null;
  var formCore = null;

  function okForm(base, ans) {
    if (!ans || ans === base) return false;
    if (!/^[a-z]{3,12}$/.test(ans)) return false;
    return true;
  }

  function buildFormPool() {
    var pool = [], i, item, w, p, ans, pair;

    for (i = 0; i < WORDS.length; i++) {
      item = WORDS[i];
      w = item.w;
      p = item.p || "";
      if (!/^[a-z]+$/.test(w)) continue;

      if (p.indexOf("v.") >= 0 && !/ly$/.test(w)) {
        pair = IRREG_V[w];
        if (pair) {
          if (okForm(w, pair[0])) pool.push({ base: w, ans: pair[0], type: "past", m: item.m, p: item.p });
          if (okForm(w, pair[1]) && pair[1] !== pair[0]) {
            pool.push({ base: w, ans: pair[1], type: "pp", m: item.m, p: item.p });
          }
        } else {
          ans = rulePast(w);
          if (okForm(w, ans)) pool.push({ base: w, ans: ans, type: "past", m: item.m, p: item.p });
        }
      }

      /* 名词复数和形容词副词这两类，规则生成虽然拼写成立，
         但很多词在英语里根本不用那个形式（chaos 没有复数、adolescent 没有副词）。
         错答案比没题更坏，所以这两类只走手工表，规则一概不出题。 */
    }

    /* 合入核心不规则题，按「原形 + 形态」去重。
       核心表放前面：同一个词两边都有时，留带 core 标记的那条，
       否则出题权重算不准（hypothesis、criterion 这类词库里也有）。 */
    var seen = {}, all = [];
    splitCore(CORE_V, "v").concat(splitCore(CORE_N, "n")).concat(pool).forEach(function (q) {
      var k = q.base + "|" + q.type;
      if (seen[k]) return;
      seen[k] = 1;
      all.push(q);
    });

    formPool = all;
    formCore = all.filter(function (q) { return q.core; });
    return all;
  }

  function makeFormJob() {
    var pool = formPool || buildFormPool();
    if (!pool.length) return null;
    /* 七成出核心不规则题，三成出词库里的规则变化，避免变成机械加 -ed */
    var use = (formCore && formCore.length && Math.random() < 0.75) ? formCore : pool;
    var it = use[Math.floor(Math.random() * use.length)];
    return {
      kind: "normal",
      w: it.ans,
      m: it.m,
      p: it.p,
      ipa: "",
      form: { type: it.type, base: it.base }
    };
  }

  /* ---------------- 遗物 ---------------- */

  var rewardDone = null;

  function applyRelic(r) {
    RUN.relics.push(r.id);
    if (r.id === "iron") { RUN.maxHp += 2; RUN.hp = RUN.maxHp; }
    if (r.id === "purse") gainGold(40);
    if (r.id === "debt") gainGold(80);
    if (r.id === "shield") RUN.shield = Math.min(3, RUN.shield + 1);
    updateHud();
  }

  function relicPool() {
    return RELICS.filter(function (r) { return !hasRelic(r.id); });
  }

  function showReward(kicker, done) {
    rewardDone = done;
    skillUpDone = null;
    if ($("rewardSkip")) $("rewardSkip").hidden = true;

    if (RUN.relics.length >= RUN.relicCap || !relicPool().length) {
      rewardDone = null;
      var g = gainGold(25);
      if (done) done();
      return;
    }

    $("rewardKicker").textContent = kicker;
    if ($("rewardTitle")) $("rewardTitle").textContent = "选一件带走";
    if ($("rewardSub")) {
      $("rewardSub").textContent = "遗物位 " + (RUN.relics.length + 1) + "/" + RUN.relicCap +
        (RUN.carried ? " · 已经从上一关带来一件" : "");
    }

    var picks = [];
    var copy = relicPool();
    while (picks.length < 3 && copy.length) {
      picks.push(copy.splice(Math.floor(Math.random() * copy.length), 1)[0]);
    }

    var box = $("relicChoices");
    box.innerHTML = "";
    picks.forEach(function (r) {
      var b = document.createElement("button");
      b.className = "relic-card kind-" + (r.kind || "dmg") + (r.rare ? " rare" : "");
      b.type = "button";
      b.innerHTML =
        '<span class="rc-head">' +
          '<span class="rc-icon">' + r.icon + "</span>" +
          '<span class="rc-tag">' + (r.rare ? "稀有" : (RELIC_KIND[r.kind] || "遗物")) + "</span>" +
        "</span>" +
        '<span class="rc-name">' + r.name + "</span>" +
        '<span class="rc-desc">' + r.desc + "</span>";
      b.addEventListener("click", function () { takeRelic(r); });
      box.appendChild(b);
    });

    show("s-reward");
  }

  function takeRelic(r) {
    applyRelic(r);
    sfx.win();
    var done = rewardDone;
    rewardDone = null;
    if (done) done();
  }

  /* ---------------- 商人 ---------------- */

  var shopDone = null;

  function shopOffers() {
    var list = [];
    if (RUN.relics.length < RUN.relicCap) {
      list.push({ kind: "relic", icon: "遗", name: "随机遗物", desc: "从池里抽一件你没拿过的", price: 45 });
    }
    list.push({ kind: "heal", icon: "血", name: "疗伤", desc: "回复 2 格血", price: 15 });
    list.push({ kind: "maxhp", icon: "心", name: "强化体魄", desc: "血量上限 +1，回满", price: 25 });
    list.push({ kind: "score", icon: "分", name: "荣誉凭证", desc: "本关 +200 分", price: 20 });

    var friend = hasRelic("friend");
    if (friend) list.push({ kind: "heal", icon: "壶", name: "小酌", desc: "回复 1 格血", price: 8, heal: 1 });

    var pick = shuffle(list).slice(0, friend ? 4 : 3);
    if (friend) {
      pick.forEach(function (o) { o.price = Math.max(1, Math.round(o.price * 0.7)); });
    }
    return pick;
  }

  function fusePrice() { return hasRelic("friend") ? 28 : 40; }

  function fuseCombos() {
    var out = [], i, j;
    for (i = 0; i < RUN.relics.length; i++) {
      for (j = i + 1; j < RUN.relics.length; j++) {
        if (isFused(RUN.relics[i]) || isFused(RUN.relics[j])) continue;  /* 熔过的不能再熔 */
        out.push([RUN.relics[i], RUN.relics[j]]);
      }
    }
    return out;
  }

  function paintFuse() {
    var box = $("shopFuse");
    if (!box) return;
    box.innerHTML = "";

    var combos = fuseCombos();
    if (!combos.length) { box.hidden = true; return; }
    box.hidden = false;

    var head = document.createElement("p");
    head.className = "fuse-head";
    head.textContent = "熔炼 · 两件并成一件，效果都在，只占一个遗物位（" + fusePrice() + " 金）";
    box.appendChild(head);

    combos.slice(0, 6).forEach(function (pair) {
      var a = relicById(pair[0]), b = relicById(pair[1]);
      if (!a || !b) return;

      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "fuse-item";
      btn.dataset.price = fusePrice();
      btn.innerHTML =
        '<span class="fuse-pair">' +
          '<span class="fuse-chip kind-' + (a.kind || "dmg") + '">' + a.icon + "</span>" +
          '<span class="fuse-plus">+</span>' +
          '<span class="fuse-chip kind-' + (b.kind || "dmg") + '">' + b.icon + "</span>" +
        "</span>" +
        '<span class="fuse-name">' + a.name + " · " + b.name + "</span>" +
        '<span class="fuse-price">' + fusePrice() + " 金</span>";

      btn.addEventListener("click", function () {
        if (btn.classList.contains("sold")) return;
        var price = fusePrice();
        if (RUN.gold < price) return;
        RUN.gold -= price;
        RUN.relics = RUN.relics.filter(function (x) { return x !== pair[0] && x !== pair[1]; });
        RUN.relics.push("fuse:" + pair[0] + "+" + pair[1]);
        btn.classList.add("sold");
        sfx.win();
        $("shopKicker").textContent = "金币 " + RUN.gold;
        renderRelicBar($("battleRelics"), false);
        paintFuse();
      });

      box.appendChild(btn);
    });

    refreshFuse();
  }

  function refreshFuse() {
    var box = $("shopFuse");
    if (!box) return;
    Array.prototype.forEach.call(box.querySelectorAll(".fuse-item"), function (it) {
      if (it.classList.contains("sold")) return;
      it.classList.toggle("poor", RUN.gold < Number(it.dataset.price));
    });
  }

  function openShop(done) {
    shopDone = done;
    var box = $("shopItems");
    box.innerHTML = "";
    $("shopKicker").textContent = "金币 " + RUN.gold;

    shopOffers().forEach(function (o) {
      var b = document.createElement("button");
      b.className = "shop-item";
      b.type = "button";
      b.dataset.price = o.price;
      b.innerHTML =
        '<span class="shop-icon">' + o.icon + "</span>" +
        '<span class="shop-body"><span class="shop-name">' + o.name +
        '</span><span class="shop-desc">' + o.desc + "</span></span>" +
        '<span class="shop-price">' + o.price + " 金</span>";
      b.addEventListener("click", function () { buyItem(o, b); });
      box.appendChild(b);
    });

    refreshShop();
    paintFuse();
    show("s-shop");
  }

  function buyItem(o, btn) {
    if (btn.classList.contains("sold")) return;
    if (RUN.gold < o.price) return;
    RUN.gold -= o.price;
    btn.classList.add("sold");
    btn.querySelector(".shop-price").textContent = "已购";

    if (o.kind === "heal") RUN.hp = Math.min(RUN.maxHp, RUN.hp + (o.heal || 2));
    if (o.kind === "maxhp") { RUN.maxHp++; RUN.hp = Math.min(RUN.maxHp, RUN.hp + 1); }
    if (o.kind === "score") RUN.score += 200;
    if (o.kind === "relic") {
      var pool = relicPool();
      if (pool.length && RUN.relics.length < RUN.relicCap) applyRelic(pickOne(pool));
    }

    $("shopKicker").textContent = "金币 " + RUN.gold;
    sfx.win();
    refreshShop();
    refreshFuse();
  }

  function refreshShop() {
    var items = $("shopItems").children;
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (it.classList.contains("sold")) continue;
      it.classList.toggle("poor", RUN.gold < Number(it.dataset.price));
    }
  }

  function closeShop() {
    var d = shopDone;
    shopDone = null;
    if (d) d();
  }

  /* ---------------- 随机事件 ---------------- */

  var eventDone = null;

  /* 未掌握的词，给石碑/折纸这类事件用 */
  function weakWords(n) {
    var out = [];
    for (var i = 0; i < WORDS.length; i++) {
      var c = store.cards[WORDS[i].w];
      if (!c || c.master < 3) out.push(WORDS[i]);
    }
    shuffle(out);
    return out.slice(0, n);
  }

  /* weight 是出现权重；egg 是彩蛋（概率低、图标会发光） */
  var EVENTS = [
    /* —— 常规 —— */
    {
      weight: 3, icon: "箱", name: "补给箱",
      text: "箱盖上有三个抽屉：一个贴着药，一个贴着金币，一个什么标记都没有。只能开一个。",
      game: function () {
        var grid = evPanel("三个抽屉，只能开一个");
        grid.className = "evp-grid evp-3";
        var heal = evCard(grid, "药", "回 2 血");
        var coin = evCard(grid, "钱", "+12 金");
        var odd = evCard(grid, "？", "未知");
        heal.onTap = function () {
          evLock(grid); heal.classList.add("is-ok");
          if (RUN.hp < RUN.maxHp) {
            RUN.hp = Math.min(RUN.maxHp, RUN.hp + 2);
            evFinish("药瓶里还剩半瓶，回了 2 格血");
          } else {
            gainGold(10);
            evFinish("血是满的，药换成 10 金币");
          }
        };
        coin.onTap = function () {
          evLock(grid); coin.classList.add("is-ok");
          evFinish("+" + gainGold(12) + " 金币");
        };
        odd.onTap = function () {
          evLock(grid);
          if (Math.random() < 0.6) {
            var pool = relicPool();
            if (RUN.relics.length >= RUN.relicCap || !pool.length) {
              odd.classList.add("is-bad");
              gainGold(20);
              evFinish("抽屉是空的，只在缝里抠出 20 金币");
              return;
            }
            odd.classList.add("is-ok");
            var r = pickOne(pool);
            applyRelic(r);
            evFinish("没标记的抽屉里躺着一件「" + r.name + "」");
          } else {
            odd.classList.add("is-bad");
            RUN.hp = Math.max(1, RUN.hp - 2);
            evFinish("抽屉里是弹簧刀 —— 掉 2 格血");
          }
        };
      }
    },
    {
      weight: 3, icon: "袋", name: "钱袋", text: "地上散落着一袋金币。",
      apply: function () { return "+" + gainGold(12) + " 金币"; }
    },
    {
      weight: 2, icon: "坛", name: "遗物祭坛", text: "祭坛上摆着一件东西，代价是你的血。",
      apply: function () {
        if (RUN.relics.length >= RUN.relicCap) return "遗物栏已经满了，祭坛没有反应";
        var pool = relicPool();
        if (!pool.length) return "祭坛空了";
        if (RUN.hp <= 2) return "你现在太虚弱，伸出手又收了回来";
        RUN.hp -= 2;
        applyRelic(pickOne(pool));
        return "失去 2 格血，换来一件遗物";
      }
    },
    {
      weight: 2, icon: "试", name: "试炼", text: "三只怪堵住了去路。打赢有赏。", battle: true
    },
    {
      weight: 2, icon: "泉", name: "词根泉", text: "泉水里映出词的骨架。",
      apply: function () {
        RUN.buffs.dmg = Math.max(RUN.buffs.dmg, 1.5);
        return "本关剩余战斗伤害 +50%";
      }
    },
    {
      weight: 2, icon: "漏", name: "时光沙漏", text: "沙漏倒转，时间慢了下来。",
      apply: function () {
        RUN.buffs.slowUntil = performance.now() + 10000;
        return "接下来 10 秒敌人减速一半";
      }
    },
    {
      weight: 2, icon: "机", name: "老打字机", text: "键帽磨得发亮，敲下去就停不下来。",
      apply: function () {
        RUN.buffs.hint2 = true;
        return "本关所有词都显示前两个字母";
      }
    },

    /* —— 新加的 —— */
    {
      weight: 2, icon: "碑", name: "词源石碑",
      text: "碑面只刻了一个词，下面三条释义里只有一条对得上。",
      game: function () {
        var picks = weakWords(1);
        if (!picks.length) { evFinish("碑面一片空白 —— 你好像都记住了"); return; }
        var word = picks[0];
        var others = WORDS.filter(function (x) { return x.w !== word.w; });
        shuffle(others);
        var opts = [{ m: word.m, ok: true }];
        var guard = 0, i = 0;
        while (opts.length < 3 && guard++ < 300 && i < others.length) {
          var o = others[i++];
          if (!o.m || o.m === word.m) continue;
          opts.push({ m: o.m, ok: false });
        }
        shuffle(opts);
        var grid = evPanel("「" + word.w + "」是什么意思？");
        opts.forEach(function (o) {
          var b = evCard(grid, o.m, "", "evp-mean");
          b.onTap = function () {
            evLock(grid);
            var cells = grid.querySelectorAll(".evp-card");
            for (var k = 0; k < opts.length; k++) if (opts[k].ok) cells[k].classList.add("is-ok");
            if (!o.ok) b.classList.add("is-bad");
            if (o.ok) {
              review(word.w, true); review(word.w, true);
              evFinish("认对了 —— 「" + word.w + "」熟练度 +2");
            } else {
              review(word.w, false);
              evFinish("不对，应该是「" + word.m + "」—— 这个词回头再看一遍");
            }
          };
        });
      }
    },
    {
      weight: 1.5, icon: "鬼", name: "幽灵打字机", text: "一台自己在敲字的机器，敲出来的都是别人的答案。",
      apply: function () {
        RUN.buffs.hint3 = true;
        return "本关所有词都显示前三个字母";
      }
    },
    {
      weight: 2, icon: "赌", name: "赌徒",
      text: "「三只杯子，一只底下扣着球。你自己挑 —— 押中翻倍，押错砍半，押你身上所有金币。」",
      game: function () {
        if (RUN.gold <= 0) { evFinish("赌徒看了看你空空的口袋，摆手让你走"); return; }
        var ball = 1 + Math.floor(Math.random() * 3);
        var grid = evPanel("球在哪只杯子底下？押上全部 " + RUN.gold + " 金币");
        grid.className = "evp-grid evp-3";
        for (var i = 1; i <= 3; i++) {
          (function (n) {
            var b = evCard(grid, "杯", String(n), "evp-cup");
            b.onTap = function () {
              evLock(grid);
              var cells = grid.querySelectorAll(".evp-card");
              for (var k = 0; k < cells.length; k++) {
                cells[k].querySelector("i").textContent = (k + 1 === ball) ? "球" : "空";
              }
              cells[ball - 1].classList.add("is-ok");
              if (n === ball) {
                var add = Math.min(40, RUN.gold);
                RUN.gold += add;
                evFinish("球在这里 —— 押中了，+" + add + " 金币");
              } else {
                b.classList.add("is-bad");
                var lose = Math.floor(RUN.gold / 2);
                RUN.gold -= lose;
                evFinish("杯子是空的 —— 输了，-" + lose + " 金币");
              }
            };
          })(i);
        }
      }
    },
    {
      weight: 1.5, icon: "井", name: "许愿井",
      text: "「八金币押一把：骰子出大还是小？猜中了井底的金光归你。」",
      game: function () {
        if (RUN.gold < 8) { evFinish("你摸遍口袋，凑不出 8 金币"); return; }
        RUN.gold -= 8;
        var grid = evPanel("8 金币已经沉下去了 —— 押大（4·5·6）还是押小（1·2·3）？");
        grid.className = "evp-grid evp-2";
        [["小", "1 · 2 · 3"], ["大", "4 · 5 · 6"]].forEach(function (pair) {
          var big = pair[0] === "大";
          var b = evCard(grid, pair[0], pair[1]);
          b.onTap = function () {
            evLock(grid);
            var d = 1 + Math.floor(Math.random() * 6);
            var win = big ? d >= 4 : d <= 3;
            var tip = $("eventPlay").querySelector(".evp-tip");
            if (tip) tip.textContent = "骰子 " + d + " 点 · " + (d >= 4 ? "大" : "小");
            b.classList.add(win ? "is-ok" : "is-bad");
            if (win) {
              RUN.gold += 22;
              evFinish("押中了 —— 井底的金光伸手就能捞，+22 金币");
            } else {
              evFinish("硬币沉进泥里，水面只剩一圈波纹");
            }
          };
        });
      }
    },
    {
      weight: 1.5, icon: "裂", name: "时间裂缝", text: "裂缝里漏出刺耳的声音，字落得更快了。",
      apply: function () {
        RUN.buffs.fastUntil = performance.now() + 15000;
        RUN.gold += 15;
        return "接下来 15 秒敌人更快，但你捡到 15 金币";
      }
    },
    {
      weight: 1.5, icon: "页", name: "残页", text: "一页被撕下来的书，背面写着代价。",
      apply: function () {
        if (RUN.relics.length >= RUN.relicCap) return "残页上的字淡去了 —— 你手上已经拿不下";
        var pool = relicPool();
        if (!pool.length) return "残页上的字淡去了";
        if (RUN.hp <= 3) return "你现在太虚弱了，翻开它的手在抖";
        RUN.hp -= 3;
        applyRelic(pickOne(pool));
        return "失去 3 格血，换来一件遗物";
      }
    },
    {
      weight: 1.5, icon: "翁", name: "拾荒老人", text: "「二十金币，给你个好东西，不还价。」",
      apply: function () {
        if (RUN.gold < 20) return "老人摇摇头：「没钱就别耽误我做生意。」";
        if (RUN.relics.length >= RUN.relicCap) return "老人看看你满手的遗物，笑了";
        var pool = relicPool();
        if (!pool.length) return "老人摊手：「没货了。」";
        RUN.gold -= 20;
        applyRelic(pickOne(pool));
        return "花了 20 金币，拿到一件遗物";
      }
    },
    {
      weight: 1.2, icon: "镜", name: "镜厅", text: "镜子里的你也在打字，比你快一点。",
      apply: function () {
        if (RUN.hp * 2 < RUN.maxHp) {
          RUN.hp = RUN.maxHp;
          return "镜子里的人替你挡了一下，血回满";
        }
        RUN.hp = Math.max(1, RUN.hp - 1);
        RUN.score += 120;
        return "镜中人替你把这一屏打完了：-1 血，+120 分";
      }
    },

    /* —— 彩蛋 —— */
    {
      weight: 0.5, egg: true, icon: "猫", name: "黑猫",
      text: "台阶上蹲着一只黑猫，抬头看了你一眼，尾巴轻轻敲了两下。",
      apply: function () {
        if (RUN.hp < RUN.maxHp) { RUN.hp++; return "你把猫撸了一分钟，心跳慢下来，回了 1 格血"; }
        return "你撸了两分钟猫，它临走叼来 " + gainGold(8) + " 金币";
      }
    },
    {
      weight: 0.4, egg: true, icon: "空", name: "空房间",
      text: "什么都没有。墙角有一行歪歪扭扭的刻痕。",
      apply: function () {
        if (RUN.hp < RUN.maxHp) { RUN.hp++; return "刻痕写着「你已经很努力了」。你坐了一会儿，回了 1 格血"; }
        return "刻痕写着「你已经很努力了」。你笑了笑，捡到 " + gainGold(6) + " 金币";
      }
    },
    {
      weight: 0.4, egg: true, icon: "纸", name: "折纸",
      text: "有人把废弃的单词卡折成了一只小船，放在窗台上。",
      apply: function () {
        var picks = weakWords(1);
        if (!picks.length) return "小船里空空的，什么也没写";
        review(picks[0].w, true);
        review(picks[0].w, true);
        return "「" + picks[0].w + "」突然记牢了，熟练度 +2";
      }
    },
    {
      weight: 0.3, egg: true, icon: "星", name: "一颗星",
      text: "天花板上贴着一颗夜光星星，是上一个走到这里的人留下的。",
      apply: function () {
        RUN.buffs.dmg = Math.max(RUN.buffs.dmg, 1.2);
        return "你把它摘下来别在胸口，本关剩余伤害 +20%";
      }
    }
  ];

  function pickEvent() {
    var total = 0, i;
    for (i = 0; i < EVENTS.length; i++) total += (EVENTS[i].weight || 1);
    var r = Math.random() * total;
    for (i = 0; i < EVENTS.length; i++) {
      r -= (EVENTS[i].weight || 1);
      if (r <= 0) return EVENTS[i];
    }
    return EVENTS[0];
  }

  /* 事件里的小游戏面板：三个共用件（铺面板、做一张可按的牌、收尾）。
     以前事件只有一个「看看会发生什么」，点完直接读结果，玩家全程没得选；
     现在带 game 的事件会先把选择摆到桌上。 */
  function evPanel(tip) {
    var box = $("eventPlay");
    box.hidden = false;
    box.className = "event-play";
    box.innerHTML = "";
    if (tip) {
      var p = document.createElement("p");
      p.className = "evp-tip";
      p.textContent = tip;
      box.appendChild(p);
      box.dataset.tip = tip;
    }
    var grid = document.createElement("div");
    grid.className = "evp-grid";
    box.appendChild(grid);
    return grid;
  }

  function evCard(grid, main, sub, cls) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "evp-card" + (cls ? " " + cls : "");
    b.innerHTML = "<b>" + escapeHtml(main) + "</b>" + (sub ? "<i>" + escapeHtml(sub) + "</i>" : "");
    b.onTap = null;
    tapBind(b, function () { if (b.onTap) b.onTap(); });
    grid.appendChild(b);
    return b;
  }

  function evLock(grid) {
    var all = grid.querySelectorAll(".evp-card");
    for (var i = 0; i < all.length; i++) all[i].disabled = true;
  }

  /* 判定完只留一颗「继续」：结果写回原来那行 eventResult，收起面板 */
  function evFinish(msg) {
    var box = $("eventPlay");
    var el = $("eventResult");
    el.textContent = msg;
    el.classList.add("on");
    var btn = $("btnEventGo");
    btn.hidden = false;
    btn.textContent = "继续";
    btn.onclick = function () {
      if (box) { box.hidden = true; box.innerHTML = ""; }
      var d = eventDone;
      eventDone = null;
      if (d) d();
    };
  }

  function openEventName(name) {
    var ev = null;
    for (var i = 0; i < EVENTS.length; i++) if (EVENTS[i].name === name) ev = EVENTS[i];
    if (!ev) return null;
    eventDone = function () {};
    showEvent(ev);
    return ev.name;
  }

  function openEvent(done) {
    eventDone = done;
    showEvent(pickEvent());
  }

  function showEvent(ev) {

    $("eventIcon").textContent = ev.icon;
    $("eventIcon").classList.toggle("egg", !!ev.egg);
    $("eventName").textContent = ev.name;
    $("eventText").textContent = ev.text;
    $("eventResult").textContent = "";
    $("eventResult").classList.remove("on");

    var btn = $("btnEventGo");
    var box = $("eventPlay");
    box.hidden = true;
    box.innerHTML = "";
    btn.hidden = false;
    btn.textContent = ev.battle ? "迎战" : "看看会发生什么";

    if (ev.game) {
      /* 带小游戏的事件：按钮先收起来，让玩家在面板上做选择 */
      btn.hidden = true;
      ev.game();
    } else {
      btn.onclick = function () {
        if (ev.battle) {
          eventDone = null;
          startTrial();
          return;
        }
        var msg = ev.apply ? ev.apply() : "";
        $("eventResult").textContent = msg;
        $("eventResult").classList.add("on");
        btn.textContent = "继续";
        btn.onclick = function () {
          var d = eventDone;
          eventDone = null;
          if (d) d();
        };
      };
    }

    show("s-event");
  }

  function startTrial() {
    var dg = RUN.dg;
    dg.lastType = "trial";
    var jobs = [];
    var used = {};
    for (var i = 0; i < 3; i++) {
      var w = pickWord(used);
      used[w.w] = 1;
      jobs.push({ kind: "elite", w: w.w, m: w.m, p: w.p, ipa: w.ipa });
    }
    startBattle(jobs);
  }

  /* ---------------- 结算 ---------------- */

  function showResult(survived, extra) {
    extra = extra || {};
    checkAchievements({
      survived: survived,
      clean: survived && RUN.leaked === 0,
      finishedRound: !!extra.finishedRound
    });
    var acc = RUN.kills + RUN.leaked > 0
      ? Math.round((RUN.kills / (RUN.kills + RUN.leaked)) * 100) : 0;
    var avg = RUN.times.length
      ? RUN.times.reduce(function (a, b) { return a + b; }, 0) / RUN.times.length / 1000 : 0;

    var isLevels = RUN.mode === "levels";
    var isDaily = RUN.mode === "daily";
    var isFree = RUN.mode === "free";

    $("resultEyebrow").textContent = isFree
      ? "自由练习 · 第 " + RUN.level + " 关 · " + freeKindName(RUN.dg ? RUN.dg.lastType : "")
      : isDaily
      ? "今日挑战 · " + (RUN.daily ? RUN.daily.name : "")
      : isLevels
        ? (survived ? "第 " + RUN.level + " 关 · 通过" : "第 " + RUN.level + " 关 · 失守")
        : "深渊 · 深度 " + (RUN.dg ? RUN.dg.depth : 0);

    $("resultKills").textContent = RUN.score;
    $("resultUnit").textContent = "分";

    var stars = extra.stars || 0;
    var starRow = $("starRow");
    Array.prototype.forEach.call(starRow.children, function (el, i) {
      el.classList.toggle("on", i < stars);
    });
    starRow.style.display = isLevels && survived ? "flex" : "none";

    var parts = [];
    if (isFree) {
      if (extra.note) parts.push(extra.note);
      parts.push("击毁 " + RUN.kills + " · 漏 " + RUN.leaked);
      parts.push("不计星级、不给金币 · 打错的词照常进错词本");
    } else if (isDaily) {
      parts.push("击毁 " + RUN.kills + " · 漏 " + RUN.leaked);
      if (RUN.hpBonus) parts.push("血量奖励 +" + RUN.hpBonus);
      parts.push(extra.isBest
        ? "刷新了今天的最好成绩"
        : "今天最好 " + (extra.best || 0) + " 分");
      if (RUN.dailyIsBest === false && extra.best) parts.push("再打一次试试超过它");
    } else if (isLevels && survived && extra.finishedRound) {
      parts.push("一轮全部打完！下一轮速度提升，遗物清空");
    } else if (isLevels) {
      parts.push("击毁 " + RUN.kills + " · 漏 " + RUN.leaked);
      if (RUN.hpBonus) parts.push("血量奖励 +" + RUN.hpBonus);
      if (RUN.goldBonus) parts.push("金币 +" + RUN.goldBonus);
      if (RUN.carry.length && survived) parts.push("漏的 " + RUN.carry.length + " 个词下一关开头重考");
      if (survived) parts.push("存下 " + RUN.gold + " 金币，下一关接着花");
      if (!survived) {
        parts.push("重试时先考漏词");
        if (typeof RUN.goldAtStart === "number") parts.push("金币退回 " + RUN.goldAtStart);
      }
    } else {
      parts.push("击毁 " + RUN.kills + " · 漏 " + RUN.leaked);
      parts.push("金币 " + RUN.gold + " · 遗物 " + RUN.relics.length);
    }
    $("resultSub").textContent = parts.join(" · ");

    $("rAcc").textContent = acc + "%";
    $("rCombo").textContent = RUN.maxCombo;
    $("rSpeed").textContent = avg.toFixed(1) + "s";
    $("rLeak").textContent = RUN.leaked;

    var ul = $("reviewList");
    ul.innerHTML = "";
    var uniq = [], seen = {};
    (RUN.leaks || []).forEach(function (x) {
      if (!seen[x.w]) { seen[x.w] = 1; uniq.push(x); }
    });
    (RUN.missed || []).forEach(function (x) {
      if (!seen[x.w]) { seen[x.w] = 1; uniq.push(x); }
    });

    if (uniq.length) {
      $("reviewBlock").hidden = false;
      $("reviewTitle").textContent = "这几个没过";
      uniq.slice(0, 8).forEach(function (x) {
        var li = document.createElement("li");
        li.className = "review-row";
        li.tabIndex = 0;
        li.title = "点一下听发音";
        var b = document.createElement("b");
        b.textContent = x.w;
        var em = document.createElement("i");
        em.textContent = x.form || x.p || "";
        var sp = document.createElement("span");
        sp.textContent = x.m + (x.ipa ? "　/" + x.ipa + "/" : "");
        li.appendChild(b);
        li.appendChild(em);
        li.appendChild(sp);
        li.addEventListener("click", function () { speak(x.w, "replay"); });
        li.addEventListener("keydown", function (ev) {
          if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); speak(x.w, "replay"); }
        });
        ul.appendChild(li);
      });
    } else {
      $("reviewBlock").hidden = true;
    }

    /* 一键专练：把这几个词塞进重考名单，接着走 btnAgain 的出口
       （闯关模式开局先考漏词；深渊/每日只做回顾，不插队） */
    var train = $("btnTrainMissed");
    if (train) {
      train.hidden = !(uniq.length && isLevels);
      train.textContent = survived ? "下一关先考这些" : "重试先考这些";
      train.onclick = function () {
        RUN.carry = carryLeaks();
        if (RUN.mode === "levels") store.carryLeak = RUN.carry;
        save();
        $("btnAgain").click();
      };
    }

    /* 这几个词已经写进错词本了：给一条直达入口，
       免得一关过完就在结算页找不到它们。 */
    var bkBtn = $("btnBookResult");
    if (bkBtn) {
      bkBtn.hidden = !uniq.length;
      bkBtn.textContent = "这几个都存进错词本了 · 去看（共 " + (bookRows().wait.length + bookRows().done.length) + " 个）";
      if (!bkBtn.__bkBound) {
        bkBtn.__bkBound = 1;
        tapBind(bkBtn, function () { audio(); openBook(); });
      }
    }

    var label = "再来一局";
    if (isFree) label = "再练一批";
    else if (isDaily) label = "再打一次";
    else if (isLevels) label = survived ? "下一关" : "重试本关";
    $("againLabel").textContent = label;
    $("btnLevels").style.display = isLevels ? "" : "none";
    $("btnShare").hidden = !isDaily;

    G.afterResult = isFree ? "free" : isDaily ? "daily"
      : (isLevels ? (survived ? "next" : "retry") : "endless");

    /* 结算页直接把「带一件走」摆出来：选完再点任何出口都不会丢 */
    paintCarryPick(survived, extra);

    show("s-result");
  }

  /* ---------------- 首页 ---------------- */

  function renderHome() {
    syncCodexBadge();
    leaveDailyRng();
    var learned = 0, mastered = 0;
    WORDS.forEach(function (x) {
      var c = store.cards[x.w];
      if (c && c.seen) learned++;
      if (c && c.master >= 3) mastered++;
    });

    $("wordCount").textContent = BASE_WORDS.length;
    var ck = $("customKicker");
    if (ck) ck.textContent = (store.custom || []).length ? " + 自建 " + store.custom.length : "";

    /* 主线卡：固定 30 词一关，导词才会重排 */
    var lvDesc = $("lvModeDesc");
    if (lvDesc) {
      lvDesc.textContent = LEVELS.length + " 关，每关 " + levelWordTarget() + " 个词" +
        "；进关先选遗物，路上有营火、宝库、商人、随机事件" +
        (hasLevelRun() ? "　｜　上次停在 " + levelRunLabel() + "，进度和金币都存着" : "");
    }

    var cleared = 0, totalStars = 0;
    Object.keys(store.levels).forEach(function (k) {
      var r = store.levels[k];
      if (r.stars > 0) cleared++;
      totalStars += r.stars;
    });

    /* 深渊有存档就显示成「继续」，并把残血/遗物/分数亮出来 */
    var es = store.endless;
    if (hasEndlessSave()) {
      var dd = (es.dg.depth || 0);
      $("endlessTag").textContent = "继续";
      $("endlessName").textContent = "第 " + (dd + 1) + " 层";
      $("endlessDesc").textContent =
        "血 " + es.hp + "/" + es.maxHp +
        " · 遗物 " + (es.relics || []).length + "/" + (es.relicCap || 8) +
        " · " + (es.score || 0) + " 分 · 点这里接着往上爬";
      $("btnEndlessNew").hidden = false;
    } else {
      $("endlessTag").textContent = "深渊";
      $("endlessName").textContent = "纯地牢，往下爬";
      $("endlessDesc").textContent = "没有关卡，房间一直往下开，看你能撑到第几层";
      $("btnEndlessNew").hidden = true;
    }

    /* 今日挑战：日期一过就自动换名，成绩归零重算 */
    var seed = dailySeed();
    var drec = store.daily;
    $("dailyName").textContent = dailyName(seed);
    if (drec && drec.date === todayKey() && drec.best > 0) {
      $("dailyTag").textContent = "今日 · 最好 " + drec.best;
      $("dailyDesc").textContent = "今天跑了 " + drec.runs + " 次 · 全服同一张图，再刷一次？";
    } else {
      $("dailyTag").textContent = "今日挑战";
      $("dailyDesc").textContent = "全服同一张地图、同一批词，今天还没打";
    }
    leaveDailyRng();

    $("titleName").textContent = ownedTitle();
    var achDone = 0;
    ACH.forEach(function (a) { if (store.ach[a.id]) achDone++; });
    $("achCount").textContent = achDone + "/" + ACH.length;

    var mini = $("miniStats");
    mini.innerHTML = "";
    [
      ["碰过", learned],
      ["掌握", mastered],
      ["通关", cleared + "/" + LEVELS.length],
      ["总星", totalStars]
    ].forEach(function (row) {
      var s = document.createElement("span");
      var b = document.createElement("b");
      b.textContent = row[1];
      s.appendChild(document.createTextNode(row[0] + " "));
      s.appendChild(b);
      mini.appendChild(s);
    });
    paintDueAndToday();
    bookCountSync();
    /* 战斗中记进错词本的词：战斗里不打断，回到首页这里提一句 */
    var bn = $("bookNotice");
    if (bn) {
      var bp = bookPendingWords();
      if (bp.length) {
        bn.hidden = false;
        bn.textContent = "错词本刚进 " + bp.length + " 个词（" + bp.slice(0, 4).join("、") +
          (bp.length > 4 ? " 等" : "") + "）· 点上面的「错词本」去练";
      } else {
        bn.hidden = true;
      }
    }
    if ($("customCount")) $("customCount").textContent = (store.custom || []).length;

    /* 易漏词榜：按每张词卡的漏词次数排序，点一下听发音 */
    var leakRows = [];
    WORDS.forEach(function (x) {
      var c = store.cards[x.w];
      if (c && c.lapses > 0) leakRows.push({ w: x.w, m: x.m, n: c.lapses });
    });
    leakRows.sort(function (a, b) { return b.n - a.n; });
    var leakTop = leakRows.slice(0, 10);
    var lb = $("leakBoard");
    if (leakTop.length) {
      lb.hidden = false;
      var ll = $("leakList");
      ll.innerHTML = "";
      leakTop.forEach(function (r, i) {
        var li = document.createElement("li");
        li.innerHTML =
          '<i class="lk-rank">' + (i + 1) + "</i>" +
          '<b class="lk-word">' + r.w + "</b>" +
          '<span class="lk-m">' + r.m + "</span>" +
          '<em class="lk-n">漏 ' + r.n + " 次</em>";
        li.addEventListener("click", function () {
          audio();
          li.classList.remove("lk-hit");
          void li.offsetWidth;
          li.classList.add("lk-hit");
          speak(r.w, "replay");
        });
        ll.appendChild(li);
      });
      $("leakTip").textContent =
        "一共漏过 " + leakRows.length + " 个词 · 点任意一行听发音";
    } else {
      lb.hidden = true;
    }
  }

  /* ---------------- 屏幕 ---------------- */

  /* ---------------- 新手指引：一段自己放给自己看的动画 ----------------
     不需要玩家操作，就是演示一遍「词往下掉 → 过半场亮首字母 → 逐字敲 →
     击碎」，循环播放，随时可以跳过。 */

  var TUT = {
    on: false,
    t0: 0,
    raf: 0,
    phase: -1,
    typed: -1,
    hinted: null,
    boomed: false,
    word: { w: "abolish", m: "废除；取消", p: "v.", ipa: "əˈbɒlɪʃ", dmg: 14 }
  };

  /* 时间轴（毫秒）：落下来 → 过半场亮首字母 → 一个字一个字敲 → 击碎 → 重来 */
  var TUT_T = { drop: 1150, hint: 1150, type: 2050, step: 150, boom: 3250, reset: 4950 };

  var TUT_CAPS = [
    "词自己在往下掉。在它落到红线之前，把它敲出来。",
    "一开始只给你释义 —— 过半场才亮首字母。",
    "看中文，一个字母一个字母地敲。没有选项，也不给提示。",
    "敲完整个词就是一次伤害，词被击碎。"
  ];

  function tutSetPhase(i) {
    if (TUT.phase === i) return;
    TUT.phase = i;
    $("tutCap").textContent = TUT_CAPS[i] || TUT_CAPS[0];
    var dots = $("tutDots").children;
    for (var k = 0; k < dots.length; k++) dots[k].classList.toggle("on", k === i);
  }

  /* 画字槽：敲过的显示字母，没敲的留一个点，正等着敲的那个点会闪 */
  function tutPaint(n, hinted) {
    var slots = $("tutSlots").children;
    for (var i = 0; i < slots.length; i++) {
      var s = slots[i], ch = s.getAttribute("data-ch");
      var isTyped = i < n;
      var isNext = i === n && n < TUT.word.w.length;
      var isHint = !isTyped && i === 0 && n === 0 && hinted;

      s.className = (isTyped ? "t" : "r") + (isNext ? " next" : "") + (isHint ? " hint" : "");
      if (isTyped) s.textContent = ch;
      else if (isHint) s.textContent = ch;
      else s.textContent = "·";
      if (isTyped && i === n - 1) {
        s.classList.add("just");
        (function (el) {
          setTimeout(function () { el.classList.remove("just"); }, 200);
        })(s);
      }
    }
  }

  function tutBuild() {
    var slots = $("tutSlots");
    slots.innerHTML = "";
    TUT.word.w.split("").forEach(function (ch) {
      var sp = document.createElement("span");
      sp.className = "r";
      sp.setAttribute("data-ch", ch);
      sp.textContent = "·";
      slots.appendChild(sp);
    });

    var card = $("tutCard");
    card.classList.remove("dead", "hinted");
    card.style.transform = "translate(-50%, -90px)";
    $("tutDmg").classList.remove("on");
    $("tutHp").style.width = "100%";

    TUT.typed = -1;
    TUT.hinted = null;
    TUT.boomed = false;
    TUT.phase = -1;
    tutSetPhase(0);
  }

  function tutTick(now) {
    if (!TUT.on) return;

    var t = now - TUT.t0;
    var stage = $("tutStage");
    var card = $("tutCard");
    var H = stage.clientHeight || 300;

    /* 起点在画面上方，落到红线（舞台中线）时正好「过半场」 */
    var startY = -90;
    var midY = H * 0.5 - 34;
    var endY = midY + 16;   /* 停在底线之上，别跟「漏词」混了 */
    var y;

    if (t < TUT_T.drop) {
      var k = Math.max(0, Math.min(1, t / TUT_T.drop));
      y = startY + (midY - startY) * (1 - Math.pow(1 - k, 3));   /* 越掉越快 */
    } else if (t < TUT_T.boom) {
      var k2 = Math.min(1, (t - TUT_T.drop) / (TUT_T.boom - TUT_T.drop));
      y = midY + (endY - midY) * k2;                              /* 打字时继续慢慢压 */
    } else {
      y = endY;
    }
    card.style.transform = "translate(-50%, " + y.toFixed(1) + "px)";

    tutSetPhase(t < TUT_T.drop ? 0 : t < TUT_T.type ? 1 : t < TUT_T.boom ? 2 : 3);

    /* 过半场，首字母亮出来 */
    var hinted = t >= TUT_T.hint;
    var total = TUT.word.w.length;
    var n = t < TUT_T.type ? 0 :
      Math.min(total, 1 + Math.floor((t - TUT_T.type) / TUT_T.step));

    if (n !== TUT.typed || hinted !== TUT.hinted) {
      TUT.typed = n;
      TUT.hinted = hinted;
      tutPaint(n, hinted);
      if (hinted && n === 0) card.classList.add("hinted");
    }

    /* 敲完最后一下：击碎 */
    if (t >= TUT_T.boom && !TUT.boomed) {
      TUT.boomed = true;
      card.classList.add("dead");
      $("tutHp").style.width = "0%";
      $("tutDmg").classList.add("on");
    }

    /* 放完一遍，重头再放 */
    if (t >= TUT_T.reset) {
      tutBuild();
      TUT.t0 = now;
    }
  }

  function tutLoop(now) {
    if (!TUT.on) return;
    tutTick(now);
    if (TUT.on) TUT.raf = requestAnimationFrame(tutLoop);
  }

  function startTut() {
    TUT.on = true;
    tutBuild();
    TUT.t0 = (window.performance && performance.now) ? performance.now() : Date.now();
    show("s-tut");
    if (TUT.raf) cancelAnimationFrame(TUT.raf);
    TUT.raf = requestAnimationFrame(tutLoop);
  }

  function stopTut() {
    TUT.on = false;
    if (TUT.raf) cancelAnimationFrame(TUT.raf);
    TUT.raf = 0;
  }

  /* 本机已经有进度就别再弹教学（老玩家不需要），首页留了「看一遍教学」 */
  function hasProgress() {
    return Object.keys(store.cards).length > 0 ||
      Object.keys(store.levels).length > 0 ||
      !!store.endless ||
      (store.progress && (store.progress.unlocked || 1) > 1);
  }

  function finishTut() {
    stopTut();
    if (!store.tut) { store.tut = 1; save(); }
    renderHome();
    show("s-home");
    measure();
  }

  var pendingSW = null;          /* 已装好、等待接管的新版本 SW */
  var updateDismissed = false;
  var updateRequested = false;
  var updateReloading = false;

  function updateSafeScreen() {
    var s = document.querySelector(".screen.is-active");
    return !!s && (s.id === "s-home" || s.id === "s-map");
  }
  function paintUpdateBar() {
    var bar = $("updateBar");
    if (!bar) return;
    bar.hidden = !(pendingSW && !updateDismissed && updateSafeScreen());
  }
  function queueUpdateWorker(worker) {
    if (!worker) return;
    pendingSW = worker;
    paintUpdateBar();
  }
  function bindUpdateRegistration(reg) {
    function watchWorker(worker) {
      if (!worker) return;
      worker.addEventListener("statechange", function () {
        if (worker.state === "installed" && navigator.serviceWorker.controller) queueUpdateWorker(worker);
      });
      if (worker.state === "installed" && navigator.serviceWorker.controller) queueUpdateWorker(worker);
    }
    if (reg.waiting) queueUpdateWorker(reg.waiting);
    if (reg.installing) watchWorker(reg.installing);
    reg.addEventListener("updatefound", function () { watchWorker(reg.installing); });
  }
  function applyUpdate() {
    if (!pendingSW) return;
    /* 先把当前 store 落盘，再让等待中的 SW 接管；不重开就不会丢对局或进度 */
    try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (e) {}
    updateRequested = true;
    var worker = pendingSW;
    pendingSW = null;
    paintUpdateBar();
    worker.postMessage({ type: "SKIP_WAITING" });
  }

  /* 屏切换按 DOM 里实际的 .screen 走，不再手写 id 清单：
     以前清单是写死的，新加的屏（s-free）忘了登记，切过去就是一片空白 */
  var SCREEN_CACHE = null;
  function screenNodes() {
    if (!SCREEN_CACHE || !SCREEN_CACHE.length) SCREEN_CACHE = document.querySelectorAll(".screen");
    return SCREEN_CACHE;
  }
  function show(id) {
    var all = screenNodes();
    var hit = null;
    for (var i = 0; i < all.length; i++) {
      var on = all[i].id === id;
      if (on) hit = all[i];
      all[i].classList.toggle("is-active", on);
    }
    /* 兜底：id 写错或屏不在文档里时，退回首页，绝不留一屏空白 */
    if (!hit) {
      for (var j = 0; j < all.length; j++) {
        if (all[j].id === "s-home") { all[j].classList.add("is-active"); break; }
      }
    }
    paintUpdateBar();
  }

  function startRun(mode) {
    RUN.mode = mode;
    RUN.active = true;
    /* 上一关漏的词：内存里有就用，刷新过页面就从存档捡回来，
       只影响「闯关」模式，深渊不接这一手 */
    RUN.carry = mode === "levels" ? (store.carryLeak || []).slice(0, 8) : [];

    /* 上一关结算时挑好的那件：内存里没有就从存档捡回来
       （中途回首页、甚至关掉页面再来，都不该丢掉） */
    if (!RUN.carryRelic && store.carry && store.carry.id) {
      RUN.carryRelic = store.carry.id;
      RUN.carryFrom = store.carry.from || 0;
    }

    if (mode === "levels") showLevelSelect();
    else startEndless();
  }

  /* ---------------- 屏幕键盘（触屏） ---------------- */

  var isTouch = window.matchMedia("(pointer: coarse)").matches ||
    (("ontouchstart" in window) && !window.matchMedia("(pointer: fine)").matches) ||
    /[?&]touch=1/.test(location.search);

  var KB_ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];

  function buildKeyboard() {
    var box = $("keyboard");
    if (!box || box.children.length) return;

    KB_ROWS.forEach(function (row, ri) {
      var r = document.createElement("div");
      r.className = "kb-row";
      if (ri === 1) r.style.padding = "0 4%";
      if (ri === 2) r.style.padding = "0 11%";

      for (var i = 0; i < row.length; i++) {
        var b = document.createElement("button");
        b.className = "kb-key";
        b.type = "button";
        b.dataset.k = row.charAt(i);
        b.textContent = row.charAt(i);
        b.addEventListener("pointerdown", onKeyPress);
        r.appendChild(b);
      }
      box.appendChild(r);
    });

    box.classList.add("is-shown");
  }

  function onKeyPress(e) {
    e.preventDefault();
    handleChar(this.dataset.k);
  }

  function updateKeyHint() {
    var box = $("keyboard");
    if (!box || !box.classList.contains("is-shown")) return;
    var next = G.locked && G.locked.revealed ? G.locked.word.charAt(G.typed.length) : "";
    var keys = box.querySelectorAll(".kb-key");
    for (var i = 0; i < keys.length; i++) {
      keys[i].classList.toggle("hint", next !== "" && keys[i].dataset.k === next);
    }
  }

  /* ---------------- 暂停 / 退出 ---------------- */

  var quitPaused = false;
  var quitPauseAt = 0;

  function pauseBattle() {
    if (!G.running) return false;
    G.running = false;
    cancelAnimationFrame(G.raf);
    return true;
  }

  function resumeBattle() {
    if (G.running) return;
    G.running = true;
    G.lastT = 0;
    G.raf = requestAnimationFrame(loop);
  }

  /* ---------------- 暂停 / 恢复 ----------------
     暂停时 loop 停了，但所有「几秒后发生」的时间戳还挂在绝对时钟上。
     切后台 10 秒再回来，词魔的招已经放了、蛋孵完了、墨渍也过期了——
     玩家什么都没看到就吃了亏。恢复时把暂停时长统一补回这些 deadline。 */
  var pauseStartAt = 0;

  function shiftDeadlines(ms) {
    if (!(ms > 0)) return;
    if (G.bossNext) G.bossNext += ms;
    if (G.bossCast && G.bossCast.at) G.bossCast.at += ms;
    ["rageUntil", "blackoutUntil", "slowUntil", "fogUntil", "freeze"].forEach(function (k) {
      if (G[k]) G[k] += ms;
    });
    if (G.nest) {
      if (G.nest.nextAt) G.nest.nextAt += ms;
      if (G.nest.armedAt) G.nest.armedAt += ms;
      if (G.nest.startedAt) G.nest.startedAt += ms;
    }
    if (RUN.buffs) {
      if (RUN.buffs.slowUntil) RUN.buffs.slowUntil += ms;
      if (RUN.buffs.fastUntil) RUN.buffs.fastUntil += ms;
    }
    G.enemies.forEach(function (e) {
      if (e.bornAt) e.bornAt += ms;      /* 再生「出生满 6 秒」也按暂停前的进度算 */
      if (e.inkUntil) e.inkUntil += ms;
      if (e.lockAt) e.lockAt += ms;      /* 已锁定的词：击杀耗时不要算进暂停时长 */
    });
  }

  /* 把暂停状态彻底收掉：遮罩、按钮、陈旧的暂停起点。
     离开战斗时不清，下一局开场就会顶着一层「已暂停」且点了没反应。 */
  function clearPauseState() {
    pauseStartAt = 0;
    var layer = $("pauseLayer");
    if (layer) layer.hidden = true;
    var bp = $("btnPause");
    if (bp) bp.classList.remove("is-on");
  }

  function pauseGame(auto) {
    if (!G.running) return false;
    pauseStartAt = performance.now();
    pauseBattle();
    var layer = $("pauseLayer");
    if (layer) {
      layer.hidden = false;
      var t = layer.querySelector("b");
      if (t) t.textContent = auto ? "已切到后台" : "已暂停";
    }
    var bp = $("btnPause");
    if (bp) bp.classList.add("is-on");
    return true;
  }

  function resumeGame() {
    if (G.running) return false;
    if (pauseStartAt) {
      shiftDeadlines(performance.now() - pauseStartAt);
    }
    clearPauseState();
    resumeBattle();
    try { if (ghost) ghost.focus({ preventScroll: true }); } catch (e) {}
    return true;
  }

  function askQuit() {
    if (!$("modalQuit").hidden) return;
    var endless = RUN.mode === "endless" && RUN.active;
    var depth = RUN.dg ? (RUN.dg.depth || 0) : 0;
    $("quitTitle").textContent = endless ? "离开深渊？" : "放弃这一局？";
    $("quitText").textContent = endless
      ? "进度会存下来，下次点「深渊」从第 " + (depth + 1) + " 层接着爬。正在打的这个房间要重打一遍。"
      : "这一局的层数、遗物和分数会清空。已经背过的词记在词库里，不会丢。";
    $("btnLeave").textContent = endless ? "保存并离开" : "退出";
    quitPaused = pauseBattle();
    quitPauseAt = quitPaused ? performance.now() : 0;
    $("modalQuit").hidden = false;
  }

  function closeQuit() {
    $("modalQuit").hidden = true;
    if (quitPaused) {
      var ms = quitPauseAt ? performance.now() - quitPauseAt : 0;
      quitPaused = false;
      quitPauseAt = 0;
      shiftDeadlines(ms);
      resumeBattle();
    }
    quitPauseAt = 0;
  }

  function abandonRun() {
    $("modalQuit").hidden = true;
    quitPaused = false;
    quitPauseAt = 0;
    G.running = false;
    clearPauseState();   /* 暂停中退出：遮罩 / 按钮 / 暂停起点一起收，别留给下一局 */
    cancelAnimationFrame(G.raf);
    hushSpeak();
    G.enemies.forEach(function (e) { e.el.remove(); });
    G.enemies = [];
    G.pending = [];
    unlock();
    RUN.active = false;
    RUN.dg = null;
    /* 主动放弃整局：结算时挑的那件也不留了 */
    RUN.carryRelic = null;
    RUN.carryInit = false;
    store.carry = null;
    store.carryLeak = null;   /* 主动放弃整局，重考名单也不留了 */
    store.goldRun = null;
    save();
    renderHome();
    show("s-home");
  }

  /* ---------------- 事件 ---------------- */

  $("btnAbyss").addEventListener("click", function () { audio(); startRun("levels"); });
  $("btnEndless").addEventListener("click", function () {
    audio();
    if (hasEndlessSave()) resumeEndless();
    else startRun("endless");
  });
  $("btnTutSkip").addEventListener("click", function () { audio(); finishTut(); });
  $("btnTutGo").addEventListener("click", function () { audio(); finishTut(); });
  $("btnTut").addEventListener("click", function () { audio(); startTut(); });

  $("btnDaily").addEventListener("click", function () { startDaily(); });

  $("btnAch").addEventListener("click", function () { audio(); openAch(); });
  $("btnAchClose").addEventListener("click", closeAch);
  $("modalAch").addEventListener("click", function (e) {
    if (e.target === $("modalAch")) closeAch();
  });

  $("btnShare").addEventListener("click", function () {
    var txt = dailyShareText();
    var done = function () { $("btnShare").textContent = "已复制"; setTimeout(function () { $("btnShare").textContent = "复制成绩"; }, 1400); };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(done, done);
        return;
      }
    } catch (e) {}
    var ta = document.createElement("textarea");
    ta.value = txt;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta);
    done();
  });

  $("btnEndlessNew").addEventListener("click", function () {
    audio();
    clearEndless();
    startRun("endless");
  });

  $("btnAgain").addEventListener("click", function () {
    if (G.afterResult === "next") {
      nextLevel();          /* 带哪件遗物已经在结算页选好了 */
      return;
    }
    else if (G.afterResult === "daily") startDaily();
    else if (G.afterResult === "retry") startLevel(RUN.level);
    else if (G.afterResult === "free") startFree();
    else startRun("endless");
  });

  $("btnLevels").addEventListener("click", showLevelSelect);
  if ($("btnFree")) tapBind($("btnFree"), function () { audio(); openFree(); });
  if ($("btnFreeBack")) tapBind($("btnFreeBack"), function () { audio(); show("s-home"); renderHome(); });
  if ($("btnFreeGo")) tapBind($("btnFreeGo"), function () { audio(); startFree(); });

  $("btnRelicBook").addEventListener("click", function () { audio(); openRelics(); });
  /* 点技能按钮不要抢走键盘焦点：手机上会把软键盘收起来，桌面上焦点一离开 ghost
     后续打字/回车就散了。pointerdown 拦掉默认聚焦，click 照常触发。 */
  $("skillBtn").addEventListener("pointerdown", function (e) {
    if (e && e.preventDefault) e.preventDefault();
  });
  $("skillBtn").addEventListener("click", function () { audio(); castSkill(); });
  $("btnSkillBook").addEventListener("click", function () { audio(); openSkillSheet(); });
  $("btnSkillClose").addEventListener("click", closeSkillSheet);
  $("modalSkill").addEventListener("click", function (e) {
    if (e.target === $("modalSkill")) closeSkillSheet();
  });
  $("rewardSkip").addEventListener("click", function () { audio(); skipSkillUpgrade(); });
  $("btnRelicsClose").addEventListener("click", closeRelics);
  $("modalRelics").addEventListener("click", function (e) {
    if (e.target === $("modalRelics")) closeRelics();
  });
  $("battleRelics").addEventListener("click", function () { openRelics(); });

  $("btnShopLeave").addEventListener("click", function () {
    sfx.win();
    closeShop();
  });

  $("btnHome").addEventListener("click", function () {
    G.running = false;
    cancelAnimationFrame(G.raf);
    G.enemies.forEach(function (e) { e.el.remove(); });
    G.enemies = [];
    renderHome();
    show("s-home");
  });

  $("btnBackBattle").addEventListener("click", askQuit);

  /* 暂停：默认按钮手动暂停；切到后台（隐藏标签页/切 App）自动暂停并盖层，
     回来时把暂停时长补回倒计时，不让玩家在后台吃亏。 */
  $("btnPause").addEventListener("click", function () {
    if (G.running) pauseGame(false);
    else if (!$("pauseLayer").hidden) resumeGame();
  });
  $("pauseLayer").addEventListener("click", function () { resumeGame(); });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden && G.running && $("s-game").classList.contains("is-active")) {
      pauseGame(true);
    }
  });

  function paintSound() {
    var b = $("btnSound");
    if (!b) return;
    var on = store.sound !== 0;
    b.textContent = on ? "🔊" : "🔇";
    b.setAttribute("aria-label", on ? "声音：开" : "声音：关");
    b.setAttribute("aria-pressed", on ? "true" : "false");
    b.title = on
      ? ("语音：" + (speakVoiceName || "本机音色") + (speakDegraded ? "（中文音色读英文 · 离线）" : "（本地英文音色）"))
      : "已静音";
    b.classList.toggle("is-off", !on);
  }
  $("btnSound").addEventListener("click", function () {
    store.sound = store.sound === 0 ? 1 : 0;
    if (store.sound === 0) {
      hushSpeak(0);                 /* 静音要掐掉当前和已排队的语音 */
    } else {
      /* 静音期间引擎可能被系统挂起：开声时整体重开一枪，别让「刚开声还是没声」 */
      resetSpeech("unmute");
      audio();
    }
    save();
    paintSound();
  });
  paintSound();

  /* ---------------- 画风：霓虹 / 像素（双主题并存） ----------------
     只换皮不换逻辑：所有皮肤差异都写在 html[data-skin] 下，
     存档记住选择，切换即时生效，不改任何游戏状态。 */

  function applySkin(quiet) {
    var s = store.skin === "pixel" ? "pixel" : "neon";
    document.documentElement.setAttribute("data-skin", s);
    var bn = $("btnSkinNeon"), bp = $("btnSkinPixel");
    if (bn) bn.classList.toggle("is-on", s === "neon");
    if (bp) bp.classList.toggle("is-on", s === "pixel");
    if (!quiet) {
      try { skillFlash(s === "pixel" ? "画风：像素地牢（16-bit）" : "画风：霓虹地牢"); } catch (_) {}
    }
  }
  function pickSkin(s) {
    if (s !== "pixel" && s !== "neon") return;
    if (store.skin === s) {
      /* 点当前画风也给一句回话，不然看着像按钮坏了 */
      try { skillFlash(s === "pixel" ? "现在就是像素地牢" : "现在就是霓虹地牢"); } catch (_) {}
      return;
    }
    store.skin = s;
    save();
    applySkin();
  }
  if ($("btnSkinNeon")) $("btnSkinNeon").addEventListener("click", function () { audio(); pickSkin("neon"); });
  if ($("btnSkinPixel")) $("btnSkinPixel").addEventListener("click", function () { audio(); pickSkin("pixel"); });
  applySkin(true);

  /* ---------------- 记忆点 + 词灵图鉴 ----------------
     记忆点只在复习里产出：认对一个 +2，每天封顶 20。
     它不进战力、不换金币，只用来在图鉴里刷存在感。 */

  function memDayKey() {
    var d = new Date();
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }
  function memRoll() {
    var k = memDayKey();
    if (!store.mem) store.mem = { n: 0, day: k, today: 0 };
    if (store.mem.day !== k) { store.mem.day = k; store.mem.today = 0; }
    return store.mem;
  }
  var MEM_CAP = 20;
  /* 记忆点攒够换称号，纯装饰，不进战力 */
  var MEM_TITLES = [
    { at: 0, name: "孵蛋的人" },
    { at: 40, name: "喂养员" },
    { at: 120, name: "图鉴收藏家" },
    { at: 240, name: "词灵牧人" }
  ];
  function memTitle(n) {
    var t = MEM_TITLES[0], nx = null;
    for (var i = 0; i < MEM_TITLES.length; i++) {
      if (n >= MEM_TITLES[i].at) t = MEM_TITLES[i];
      else if (!nx) nx = MEM_TITLES[i];
    }
    return { cur: t, next: nx };
  }



  /* ===== 自定义词单：一行一个词，贴进来就走同一套战斗/复习 ===== */
  var IMPORT_MAX = 200, CUSTOM_MAX = 500;
  function normWord(w) { return String(w || "").trim().toLowerCase(); }
  function knownWordSet() {
    var set = {};
    for (var i = 0; i < WORDS.length; i++) set[WORDS[i].w.toLowerCase()] = 1;
    return set;
  }
  /* 一行拆成 [词, 词性, 释义, 音标]：支持逗号、制表符、竖线，也支持「word 释义」 */
  function parseImportLine(raw) {
    var line = raw.replace(/\r/g, "").trim();
    if (!line || line.charAt(0) === "#") return null;
    var parts = line.indexOf("\t") >= 0 ? line.split("\t")
      : line.indexOf("|") >= 0 ? line.split("|")
      : line.split(",");
    parts = parts.map(function (x) { return x.trim(); });
    if (parts.length === 1) {
      var m = line.match(/^([A-Za-z][A-Za-z'\- ]*?)\s+(.+)$/);
      if (!m) return null;
      parts = [m[1], "", m[2], ""];
    }
    while (parts.length < 4) parts.push("");
    var w = normWord(parts[0]);
    if (!/^[a-z][a-z'\- ]{1,23}$/.test(w)) return null;
    var pos = parts[1].replace(/\.$/, "").toLowerCase();
    var mean = parts[2] || "";
    if (!mean) return null;
    var ipa = parts[3] || "";
    return [w, pos, mean, ipa];
  }
  function importWords(text) {
    var lines = String(text || "").split("\n");
    var have = knownWordSet();
    var mine = {};
    var added = [], dup = 0, bad = 0;
    if ((store.custom || []).length >= CUSTOM_MAX) {
      return { added: 0, dup: 0, bad: lines.length, capped: true };
    }
    for (var i = 0; i < lines.length; i++) {
      var raw = lines[i].trim();
      if (!raw || raw.charAt(0) === "#") continue;      /* 空行和注释行不计错误 */
      var row = parseImportLine(raw);
      if (!row) { bad++; continue; }
      if (have[row[0]] || mine[row[0]]) { dup++; continue; }
      if (added.length >= IMPORT_MAX || (store.custom.length + added.length) >= CUSTOM_MAX) { bad++; continue; }
      mine[row[0]] = 1;
      added.push(row);
    }
    if (added.length) {
      store.custom = (store.custom || []).concat(added);
      rebuildDeck();
      save();
    }
    return { added: added.length, dup: dup, bad: bad, total: (store.custom || []).length };
  }

  /* 首页两行：今天到期的词（一键开始）+ 今天干了多少 */
  function paintDueAndToday() {
    var row = $("dueRow"), btn = $("btnDue"), txt = $("dueText");
    if (row) {
      var ds = dueList();
      if (ds.length) {
        row.hidden = false;
        if (txt) txt.textContent = "今天还有 " + ds.length + " 个词该认一遍" +
          (ds.length > 3 ? " · 一次过 " + Math.min(6, ds.length) + " 个" : "");
        if (btn) btn.dataset.due = String(ds.length);
      } else {
        row.hidden = true;
      }
    }
    var line = $("todayLine");
    if (line) {
      var t = todayRoll();
      var bits = [];
      if (t.kills) bits.push("消灭 " + t.kills + " 词");
      if (t.reviewed) bits.push("复习 " + t.reviewed + " 个 · 认对 " + t.right);
      if (!bits.length) {
        line.hidden = true;
      } else {
        line.hidden = false;
        line.textContent = "今天 " + bits.join(" · ");
      }
    }
  }

  /* ===== 日结：今天消灭/复习多少，跨天清零 ===== */
  function todayRoll() {
    var k = memDayKey();
    var fresh = function () { return { day: k, kills: 0, reviewed: 0, right: 0, wrong: 0, bkRev: 0, bkWrong: 0, loop: 0, buffN: 0 }; };
    if (!store.today) store.today = fresh();
    if (store.today.day !== k) store.today = fresh();
    return store.today;
  }
  /* 复习日志：每次答完在当天那一行上 +1，跨天自然分成新的一行。
     只留最近 30 天，别让存档无限长。 */
  function revLogBump(book, ok) {
    var k = memDayKey();
    if (!store.revLog) store.revLog = {};
    var e = store.revLog[k];
    if (!e) e = store.revLog[k] = { r: 0, w: 0, b: 0, bw: 0 };
    e.r = (e.r | 0) + 1;
    if (!ok) e.w = (e.w | 0) + 1;
    if (book) {
      e.b = (e.b | 0) + 1;
      if (!ok) e.bw = (e.bw | 0) + 1;
    }
    var ks = Object.keys(store.revLog).sort();
    while (ks.length > 30) delete store.revLog[ks.shift()];
  }

  /* ===== 到期词：按间隔重复算出来的「今天该认一遍」，和漏词榜是两批词 ===== */
  var DUE_MAX = 60;
  function dueList() {
    var now = Date.now(), out = [];
    Object.keys(store.cards || {}).forEach(function (w) {
      var c = store.cards[w];
      if (!c) return;
      if (!deckHas(w)) return;               /* 词库里已经没有这个词了，不拿出来复习 */
      if (!c.master) return;                 /* 从没拼对过的不算到期 */
      if ((c.due || 0) > now) return;
      out.push({ w: w, due: c.due || 0, m: c.master });
    });
    out.sort(function (a, b) { return a.due - b.due; });
    return out.slice(0, DUE_MAX);
  }
  function rvDuePicks(n) {
    var rows = dueList();
    if (!rows.length) return rvPicks(n);
    return rows.slice(0, n).map(function (r) { return rvWord(r.w); })
      .filter(function (x) { return x && !x.gone; });
  }

  function memGain(k) {
    var m = memRoll();
    var room = MEM_CAP - (m.today || 0);
    if (room <= 0) return 0;
    var add = Math.min(room, k);
    m.today += add; m.n = (m.n || 0) + add;
    save();
    return add;
  }

  /* 词灵阶段：master 0 蛋、1-2 幼体、3-4 成体、5 闪光 */
  /* 词灵阶段：master 0 蛋、1-2 幼体、3-4 成体、5 闪光。
     四阶和战斗怪共用同一套 16×16 点阵，只换配色和造型，画风才统一 */
  var STAGE_COLOR = { egg: "#c3b4ff", baby: "#a698f7", adult: "#8b7cf6", shiny: "#a78bfa" };
  var STAGE_ACCENT = { shiny: "#ffd166" };

  function spriteStage(master) {
    if (master >= 5) return "shiny";
    if (master >= 3) return "adult";
    if (master >= 1) return "baby";
    return "egg";
  }
  var STAGE_NAME = { egg: "卵", baby: "幼体", adult: "成体", shiny: "闪光" };
  var STAGE_ORDER = ["egg", "baby", "adult", "shiny"];

  /* 图鉴精灵：canvas 里存 16×16 原始像素，显示尺寸交给 CSS（px = 放大倍数） */
  function spriteCanvas(stage, px) {
    var size = px || 3;
    var cv = document.createElement("canvas");
    cv.className = "sprite";
    cv.setAttribute("aria-hidden", "true");
    cv.style.width = (16 * size) + "px";
    cv.style.height = (16 * size) + "px";
    monPaint(cv, stage, STAGE_COLOR[stage] || STAGE_COLOR.adult, { accent: STAGE_ACCENT[stage] || "#ffe9a8" });
    return cv;
  }

  function ownedWords() {
    var out = [];
    var cards = store.cards || {};
    Object.keys(cards).forEach(function (w) {
      var c = cards[w];
      if (!c) return;
      if (!c.seen && !c.master) return;
      out.push({ w: w, master: c.master || 0, last: c.last || 0, ok: c.ok || 0, lapses: c.lapses || 0 });
    });
    out.sort(function (a, b) { return (b.master - a.master) || (b.last - a.last); });
    return out;
  }

  /* 首页「词灵 N」徽标：启动时也要对，不然重载后一直停在 0，像词灵丢了一样 */
  function syncCodexBadge() {
    var n = ownedWords().length;
    if ($("codexCount")) $("codexCount").textContent = n;
    if ($("codexCount2")) $("codexCount2").textContent = n + " 只";
  }

  function paintCodex() {
    var m = memRoll();
    var all = ownedWords();
    var counts = { egg: 0, baby: 0, adult: 0, shiny: 0 };
    all.forEach(function (x) { counts[spriteStage(x.master)]++; });
    syncCodexBadge();
    if ($("codexMem")) {
      var mt = memTitle(m.n || 0);
      $("codexMem").textContent = "记忆点 " + (m.n || 0) + " · 今日 " + (m.today || 0) + "/" + MEM_CAP +
        " · 称号「" + mt.cur.name + "」" +
        (mt.next ? " · 还差 " + (mt.next.at - (m.n || 0)) + " 点升「" + mt.next.name + "」" : " · 已到顶") +
        " · 复习认对一个 +2";
    }
    var stg = $("codexStages");
    if (stg) {
      stg.innerHTML = "";
      STAGE_ORDER.forEach(function (k) {
        var cell = document.createElement("div");
        cell.className = "codex-stage";
        cell.appendChild(spriteCanvas(k, 3));
        var nm = document.createElement("b");
        nm.textContent = STAGE_NAME[k];
        var ct = document.createElement("i");
        ct.textContent = counts[k] + " 只";
        cell.appendChild(nm);
        cell.appendChild(ct);
        stg.appendChild(cell);
      });
    }
    var list = $("codexList");
    if (!list) return;
    list.innerHTML = "";
    if (!all.length) {
      var em = document.createElement("p");
      em.className = "codex-empty";
      em.textContent = "还没有词灵。打一局、或者在复习里认对一个词，它就会孵出来。";
      list.appendChild(em);
      return;
    }
    all.slice(0, 60).forEach(function (x) {
      var it = rvWord(x.w);
      var row = document.createElement("div");
      row.className = "codex-row";
      row.appendChild(spriteCanvas(spriteStage(x.master), 2));
      var body = document.createElement("div");
      body.className = "codex-body";
      body.innerHTML = "<b>" + escapeHtml(x.w) + "</b><span>" + escapeHtml((it.m || "").split("；")[0]) +
        "</span><i>" + STAGE_NAME[spriteStage(x.master)] + " · 熟练 " + x.master + "/5</i>";
      row.appendChild(body);
      list.appendChild(row);
    });
  }

  function openCodex() {
    if (!$("modalCodex") || !$("modalCodex").hidden) return;
    paintCodex();
    $("modalCodex").hidden = false;
  }
  function closeCodex() {
    if ($("modalCodex")) $("modalCodex").hidden = true;
  }

  /* ---- 导入词单 ---- */
  function dropCustom(w) {
    var before = (store.custom || []).length;
    store.custom = (store.custom || []).filter(function (r) { return r[0] !== w; });
    if (store.custom.length === before) return;
    rebuildDeck();
    save();
  }
  function clearCustom() {
    if (!(store.custom || []).length) return;
    store.custom = [];
    rebuildDeck();
    save();
  }
  /* 词库变了就重排关卡；星级对不上新分组，清掉，掌握度与解锁数保留 */
  function rebuildDeck() {
    WORDS.length = 0;
    Array.prototype.push.apply(WORDS, BASE_WORDS.concat((store.custom || []).map(customToWord)));
    LEVELS = buildLevels();
    store.levels = {};
    store.lvCount = LEVELS.length;
    if (store.progress.unlocked > LEVELS.length) store.progress.unlocked = LEVELS.length;
  }
  function paintCustomList() {
    var box = $("customList"), clr = $("btnClearCustom");
    if (!box) return;
    var rows = store.custom || [];
    box.innerHTML = "";
    if (clr) { clr.hidden = !rows.length; clr.textContent = "清空自建词"; clr.dataset.armed = ""; }
    if (!rows.length) {
      box.innerHTML = '<p class="custom-empty">还没有自建词。上面贴一批，或者就用六级那 1037 个。</p>';
      return;
    }
    rows.forEach(function (r) {
      var row = document.createElement("div");
      row.className = "custom-row";
      var b = document.createElement("b"); b.textContent = r[0];
      var span = document.createElement("span"); span.textContent = (r[1] ? r[1] + " " : "") + (r[2] || "");
      var del = document.createElement("button");
      del.type = "button"; del.className = "custom-del"; del.textContent = "×";
      del.setAttribute("aria-label", "删掉 " + r[0]);
      del.addEventListener("click", function () {
        dropCustom(r[0]);
        paintCustomList();
        if ($("customCount")) $("customCount").textContent = store.custom.length;
        if ($("customKicker")) $("customKicker").textContent = store.custom.length ? " + 自建 " + store.custom.length : "";
        renderHome();
      });
      row.appendChild(b); row.appendChild(span); row.appendChild(del);
      box.appendChild(row);
    });
  }

  function openImport() {
    if (!$("modalImport") || !$("modalImport").hidden) return;
    var tip = $("importTip");
    if (tip) {
      var n = (store.custom || []).length;
      tip.textContent = n ? "词单里已有 " + n + " 个自建词" : "还没导入过";
    }
    paintCustomList();
    $("modalImport").hidden = false;
    if ($("importBox")) setTimeout(function () { $("importBox").focus(); }, 60);
  }
  function closeImport() { if ($("modalImport")) $("modalImport").hidden = true; }
  function doImport() {
    var box = $("importBox"), tip = $("importTip");
    if (!box) return;
    var r = importWords(box.value);
    if (r.capped) {
      if (tip) tip.textContent = "自建词上限 " + CUSTOM_MAX + " 个，先删一些再导";
      return;
    }
    if (tip) {
      tip.textContent = "这次进 " + r.added + " 个" +
        (r.dup ? " · 重复跳过 " + r.dup : "") +
        (r.bad ? " · 格式不对 " + r.bad + " 行" : "") +
        " · 词单共 " + r.total + " 个";
    }
    if (r.added) {
      box.value = "";
      paintCustomList();
      if ($("customCount")) $("customCount").textContent = (store.custom || []).length;
      if ($("customKicker")) $("customKicker").textContent = store.custom.length ? " + 自建 " + store.custom.length : "";
      renderHome();
    }
  }
  if ($("btnImport")) $("btnImport").addEventListener("click", function () { audio(); openImport(); });
  /* 首页与错词本这几颗按钮也走 tapBind：小红书/微信 WebView 只发 pointerup */
  if ($("btnBook")) tapBind($("btnBook"), function () { audio(); openBook(); });
  if ($("btnBkBack")) tapBind($("btnBkBack"), function () { audio(); show("s-home"); renderHome(); });
  if ($("btnBkTrain")) tapBind($("btnBkTrain"), function () { audio(); bookTrainWait(); });
  if ($("btnBkLoop")) tapBind($("btnBkLoop"), function () { audio(); bookSpellLoop(); });
  if ($("btnImportClose")) $("btnImportClose").addEventListener("click", closeImport);
  if ($("modalImport")) $("modalImport").addEventListener("click", function (e) {
    if (e.target === $("modalImport")) closeImport();
  });
  if ($("btnImportGo")) $("btnImportGo").addEventListener("click", function () { audio(); doImport(); });
  if ($("btnClearCustom")) $("btnClearCustom").addEventListener("click", function () {
    audio();
    var b = $("btnClearCustom");
    if (b.dataset.armed !== "1") { b.dataset.armed = "1"; b.textContent = "再点一次确认"; return; }
    clearCustom(); paintCustomList();
    if ($("customCount")) $("customCount").textContent = "0";
    if ($("customKicker")) $("customKicker").textContent = "";
    renderHome();
  });
  if ($("btnCodex")) $("btnCodex").addEventListener("click", function () { audio(); openCodex(); });
  if ($("btnDue")) $("btnDue").addEventListener("click", function () { audio(); rvOpen("due"); });
  if ($("btnCodexClose")) $("btnCodexClose").addEventListener("click", closeCodex);
  if ($("modalCodex")) $("modalCodex").addEventListener("click", function (e) {
    if (e.target === $("modalCodex")) closeCodex();
  });

  /* 触摸退格：默认关。打开后战斗里多一个 ⌫，和物理 Backspace 走同一个 backspace()。
     开关用 ?tb=1 / ?tb=0 落到存档里，之后不用再带参数。 */
  function paintBackBtn() {
    var b = $("btnBack");
    if (!b) return;
    b.hidden = !store.touchBack;
  }
  try {
    var tbParam = null;
    if (window.URLSearchParams && location.search) tbParam = new URLSearchParams(location.search).get("tb");
    if (tbParam === "1" || tbParam === "0") {
      store.touchBack = tbParam === "1" ? 1 : 0;
      save();
    }
  } catch (e) {}
  paintBackBtn();
  (function () {
    var b = $("btnBack");
    if (!b) return;
    var lastPointerAt = 0;
    function fire(e) {
      e.preventDefault();
      backspace();
    }
    b.addEventListener("pointerdown", function (e) {
      if (!e.pointerType || e.pointerType === "mouse") return;
      lastPointerAt = Date.now();
      fire(e);
    });
    /* 触屏 pointerdown 已经处理过，紧随其后的 click 就忽略；鼠标点按照常每次生效 */
    b.addEventListener("click", function (e) {
      if (Date.now() - lastPointerAt < 350) return;
      fire(e);
    });
  })();

  $("btnBackMap").addEventListener("click", function () { renderHome(); show("s-home"); });
  /* 地图上的「可复习」小条就是入口；进去后随时可退，退出回原来那张图 */
  if ($("dgReview")) $("dgReview").addEventListener("click", function () { if (RUN.dg) rvOpen(); });
  if ($("btnRvExit")) $("btnRvExit").addEventListener("click", function () { rvClose(true); });
  if ($("btnRvMap")) $("btnRvMap").addEventListener("click", function () { rvClose(false, "复习完成 · 回地图"); });
  if ($("btnRvNext")) $("btnRvNext").addEventListener("click", rvNext);
  $("btnBackDg").addEventListener("click", askQuit);
  $("btnStay").addEventListener("click", closeQuit);
  $("btnLeave").addEventListener("click", abandonRun);
  $("modalQuit").addEventListener("click", function (e) {
    if (e.target === $("modalQuit")) closeQuit();
  });

  var lastKeyAt = 0;

  document.addEventListener("keydown", function (e) {
    /* 邮箱/验证码这些输入框要能正常打字：一旦焦点在里面就直接放行，
       否则下面的 preventDefault 会把字母吃掉。
       注意 #ghost 是战场自己的隐藏键盘代理（开战就 focus 它），不是真的表单，
       必须继续走下面的逻辑——否则焦点在它上面时 Tab/回车全被吞掉，技能按不出来。 */
    var tg = e.target;
    var isFormField = tg && (
      tg.isContentEditable ||
      tg.tagName === "TEXTAREA" ||
      (tg.tagName === "INPUT" && tg !== ghost)
    );
    if (isFormField) return;

    if (e.metaKey || e.ctrlKey || e.altKey) return;

    if (e.key === "Escape") {
      if (TUT.on) { finishTut(); return; }
      if (!$("modalSkill").hidden) { closeSkillSheet(); return; }
      if (!$("modalRelics").hidden) { closeRelics(); return; }
      if (!$("modalAch").hidden) { closeAch(); return; }
      if (!$("modalQuit").hidden) { closeQuit(); return; }
      if ($("s-shop").classList.contains("is-active")) { closeShop(); return; }
      if ($("s-event").classList.contains("is-active")) return;
      if ($("s-game").classList.contains("is-active") ||
          $("s-map").classList.contains("is-active") ||
          $("s-dungeon").classList.contains("is-active")) {
        askQuit();
      }
      return;
    }

    if (e.key === "Backspace") {
      /* 只在战斗里接；输入框、商店、弹窗一律放行给系统 */
      if ($("s-game").classList.contains("is-active")) {
        e.preventDefault();
        if (!e.repeat) backspace();
      }
      return;
    }

    if ($("s-game").classList.contains("is-active") && (e.key === "Tab" || e.key === "Enter")) {
      if (!e.repeat) castSkill();
      e.preventDefault();
      return;
    }

    if (e.key.length === 1) {
      lastKeyAt = Date.now();
      handleChar(e.key);
      e.preventDefault();
    }
  });

  if (ghost) {
    ghost.addEventListener("input", function () {
      var v = ghost.value;
      ghost.value = "";
      if (Date.now() - lastKeyAt < 120) return;
      for (var i = 0; i < v.length; i++) handleChar(v.charAt(i));
    });
    field.addEventListener("pointerdown", function () {
      if (isTouch) return;
      try { ghost.focus({ preventScroll: true }); } catch (e) {}
    });
  }

  /* ---------------- 存档提示 ---------------- */

  function saveNote(msg, bad) {
    var el = $("saveNote");
    if (!el) return;
    el.textContent = msg;
    el.classList.toggle("bad", !!bad);
    clearTimeout(saveNote.t);
    saveNote.t = setTimeout(function () { el.textContent = ""; }, 7000);
  }

  /* 合并而不是覆盖：每个词留更熟的那份，关卡留更高分，
     这样「手机打了一半、电脑又打了一半」不会互相吃掉 */
  function mergeSave(incoming) {
    var added = 0, better = 0, i, w;

    var cards = incoming.cards || {};
    for (w in cards) {
      if (!Object.prototype.hasOwnProperty.call(cards, w)) continue;
      var b = cards[w];
      if (!b || typeof b !== "object") continue;
      var a = store.cards[w];
      if (!a) {
        store.cards[w] = Object.assign({}, b);
        added++;
        continue;
      }
      var aRank = (a.master || 0) * 100000 + (a.seen || 0);
      var bRank = (b.master || 0) * 100000 + (b.seen || 0);
      if (bRank > aRank) {
        store.cards[w] = Object.assign({}, b);
        better++;
      }
    }

    var levels = incoming.levels || {};
    for (var k in levels) {
      if (!Object.prototype.hasOwnProperty.call(levels, k)) continue;
      var lv = levels[k];
      if (!lv) continue;
      var cur = store.levels[k];
      if (!cur) { store.levels[k] = { score: lv.score || 0, stars: lv.stars || 0 }; continue; }
      cur.score = Math.max(cur.score || 0, lv.score || 0);
      cur.stars = Math.max(cur.stars || 0, lv.stars || 0);
    }

    /* 教学看过就不再看：哪台设备看过都算 */
    if (incoming.tut) store.tut = 1;

    var p = incoming.progress || {};
    store.progress.unlocked = Math.max(store.progress.unlocked || 1, p.unlocked || 1);
    store.progress.gold = Math.max(store.progress.gold || 0, p.gold || 0);
    store.progress.round = Math.max(store.progress.round || 1, p.round || 1);

    /* 深渊存档取爬得更深的那个；同层就看谁存得新 */
    var ie = incoming.endless;
    if (ie && ie.dg && ie.dg.map) {
      if (!store.endless) {
        store.endless = ie;
      } else {
        var aD = (store.endless.dg && store.endless.dg.depth) || 0;
        var bD = (ie.dg && ie.dg.depth) || 0;
        if (bD > aD || (bD === aD && (ie.t || 0) > (store.endless.t || 0))) store.endless = ie;
      }
    }

    var s = incoming.stats || {};
    store.stats.kills = Math.max(store.stats.kills || 0, s.kills || 0);
    store.stats.leaked = Math.max(store.stats.leaked || 0, s.leaked || 0);
    store.stats.best = Math.max(store.stats.best || 0, s.best || 0);

    return { added: added, better: better };
  }

  /* ---------------- 云同步（邮箱验证码登录） ---------------- */

  var cloudLoggedIn = false;
  var cloudFormOpen = false;
  var cloudKind = "email";        /* email | phone */
  var codeSentAt = 0;
  var codeTimer = null;

  function cloudErr(msg) {
    var el = $("cloudErr");
    if (el) el.textContent = msg || "";
  }

  function resetCodeBtn() {
    if (codeTimer) { clearInterval(codeTimer); codeTimer = null; }
    codeSentAt = 0;
    var btn = $("btnCloudSend");
    if (btn) { btn.disabled = false; btn.textContent = "获取验证码"; }
  }

  function tickCode() {
    var btn = $("btnCloudSend");
    var left = Math.ceil((codeSentAt + 60000 - Date.now()) / 1000);
    if (left > 0) {
      btn.disabled = true;
      btn.textContent = left + "s";
      return;
    }
    resetCodeBtn();
  }

  function startCountdown() {
    codeSentAt = Date.now();
    if (codeTimer) clearInterval(codeTimer);
    tickCode();
    codeTimer = setInterval(tickCode, 1000);
  }

  function renderCloud(st) {
    if (!st) return;
    var dot = $("cloudDot"), text = $("cloudText");
    var open = $("btnCloudOpen");
    var form = $("cloudForm");
    var btnSync = $("btnCloudSync");
    var btnOut = $("btnCloudOut");

    var off = st.status === "off";
    cloudLoggedIn = !!(st.user && st.status !== "anon" && !off);

    dot.className = "cloud-dot";
    if (st.status === "ok") dot.classList.add("on");
    else if (st.status === "busy") dot.classList.add("busy");
    else if (st.status === "error" || off) dot.classList.add("bad");

    if (off) {
      text.textContent = st.message || "云端组件没加载，进度只存在本机";
    } else if (st.status === "busy") {
      text.textContent = st.message || "同步中…";
    } else if (st.status === "error") {
      text.textContent = "同步出问题：" + (st.message || "请稍后重试");
    } else if (cloudLoggedIn) {
      var u = st.user || {};
      text.textContent = (u.email || u.phone || u.phoneNumber || u.name || "已登录") +
        " · " + (st.lastSync ? "已同步" : "等待同步");
    } else {
      text.textContent = st.notice || st.message || "进度只存在这台设备，登录后换设备也能接着背";
    }

    if (cloudLoggedIn) {
      cloudFormOpen = false;
      cloudErr("");
      $("cloudCode").value = "";
      resetCodeBtn();
    }

    open.hidden = cloudLoggedIn || off || cloudFormOpen;
    form.hidden = cloudLoggedIn || off || !cloudFormOpen;
    btnSync.hidden = !cloudLoggedIn;
    btnOut.hidden = !cloudLoggedIn;

    /* 输入法/布局重排后首页高度可能变，重新量一次 */
    if (typeof measure === "function") setTimeout(measure, 0);
  }

  if (window.WordTideCloud) {
    window.WordTideCloud.bind({
      getStore: function () { return store; },
      onState: renderCloud,
      onRemote: function (payload) {
        if (!payload) return;
        var r = mergeSave(payload);
        save();
        renderHome();
        if (r.added || r.better) {
          saveNote("云端进度已合并：新增 " + r.added + " 个词，更新 " + r.better + " 条");
        }
      }
    });

    /* 邮箱 / 手机号 切换 */
    function setCloudKind(kind) {
      cloudKind = kind === "phone" ? "phone" : "email";
      var phone = cloudKind === "phone";
      var input = $("cloudAccount");
      input.type = phone ? "tel" : "email";
      input.setAttribute("inputmode", phone ? "numeric" : "email");
      input.setAttribute("autocomplete", phone ? "tel" : "email");
      input.placeholder = phone ? "手机号（11 位）" : "邮箱地址";
      input.value = "";
      $("cloudCode").value = "";
      $("cloudCode").placeholder = phone ? "短信验证码" : "邮箱里的验证码";
      var tabs = $("cloudTabs").querySelectorAll(".cloud-tab");
      for (var i = 0; i < tabs.length; i++) {
        tabs[i].classList.toggle("is-on", tabs[i].getAttribute("data-kind") === cloudKind);
      }
      resetCodeBtn();
      cloudErr("");
    }

    /* 本地先挡一道，真正的校验在云端 */
    function validAccount(v) {
      if (cloudKind === "phone") {
        var d = String(v || "").replace(/[^\d]/g, "");
        if (!/^1[3-9]\d{9}$/.test(d) && !(d.length >= 8 && d.length <= 15)) {
          cloudErr("手机号看着不太对，填 11 位就行");
          try { $("cloudAccount").focus(); } catch (e) {}
          return false;
        }
        return true;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
        cloudErr("邮箱格式看着不太对");
        try { $("cloudAccount").focus(); } catch (e) {}
        return false;
      }
      return true;
    }

    $("cloudTabs").addEventListener("click", function (e) {
      var t = e.target;
      while (t && t !== this && !(t.getAttribute && t.getAttribute("data-kind"))) t = t.parentNode;
      if (!t || t === this) return;
      audio();
      setCloudKind(t.getAttribute("data-kind"));
      try { $("cloudAccount").focus(); } catch (err) {}
    });

    $("btnCloudOpen").addEventListener("click", function () {
      audio();
      cloudFormOpen = true;
      cloudErr("");
      renderCloud(window.WordTideCloud.state());
      setTimeout(function () { try { $("cloudAccount").focus(); } catch (e) {} }, 40);
    });

    $("btnCloudSend").addEventListener("click", async function () {
      audio();
      var account = $("cloudAccount").value.trim();
      if (!validAccount(account)) return;
      cloudErr("");
      $("btnCloudSend").disabled = true;
      $("btnCloudSend").textContent = "发送中…";
      var r = await window.WordTideCloud.sendCode(cloudKind, account);
      if (r && r.ok) {
        startCountdown();
        try { $("cloudCode").focus(); } catch (e) {}
      } else {
        $("btnCloudSend").disabled = false;
        $("btnCloudSend").textContent = "获取验证码";
        cloudErr((r && r.error) || "发送失败，稍后再试");
      }
    });

    $("cloudForm").addEventListener("submit", async function (e) {
      if (e && e.preventDefault) e.preventDefault();
      audio();
      var account = $("cloudAccount").value.trim();
      var code = $("cloudCode").value.trim();
      if (!code) {
        cloudErr("填一下收到的验证码");
        try { $("cloudCode").focus(); } catch (err) {}
        return;
      }
      cloudErr("");
      var btn = $("btnCloudSubmit");
      btn.disabled = true;
      btn.textContent = "登录中…";
      var r = await window.WordTideCloud.loginWithCode(cloudKind, account, code);
      btn.disabled = false;
      btn.textContent = "登录 / 注册";
      if (!r || !r.ok) {
        cloudErr((r && r.error) || "登录失败，再试一次");
        return;
      }
      cloudFormOpen = false;
      $("cloudCode").value = "";
      renderCloud(window.WordTideCloud.state());
      saveNote("云端接上了，以后进度会自己同步");
    });

    $("btnCloudOut").addEventListener("click", function () {
      audio();
      cloudFormOpen = false;
      resetCodeBtn();
      window.WordTideCloud.signOut();
    });
    $("btnCloudSync").addEventListener("click", function () {
      audio();
      window.WordTideCloud.syncNow();
    });
  } else {
    renderCloud({ status: "off", message: "云端组件没加载，进度只存在本机" });
  }

  /* ---------------- 启动 ---------------- */

  if (isTouch) buildKeyboard();

  renderHome();
  show("s-home");

  /* 第一次进来先放一遍教学动画：没看过、本机也还没进度才放 */
  if (!store.tut && !hasProgress()) startTut();

  /* 云端：恢复已有会话，拉一次进度 */
  if (window.WordTideCloud) {
    setTimeout(function () { window.WordTideCloud.boot(); }, 0);
  }

  /* ---------------- 离线（Service Worker） ----------------
     1. 新版本只有完整缓存后才进入 waiting，不立刻接管；
     2. 只在首页/地图提示刷新，战斗中或一局未结束时先压住；
     3. 用户点刷新前先把 store 落盘，保住当前存档和对局。 */
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.addEventListener("controllerchange", function () {
      if (!updateRequested || updateReloading) return;
      updateReloading = true;
      location.reload();
    });
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js", { scope: "./" }).then(function (reg) {
        bindUpdateRegistration(reg);
        /* 启动后主动查一次，但只安装、不接管；失败不会影响当前版本 */
        setTimeout(function () { reg.update().catch(function () {}); }, 1200);
      }).catch(function () {});
    });
  }
  if ($("btnUpdateNow")) $("btnUpdateNow").addEventListener("click", applyUpdate);
  if ($("btnUpdateLater")) $("btnUpdateLater").addEventListener("click", function () {
    updateDismissed = true;
    paintUpdateBar();
  });
  /* ---------------- 两个新房间的按钮 ---------------- */
  if ($("btnListenPlay")) {
    $("btnListenPlay").addEventListener("click", function () {
      audio();
      if (LR) playListenWord(true);
    });
  }
  if ($("btnListenSkip")) {
    $("btnListenSkip").addEventListener("click", function () {
      if (LR) finishListen(true);
    });
  }
  if ($("btnCtxSubmit")) {
    $("btnCtxSubmit").addEventListener("click", function () { submitCtx(); });
  }
  if ($("btnCtxExit")) {
    $("btnCtxExit").addEventListener("click", function () { exitContext(); });
  }
  if ($("btnCtxNext")) {
    $("btnCtxNext").addEventListener("click", function () { nextContext(); });
  }

  /* ---------------- 试玩路线（?route=1，仅本机） ----------------
     固定种子的一张 8 层图，四个入口直接进：听音房、语境房、孵化巢、
     技能演练（磁引 / 回溯 各两级）。给验收和录屏用，不影响正常入口。 */
  function demoRun() {
    RUN.mode = "levels";
    RUN.active = true;
    RUN.level = 9;
    RUN.maxHp = 7;
    RUN.hp = 7;
    RUN.shield = 0;
    RUN.gold = 80;
    RUN.score = 0;
    RUN.kills = 0;
    RUN.leaked = 0;
    RUN.relics = [];
    RUN.relicCap = 3;
    RUN.curse = null;
    RUN.boons = [];
    RUN.leaks = [];
    RUN.missed = [];
    RUN.times = [];
    RUN.maxCombo = 0;
    RUN.buffs = { dmg: 1, hint2: false, slowUntil: 0 };
    var src = LEVELS[Math.min(LEVELS.length - 1, 8)] || WORDS;
    var pool = shuffle(src.slice());
    var dg = {
      pool: pool,
      group: pool.slice(0, 12),
      roomsTotal: 8,
      roomsDone: 0,
      lastType: "",
      endless: false,
      depth: 0
    };
    RUN.dg = dg;
    withMapSeed(function () { buildMap(dg, 8); });
    dg.cur = null;
    return dg;
  }

  function demoRoom(type) {
    var dg = demoRun();
    enterRoom(type, { type: type, id: "demo-" + type, f: 1, i: 0, visited: false });
    if (type === "nest") dg.pendingNode = null;
    return dg;
  }

  function demoBattle(skill, lv) {
    var dg = demoRun();
    RUN.skill = skill;
    RUN.skillLv = lv;
    RUN.energy = SKILL_ENERGY;
    var jobs = dg.pool.splice(0, WORDS_PER_ROOM);
    jobs.forEach(function (j) { j.kind = "normal"; });
    if (!jobs.length) jobs = [{ kind: "normal", w: "abolish", m: "废除", p: "v.", ipa: "" }];
    startBattle(jobs);
    paintSkillBtn();
    return dg;
  }

  window.__wtRoute = { demoRun: demoRun, demoRoom: demoRoom, demoBattle: demoBattle, paintMap: renderMap };

  function mountRoutePanel() {
    if (!/[?&]route=1/.test(location.search)) return;
    if (!/^(127\.0\.0\.1|localhost)$/.test(location.hostname)) return;
    var box = document.createElement("div");
    box.className = "route-panel";
    box.innerHTML =
      '<b>试玩路线 · 种子 ' + (MAP_SEED || "随机") + '</b>' +
      '<span class="rp-note">技能 / 孵化巢 / 两个新房间，一键进</span>';
    var grid = document.createElement("div");
    grid.className = "rp-grid";
    [
      ["听音辨义", function () { demoRoom("listen"); }],
      ["语境修复", function () { demoRoom("context"); }],
      ["孵化巢", function () { demoRoom("nest"); }],
      ["磁引 Lv1", function () { demoBattle("magnet", 1); }],
      ["磁引 Lv2", function () { demoBattle("magnet", 2); }],
      ["回溯 Lv1", function () { demoBattle("rewind", 1); }],
      ["回溯 Lv2", function () { demoBattle("rewind", 2); }],
      ["收起", function () { box.classList.add("is-min"); }]
    ].forEach(function (pair) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = pair[0];
      b.addEventListener("click", pair[1]);
      grid.appendChild(b);
    });
    box.appendChild(grid);
    box.addEventListener("click", function (ev) {
      if (box.classList.contains("is-min")) {
        if (ev.target === box) box.classList.remove("is-min");
      }
    });
    document.body.appendChild(box);
  }

  /* 调试出口：只在 ?debug=1 时暴露，正常游戏完全不受影响 */
  if (/[?&]debug=1/.test(location.search) && /^(127\.0\.0\.1|localhost)$/.test(location.hostname)) {
    window.__wtDebug = {
      G: G, RUN: RUN, handleChar: handleChar,
      show: show,
      screens: function () {
        var all = screenNodes(), out = [];
        for (var i = 0; i < all.length; i++) out.push(all[i].id);
        return out;
      },
      speak: speak, speakLog: speakLog,
      startBattle: startBattle, kill: kill, strike: strike, leak: leak,
      enterRoom: enterRoom, roomWon: roomWon, castSkill: castSkill,
      beginNest: beginNest, hatchNest: hatchNest, shiftDeadlines: shiftDeadlines,
      startListenRoom: startListenRoom, startContextRoom: startContextRoom,
      openEventName: openEventName,
      loseLevel: loseLevel, showResult: showResult,
      pauseGame: pauseGame, resumeGame: resumeGame,
      paintNest: paintNest, renderMap: renderMap,
      tuneNest: tuneNest,
    nestTailClosed: nestTailClosed,
      speakReport: speakReport,
      damageFor: damageFor,
      gainEnergy: gainEnergy,
      castBossMove: castBossMove,
      bossSwarm: bossSwarm,
      KINDS: KINDS,
      reviewMode: rvModeOf,
      get speakDegraded() { return speakDegraded; },
      get audioOk() { return rvAudioOk(); },
      get listenRoom() { return LR; },
      get contextRoom() { return CR; },
      get contextPapers() { return PASSAGES; },
      get words() { return WORDS; },
      consts: function () { return { SPAWN_Y: SPAWN_Y, ENEMY_H: ENEMY_H }; },
      get review() { return RV; },
      get levelRun() { return store.levelRun; },
      resumeLevel: resumeLevel,
      startFree: startFree, paintFree: paintFree, openFree: openFree,
      openReview: rvOpen, rvNext: rvNext, rvDone: rvDone,
      submitCtx: submitCtx, paintCtxBar: paintCtxBar, paintCtxBank: paintCtxBank,
      bookAddWord: bookAddWord, bookSpellLoop: bookSpellLoop,
      /* 纯函数给单测用：不碰 DOM，入参出参都能背下来 */
      pure: {
        intervalFor: intervalFor, parseImportLine: parseImportLine,
        dueList: dueList,
        rvSpellWhere: rvSpellWhere, memTitle: memTitle,
        spriteStage: spriteStage,
        levelWordTarget: levelWordTarget, levelCount: function () { return LEVELS.length; },
        freeKinds: function () { return FREE_KINDS.map(function (k) { return k.id + ":" + k.n; }); },
        passageBlanks: function () { return PASSAGES.map(function (p) { return p.ans.length; }); },
        levelSizes: function () { return LEVELS.map(function (l) { return l.length; }); },
        LV_DEFAULT_WORDS: LV_DEFAULT_WORDS,
        MASTER_MAX: MASTER_MAX, INTERVALS: INTERVALS,
        ctxCount: function () { return CONTEXT_ITEMS.length; },
        /* 地图分布体检：同一个生成器连跑 n 张，看「两座营火之间有没有白拿房」。
           只在调试面板里用，不改任何存档与运行状态。 */
        mapAudit: function (maps, floorCount) {
          var old = Math.random, n = Math.max(1, maps | 0), F = Math.max(3, floorCount || 8);
          var res = { maps: 0, bad: 0, samples: [], allFightFloors: 0, floors: 0, camps: 0, calm: 0, fightRooms: 0, gapCombat: 0 };
          try {
            for (var s = 1; s <= n; s++) {
              Math.random = mulberry32(s * 7919 + 13);
              var dg = { pool: [], group: [], roomsTotal: F - 1, roomsDone: 0, lastType: "", endless: false, depth: 0 };
              buildMap(dg, F);
              var rows = dg.map.floors, FF = rows.length;
              var m = mapCampMarks(rows, FF);
              res.maps++;
              for (var f = 0; f < FF; f++) {
                res.floors++;
                var allFight = true;
                for (var i = 0; i < rows[f].length; i++) {
                  var x = rows[f][i];
                  var combat = (x.type === "fight" || x.type === "elite" || x.type === "guard");
                  if (x.type === "camp") res.camps++;
                  if (combat) res.fightRooms++;
                  if (!combat) {
                    allFight = false;
                    if (CALM_ROOMS.indexOf(x.type) >= 0) res.calm++;
                  }
                  if (!m.above[x.id] || !m.below[x.id]) continue;
                  if (combat) res.gapCombat++;
                  else if (CALM_ROOMS.indexOf(x.type) >= 0) {
                    res.bad++;
                    if (res.samples.length < 6) res.samples.push(x.type + "@" + x.id);
                  }
                }
                if (allFight && f > 0 && f < FF - 1) res.allFightFloors++;
              }
            }
          } finally { Math.random = old; }
          return res;
        }
      },
      get store() { return store; },
      get words() { return WORDS; }
    };
    mountRoutePanel();
  }
})();





















