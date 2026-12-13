/* 词潮 · 离线缓存（h 版：原子安装，完整版本才切换）
   发布顺序：先上传本版本资源与 sw.js，确认 REQUIRED 六项全部可加载且完整，
   最后再切 index.html。失败时旧 SW 和旧完整缓存都不动。 */
var VERSION = "20261212d";
var CACHE = "word-tide-" + VERSION;
/* 回退锚点：b 是最后一个「入口版本 = 预缓存版本」的完整包；c～g 的预缓存串错版，不能当回退 */
var PREVIOUS_CACHE = "word-tide-20261212c";
var STAGE = CACHE + "-stage";

/* 入口与 app/styles 必须同版本。这两个串以前是手写的，停在 b 版没跟上，
   结果缓存里是 b 的 app.css/app.js，入口却要新版（当时是 h）的，离线就无样式、点闯关没关卡按钮。
   现在一律从 VERSION 推，不再单独维护。 */
var APP_VER = VERSION;
var WORDS_VER = "20261212d";
var CLOUD_VER = "20261127a";
var VENDOR_VER = "20261129a";

/* 启动必需的六个文件：缺一个都不算可启动版本 */
var REQUIRED = [
  "index.html",
  "styles.css?v=" + APP_VER,
  "app.js?v=" + APP_VER,
  "words.js?v=" + WORDS_VER,
  "cloud.js?v=" + CLOUD_VER,
  "vendor/cloud-sdk.js?v=" + VENDOR_VER
];
/* 非启动必需；失败只记缺口，不阻断升级 */
var OPTIONAL = [
  "manifest.webmanifest",
  "icon.svg",
  "icon-180.png",
  "icon-192.png",
  "icon-512.png"
];

var APP_ROOT = new URL(self.location.href).pathname.replace(/\/sw\.js$/, "/");
var APP_ROOT_NO_SLASH = APP_ROOT.replace(/\/$/, "");
var INDEX_URL = new URL("index.html", self.location.href).href;
var REQUIRED_URLS = REQUIRED.map(function (u) { return new URL(u, self.location.href).href; });
var OPTIONAL_URLS = OPTIONAL.map(function (u) { return new URL(u, self.location.href).href; });

function isAppPage(path) {
  return path === APP_ROOT || path === APP_ROOT_NO_SLASH || path === APP_ROOT + "index.html";
}
function isAppAsset(url) {
  return url.origin === self.location.origin &&
    (REQUIRED_URLS.indexOf(url.href) >= 0 || OPTIONAL_URLS.indexOf(url.href) >= 0);
}
function typeOk(url, type) {
  type = (type || "").toLowerCase();
  if (/\.html($|\?)/.test(url) || url === INDEX_URL) return type.indexOf("text/html") === 0;
  if (/\.css($|\?)/.test(url)) return type.indexOf("text/css") === 0;
  if (/\.js($|\?)/.test(url)) return type.indexOf("javascript") >= 0 || type.indexOf("ecmascript") >= 0;
  if (/\.webmanifest($|\?)/.test(url)) return type.indexOf("manifest+json") >= 0 || type.indexOf("application/json") >= 0;
  if (/\.svg($|\?)/.test(url)) return type.indexOf("image/svg+xml") >= 0;
  if (/\.png($|\?)/.test(url)) return type.indexOf("image/png") >= 0;
  return true;
}
async function lookOk(url, res) {
  if (!res || !res.ok) return "status " + (res ? res.status : "none");
  if (!typeOk(url, res.headers.get("content-type"))) return "content-type " + res.headers.get("content-type");
  if (/\.js($|\?)/.test(url) || /\.css($|\?)/.test(url)) {
    var text = (await res.clone().text()).replace(/^\uFEFF/, "").trimStart();
    if (!text || text.charAt(0) === "<") return "error body/tag";
  }
  if (url === INDEX_URL || /index\.html/.test(url)) {
    var html = await res.clone().text();
    if (html.indexOf("app.js?v=" + VERSION) < 0 || html.indexOf("styles.css?v=" + VERSION) < 0) return "wrong entry version";
  }
  return "";
}
async function fetchGood(u) {
  var res = await fetch(u, { cache: "reload" });
  var why = await lookOk(u, res);
  if (why) throw new Error(u + " " + why);
  return res;
}

