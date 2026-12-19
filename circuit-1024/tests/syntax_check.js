/* 抽出页面里所有内联 script，逐个 node --check */
const fs = require('fs'), cp = require('child_process'), os = require('os'), path = require('path');
const F = process.argv[2] || path.join(__dirname, '..', 'index.html');
const h = fs.readFileSync(F, 'utf8');
const re = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
let m, i = 0, bad = 0;
const dir = path.join(os.tmpdir(), 'c1024_syntax_' + Date.now());
fs.mkdirSync(dir);
while ((m = re.exec(h))) {
  i++;
  const f = path.join(dir, 'block' + i + '.js');
  fs.writeFileSync(f, m[1], 'utf8');
  try { cp.execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' }); console.log('block' + i + ' OK ' + m[1].length + ' chars'); }
  catch (e) { bad++; console.log('block' + i + ' FAIL ' + e.stderr.toString().split('\n').slice(0, 4).join(' | ')); }
}
console.log(bad ? 'SYNTAX FAIL ' + bad : 'SYNTAX PASS ' + i + ' blocks');
process.exit(bad ? 1 : 0);
