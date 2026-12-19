/* 临时：自起服务跑 ?gsolve=1（工程入口） */
const puppeteer = require('puppeteer-core');
const http = require('http'); const fs = require('fs'); const path = require('path');
const ROOT = process.env.C1024_SITE || path.join(__dirname, '..');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.ico': 'image/x-icon' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/' || p === '') p = '/index.html';
  fs.readFile(path.join(ROOT, p), (e, b) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); res.end(b); });
});
(async () => {
  await new Promise(r => server.listen(7354, '127.0.0.1', r));
  const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', userDataDir: require('os').tmpdir() + '/gs-' + Date.now(), args: ['--no-sandbox'] });
  const page = await b.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  const logs = [];
  page.on('console', m => logs.push(m.text()));
  page.on('pageerror', e => logs.push('ERR ' + e.message));
  await page.goto('http://127.0.0.1:7354/index.html?gsolve=1', { waitUntil: 'load' });
  await sleep(4000);
  const txt = await page.evaluate(() => { const b = document.getElementById('gsolve'); return b ? b.textContent : '(no #gsolve)'; });
  console.log('GSOLVE\n' + txt);
  console.log('LOGS ' + JSON.stringify(logs.slice(-12)));
  await b.close(); server.close();
})();
