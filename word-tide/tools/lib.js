// 词潮测试底座（零依赖）：静态文件服务 + 直接通过 CDP 驱动本机 Chrome / Edge
// 需要 Node 22+（内置 WebSocket 与 fetch），不需要装 puppeteer。
// 用法：
//   const { serve, openTab, sleep } = require("./lib");
//   const srv = await serve(ROOT, PORT);
//   const tab = await openTab(PORT, { w: 390, h: 844 });
//   await tab.goto(`http://127.0.0.1:${PORT}/index.html?debug=1`);
//   await tab.evaluate(() => document.title);
//   await tab.close(); await srv.down();
const http = require("http");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawn } = require("child_process");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

// 找浏览器：环境变量 CHROME_PATH 优先，其次各平台常见安装位置
function findChrome() {
  const env = process.env.CHROME_PATH;
  if (env && fs.existsSync(env)) return env;
  const list = [
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
    "/usr/local/bin/chromium",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/usr/bin/google-chrome",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ];
  for (const p of list) if (fs.existsSync(p)) return p;
  throw new Error("找不到 Chrome / Edge，请设置环境变量 CHROME_PATH");
}

function serve(root, port) {
  root = path.resolve(root);
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split("?")[0]);
    if (p === "/") p = "/index.html";
    const file = path.join(root, p);
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404); res.end("404"); return;
    }
    res.writeHead(200, {
      "Content-Type": MIME[path.extname(file)] || "application/octet-stream",
      "Cache-Control": "no-store",
      "Service-Worker-Allowed": "/",
    });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((r, j) => {
    srv.once("error", j);
    srv.listen(port || 0, "127.0.0.1", () => r({
      port: srv.address().port,
      down: () => new Promise((d) => { srv.closeAllConnections && srv.closeAllConnections(); srv.close(d); }),
    }));
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function openTab(port, opt = {}) {
  const w = opt.w || 390, h = opt.h || 844;
  const dbgPort = 9300 + Math.floor(Math.random() * 500);
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "wt-chrome-"));
  const exe = opt.chrome || findChrome();
  const proc = spawn(exe, [
    "--headless=new",
    `--remote-debugging-port=${dbgPort}`,
    `--user-data-dir=${profile}`,
    `--window-size=${w},${h}`,
    "--no-first-run", "--no-default-browser-check", "--disable-extensions",
    "--disable-background-networking", "--disable-sync", "--mute-audio",
    "--hide-scrollbars", "--no-sandbox", "--disable-gpu",
    "about:blank",
  ], { stdio: "ignore" });

  // 等调试端口就绪
  let ver = null;
  for (let i = 0; i < 80; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${dbgPort}/json/version`);
      if (r.ok) { ver = await r.json(); break; }
    } catch (e) {}
    await sleep(150);
  }
  if (!ver) { try { proc.kill(); } catch (e) {} throw new Error("Chrome 调试端口没起来"); }

  const ws = new WebSocket(ver.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = (e) => rej(new Error("ws error")); });

  let seq = 0;
  const pending = new Map();
  const listeners = [];
  ws.onmessage = (ev) => {
    let msg;
    try { msg = JSON.parse(ev.data); } catch (e) { return; }
    if (msg.id && pending.has(msg.id)) {
      const p = pending.get(msg.id); pending.delete(msg.id);
      if (msg.error) p.rej(new Error(msg.error.message || JSON.stringify(msg.error)));
      else p.res(msg.result);
    } else if (msg.method) {
      for (const fn of listeners) fn(msg);
    }
  };
  const send = (method, params = {}, sessionId) => new Promise((res, rej) => {
    const id = ++seq;
    pending.set(id, { res, rej });
    const m = { id, method, params };
    if (sessionId) m.sessionId = sessionId;
    ws.send(JSON.stringify(m));
  });

  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  const S = sessionId;

  const exceptions = [];
  listeners.push((msg) => {
    if (msg.sessionId !== S) return;
    if (msg.method === "Runtime.exceptionThrown") {
      const d = msg.params.exceptionDetails || {};
      exceptions.push(String((d.exception && d.exception.description) || d.text || "error"));
    }
  });

  await send("Runtime.enable", {}, S);
  await send("Page.enable", {}, S);
  await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: true }, S);

  const evaluate = async (fn, ...args) => {
    const expression = typeof fn === "function" ? `(${fn.toString()})(${args.map((a) => JSON.stringify(a)).join(",")})` : String(fn);
    const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true, userGesture: true }, S);
    if (r.exceptionDetails) {
      const d = r.exceptionDetails;
      throw new Error("evaluate 出错: " + ((d.exception && d.exception.description) || d.text || "?"));
    }
    return r.result ? r.result.value : undefined;
  };

  const waitFor = async (cond, timeout = 8000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < timeout) {
      try { if (await evaluate(cond)) return true; } catch (e) {}
      await sleep(120);
    }
    return false;
  };

  const goto = async (url, wait = 600) => {
    await send("Page.navigate", { url }, S);
    const t0 = Date.now();
    while (Date.now() - t0 < 10000) {
      try { if (await evaluate("document.readyState === 'complete'")) break; } catch (e) {}
      await sleep(100);
    }
    await sleep(wait);
  };

  const reload = async (wait = 600) => {
    await send("Page.reload", {}, S);
    await sleep(300);
    const t0 = Date.now();
    while (Date.now() - t0 < 10000) {
      try { if (await evaluate("document.readyState === 'complete'")) break; } catch (e) {}
      await sleep(100);
    }
    await sleep(wait);
  };

  const key = async (k, text) => {
    // 真实键盘事件：按下 + 抬起（带 text 时浏览器会再派发字符输入）
    const code = k.length === 1 ? (/[a-z]/i.test(k) ? "Key" + k.toUpperCase() : k === " " ? "Space" : k) : k;
    const vk = k.length === 1 ? k.toUpperCase().charCodeAt(0) : ({ Enter: 13, Backspace: 8, Escape: 27 }[k] || 0);
    await send("Input.dispatchKeyEvent", { type: text ? "keyDown" : "rawKeyDown", key: k, code, windowsVirtualKeyCode: vk, text: text || undefined }, S);
    await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk }, S);
    await sleep(40);
  };

  const clickSel = async (sel) => evaluate((s) => {
    const el = document.querySelector(s);
    if (!el) return false;
    el.click(); return true;
  }, sel);

  const shot = async (file) => {
    const r = await send("Page.captureScreenshot", { format: "png" }, S);
    fs.writeFileSync(file, Buffer.from(r.data, "base64"));
  };

  const close = async () => {
    try { await send("Target.closeTarget", { targetId }); } catch (e) {}
    try { ws.close(); } catch (e) {}
    try { proc.kill(); } catch (e) {}
    await sleep(300);
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) {}
  };

  return { goto, reload, evaluate, waitFor, key, click: clickSel, shot, close, exceptions, send, S };
}

module.exports = { serve, openTab, sleep, findChrome };