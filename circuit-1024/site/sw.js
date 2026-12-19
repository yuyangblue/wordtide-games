/* CIRCUIT // 1024 · 离线入口 Service Worker
   规则：
   1. 只有本项目、HTTP 200、HTML、且带入口标记的响应才能写入 index 缓存；
   2. 预缓存任一关键资源失败 → 本次安装失败，上一套可用缓存继续服务；
   3. activate 只清理 circuit-1024- 前缀的旧缓存，不碰同域其他应用；
   4. 入口网络优先但先验货：503/错误页/别的应用页面不更新缓存，直接回退上一份可玩入口。 */
const VERSION = "v16";
const PREFIX = "circuit-1024-";
const CACHE = PREFIX + VERSION;
const STAGE = CACHE + "-staging";
const ENTRY = "./index.html";
const ENTRY_TITLE = "<title>CIRCUIT // 1024";
const ENTRY_BOARD = 'id="board"';
const SCOPE = new URL(self.registration.scope);

const PRECACHE = [
  ENTRY,
  "./manifest.webmanifest",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/icons/icon-180.png",
  "./assets/icons/favicon.ico"
];

function inScope(url) {
  return url.origin === SCOPE.origin && url.pathname.startsWith(SCOPE.pathname);
}

function entryLooksValid(text) {
  return typeof text === "string" && text.indexOf(ENTRY_TITLE) >= 0 && text.indexOf(ENTRY_BOARD) >= 0;
}

async function fetchRequired(url) {
  const res = await fetch(new Request(url, { cache: "reload" }));
  if (!res || res.status !== 200) throw new Error("precache " + url + " -> " + (res ? res.status : "no response"));
  if (url === ENTRY && !/text\/html/i.test(res.headers.get("content-type") || "")) {
    throw new Error("precache entry is not HTML");
  }
  return res;
}

async function installCache() {
  await caches.delete(STAGE);
  try {
    const stage = await caches.open(STAGE);
    for (const url of PRECACHE) {
      await stage.put(url, await fetchRequired(url));
    }
    const entry = await stage.match(ENTRY);
    if (!entry || entry.status !== 200 || !entryLooksValid(await entry.text())) {
      throw new Error("precache entry marker missing");
    }
    /* 只有整批资源都验过，才把它们搬进正式缓存；失败时旧缓存完全不受影响。 */
    const target = await caches.open(CACHE);
    for (const req of await stage.keys()) {
      const hit = await stage.match(req);
      if (hit) await target.put(req, hit);
    }
    await caches.delete(STAGE);
    await self.skipWaiting();
  } catch (err) {
    await caches.delete(STAGE);
    throw err;
  }
}

self.addEventListener("install", event => {
  event.waitUntil(installCache());
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k.indexOf(PREFIX) === 0 && k !== CACHE && k !== STAGE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

async function validNetworkEntry(res) {
  if (!res || res.status !== 200 || res.type !== "basic") return "";
  if (!/text\/html/i.test(res.headers.get("content-type") || "")) return "";
  try {
    const url = new URL(res.url);
    if (!inScope(url)) return "";
  } catch (e) { return ""; }
  const text = await res.clone().text();
  return entryLooksValid(text) ? text : "";
}

async function putEntry(text) {
  const cache = await caches.open(CACHE);
  await cache.put(ENTRY, new Response(text, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "X-Circuit-Entry": "verified",
      "X-Circuit-Version": VERSION
    }
  }));
}

async function getCachedEntry() {
  for (const key of [ENTRY, "./"]) {
    const hit = await caches.match(key);
    if (!hit || hit.status !== 200) continue;
    try {
      if (entryLooksValid(await hit.clone().text())) return hit;
    } catch (e) {}
  }
  return null;
}

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (!inScope(url)) return;

  if (req.mode === "navigate") {
    event.respondWith((async () => {
      let network = null;
      try { network = await fetch(req); } catch (e) {}
      if (network) {
        const text = await validNetworkEntry(network);
        if (text) {
          try { await putEntry(text); } catch (e) {}
          return network;
        }
      }
      const cached = await getCachedEntry();
      if (cached) return cached;
      if (network) return network;
      return new Response("CIRCUIT // 1024 · offline entry unavailable", {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8" }
      });
    })());
    return;
  }

  event.respondWith(
    caches.match(req).then(hit => {
      if (hit) return hit;
      return fetch(req).then(res => {
        if (res && res.status === 200 && res.type === "basic") {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => new Response("", { status: 504 }));
    })
  );
});



