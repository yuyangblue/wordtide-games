const fs = require("fs");
const html = fs.readFileSync("index.html", "utf8");
const i = html.indexOf("<script>"), j = html.lastIndexOf("</script>");
const body = html.slice(i + 8, j) +
  "\n;return {CASES:CASES};";
const noop = () => {};
function stub() {
  return new Proxy(function () {}, {
    get(t, k) {
      if (k === "length") return 0;
      if (k === "dataset") return {};
      if (k === "style") return {};
      if (k === "classList") return { add: noop, remove: noop, toggle: noop, contains: () => false };
      if (k === "getAttribute") return () => null;
      if (k === "textContent" || k === "innerHTML") return "";
      return stub();
    },
    set() { return true; }, apply() { return stub(); }, construct() { return stub(); },
  });
}
global.document = { querySelector: () => stub(), querySelectorAll: () => [], getElementById: () => null,
  createElement: () => stub(), createTextNode: () => stub(), addEventListener: noop, body: stub(), title: "", documentElement: stub() };
global.window = { addEventListener: noop, innerWidth: 390, innerHeight: 844 };
global.location = { reload: noop, href: "" };
global.localStorage = { getItem: () => null, setItem: noop };
global.Audio = function () { return { play: () => Promise.resolve(), pause: noop, currentTime: 0, addEventListener: noop }; };
global.AudioContext = function () { return { createOscillator: () => stub(), createGain: () => stub(), destination: stub(), currentTime: 0, state: "running", resume: () => Promise.resolve() }; };
global.webkitAudioContext = global.AudioContext;
global.speechSynthesis = { speak: noop, getVoices: () => [], cancel: noop };
global.SpeechSynthesisUtterance = function () { return stub(); };
global.requestAnimationFrame = noop;
global.alert = noop;

const D = new Function(body)();
let bad = 0;
D.CASES.forEach((c) => {
  const inf = c.inference;
  const clueIds = Object.keys(c.clues);
  const infIds = Object.keys(inf.clues);
  const missing = infIds.filter((k) => !c.clues[k]);
  const noText = infIds.filter((k) => !inf.clues[k]);
  const unreachable = [];
  // collect grantable clue ids from hotspots / uses / talk-u
  const granted = new Set();
  Object.keys(c.rooms).forEach((rk) => {
    (c.rooms[rk].hs || []).forEach((h) => {
      if (h.clue) (Array.isArray(h.clue) ? h.clue : [h.clue]).forEach((x) => granted.add(x));
    });
  });
  const u = c.uses || {};
  Object.keys(u).forEach((k) => (u[k].clues || []).forEach((x) => granted.add(x)));
  const tu = c.talkU || {};
  Object.keys(tu).forEach((k) => { if (tu[k].clue) granted.add(tu[k].clue); });
  infIds.forEach((k) => { if (!granted.has(k)) unreachable.push(k); });
  const pairBad = [];
  inf.rules.forEach((r) => r.pairs.forEach((p) => p.forEach((id) => { if (!c.clues[id]) pairBad.push(r.id + ":" + id); })));
  const roomOk = !!c.rooms[inf.room];
  const peopleOk = (c.suspects || []).every((s) => inf.people[s.id]);
  console.log(`CASE ${c.id} rules=${inf.rules.length} infClues=${infIds.length} clueTable=${clueIds.length}`);
  console.log(`  missing in clue table: ${missing.join(",") || "-"}`);
  console.log(`  not granted by any hotspot/use/talk: ${unreachable.join(",") || "-"}`);
  console.log(`  bad pair ids: ${pairBad.join(",") || "-"}`);
  console.log(`  room=${inf.room} ok=${roomOk}  people ok=${peopleOk}`);
  if (missing.length || pairBad.length || !roomOk || !peopleOk) bad++;
});
console.log("cases with problems:", bad);
process.exit(0);