self.addEventListener("install", function (e) {
  e.waitUntil((async function () {
    await caches.delete(STAGE);
    var c = await caches.open(STAGE);
    var optionalOk = [];
    var optionalMissing = [];
    /* 切入口时，旧版 SW 会把新入口写进上一版缓存；先留一份真正的旧入口，激活后补回。
       判据从两个常量推出来：入口里必须还写着上一版的 ?v=，且没有本版的 ?v=。 */
    var prevIndex = null;
    try {
      if (await caches.has(PREVIOUS_CACHE)) {
        var pc = await caches.open(PREVIOUS_CACHE);
        var pr = await pc.match(INDEX_URL);
        if (pr) {
          var pt = await pr.text();
          var pv = (PREVIOUS_CACHE.match(/word-tide-(.+)$/) || [])[1];
          if (pv && pt.indexOf("app.js?v=" + pv) >= 0 && pt.indexOf("app.js?v=" + VERSION) < 0) prevIndex = pt;
        }
      }
    } catch (e0) {}
    try {
      for (var i = 0; i < REQUIRED.length; i++) {
        var u = REQUIRED[i];
        var res = await fetchGood(u);
        await c.put(u, res.clone());
      }
      for (var j = 0; j < OPTIONAL.length; j++) {
        var ou = OPTIONAL[j];
        try {
          var ores = await fetchGood(ou);
          await c.put(ou, ores.clone());
          optionalOk.push(ou);
        } catch (err) {
          optionalMissing.push(ou);
        }
      }
      if (!(await c.match("app.js?v=" + APP_VER)) || !(await c.match("styles.css?v=" + APP_VER))) {
        throw new Error("precache 与入口版本不一致：" + APP_VER);
      }
      await c.put(new Request("__meta__"), new Response(JSON.stringify({
        version: VERSION,
        required: REQUIRED.slice(),
        optional: OPTIONAL.slice(),
        optionalOk: optionalOk,
        optionalMissing: optionalMissing,
        builtAt: new Date().toISOString(),
        prevIndex: prevIndex
      }), { headers: { "Content-Type": "application/json" } }));

      /* 暂存完整后才替换正式缓存；失败时正式缓存和旧版本都不受影响 */
      await caches.delete(CACHE);
      var dst = await caches.open(CACHE);
      var keys = await c.keys();
      for (var k = 0; k < keys.length; k++) {
        var hit = await c.match(keys[k]);
        if (hit) await dst.put(keys[k], hit.clone());
      }
      await caches.delete(STAGE);
    } catch (err) {
      await caches.delete(STAGE);
      throw err;   /* 安装失败：不激活，旧 SW 继续服务 */
    }
  })());
});

self.addEventListener("activate", function (e) {
  e.waitUntil((async function () {
    var keys = await caches.keys();
    await Promise.all(keys.map(function (k) {
      if (k === CACHE || k === PREVIOUS_CACHE) return;
      if (k.indexOf("word-tide-") === 0) return caches.delete(k);
    }));
    /* 把 g 入口切换时污染到 f 缓存的 index 换回 f 自己的入口 */
    try {
      var fc = await caches.open(CACHE);
      var mr = await fc.match("__meta__");
      if (mr) {
        var meta = JSON.parse(await mr.text());
        if (meta.prevIndex) {
          var dc = await caches.open(PREVIOUS_CACHE);
          await dc.put(INDEX_URL, new Response(meta.prevIndex, { headers: { "Content-Type": "text/html; charset=utf-8" } }));
        }
      }
    } catch (e1) {}
    await self.clients.claim();
  })());
});

self.addEventListener("message", function (e) {
  if (e.data && e.data.type === "SKIP_WAITING") self.skipWaiting();
});

async function isCurrentEntry(res) {
  var why = await lookOk(INDEX_URL, res);
  return !why;
}

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  /* 页面：只接管本应用；网络返回的入口必须仍指向 g，否则退回完整 g 入口。 */
  if (req.mode === "navigate" || req.destination === "document") {
    if (!isAppPage(url.pathname)) return;
    e.respondWith((async function () {
      try {
        var res = await fetch(req, { cache: "no-store" });
        if (await isCurrentEntry(res)) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(INDEX_URL, copy); });
          return res;
        }
      } catch (err) {}
      /* 只认本版缓存：caches.match 是跨缓存全局查，b 回退缓存里也有一份 index，
         全局查会先命中旧的 b 入口，断网就退回旧页面 —— 升级测试就是在这里红的 */
      var ac = await caches.open(CACHE);
      var hit = await ac.match(req);
      if (hit) return hit;
      hit = await ac.match(INDEX_URL);
      if (hit) return hit;
      return new Response("启动版本暂不可用", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
    })());
    return;
  }

  /* 资源：只接管本版本白名单；缓存优先，坏内容绝不冒充脚本。 */
  if (!isAppAsset(url)) return;
  e.respondWith((async function () {
    var ac = await caches.open(CACHE);
    var hit = await ac.match(req);
    if (hit) return hit;
    try {
      var res = await fetchGood(req.url);
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(req, copy); });
      return res;
    } catch (err) {
      return Response.error();
    }
  })());
});
