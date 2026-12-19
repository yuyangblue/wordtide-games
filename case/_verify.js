const fs = require("fs");
const html = fs.readFileSync("index.html", "utf8");
const i = html.indexOf("<script>"), j = html.lastIndexOf("</script>");
if (i < 0 || j < 0) { console.log("no script"); process.exit(2); }
const body = html.slice(i + 8, j) +
  "\n;return {ROOMS:ROOMS,R2:R2,R3:R3,R4:R4,R5:R5,R6:R6,CASES:CASES,CLUES:CLUES,C2:C2,C3:C3,C4:C4,C5:C5,C6:C6,PROOFS:PROOFS,NPCS:NPCS,TALK_U:TALK_U,ITEMS:ITEMS};";

const noop = () => {};
function stub() {
  return new Proxy(function () {}, {
    get(t, k) {
      if (k === "length") return 0;
      if (k === "textContent" || k === "innerHTML" || k === "className") return "";
      if (k === "dataset") return {};
      if (k === "style") return {};
      if (k === "classList") return { add: noop, remove: noop, toggle: noop, contains: () => false };
      if (k === "getAttribute") return () => null;
      return stub();
    },
    set() { return true; },
    apply() { return stub(); },
    construct() { return stub(); },
  });
}
global.document = {
  querySelector: () => stub(), querySelectorAll: () => [], getElementById: () => null,
  createElement: () => stub(), createTextNode: () => stub(), addEventListener: noop,
  body: stub(), title: "", documentElement: stub(),
};
global.window = { addEventListener: noop, innerWidth: 390, innerHeight: 844 };
global.location = { reload: noop, href: "" };
global.localStorage = { getItem: () => null, setItem: noop };
global.innerWidth = 390; global.innerHeight = 844;
global.Audio = function () { return { play: () => Promise.resolve(), pause: noop, currentTime: 0, addEventListener: noop }; };
global.AudioContext = function () {
  return { createOscillator: () => stub(), createGain: () => stub(), destination: stub(),
           currentTime: 0, state: "running", resume: () => Promise.resolve() };
};
global.webkitAudioContext = global.AudioContext;
global.speechSynthesis = { speak: noop, getVoices: () => [], cancel: noop };
global.SpeechSynthesisUtterance = function () { return stub(); };
global.requestAnimationFrame = noop;
global.alert = noop;

let D;
try { D = new Function(body)(); }
catch (e) { console.log("RUNTIME ERROR:", e.message); process.exit(1); }

let problems = 0;
let sharedHitAreas = 0;

D.CASES.forEach((c) => {
  const start = c.start;
  const seen = new Set([start]);
  const q = [start];
  while (q.length) {
    const r = q.shift();
    (c.rooms[r].hs || []).forEach((h) => {
      const to = h.enter || (h.key && h.key.to);
      if (to && c.rooms[to] && !seen.has(to)) { seen.add(to); q.push(to); }
    });
  }
  const all = Object.keys(c.rooms);
  const dead = all.filter((r) => !seen.has(r));
  const clueN = Object.keys(c.clues || {}).length;
  console.log("CASE " + c.id + " rooms=" + all.length + " reachable=" + seen.size +
    (dead.length ? "  DEAD:[" + dead.join(",") + "]" : "  ok") +
    "  clues=" + clueN + "  proof=" + (c.proof ? "yes" : "NO"));
  if (dead.length) problems++;

  const inference = c.inference;
  const report = (message) => { console.log("   DEDUCTION " + message); problems++; };
  if (!inference) {
    report("missing case configuration");
  } else {
    const room = c.rooms[inference.room];
    if (!room || !room.hs.some((h) => h.act === "board")) report("submission room has no case board");
    const rules = inference.rules;
    const ids = new Set(rules.map((r) => r.id));
    if (rules.length !== 3 || ids.size !== rules.length) report("expected three distinct questions");
    const required = Object.keys(inference.required);
    if (required.length !== 2 || required.some((id) => !ids.has(id))) report("invalid submission requirements");
    for (const id of Object.keys(inference.clues)) {
      if (!c.clues[id]) report("unknown evidence card " + id);
    }
    for (const rule of rules) {
      if (!rule.pairs.length) report("no pair for " + rule.id);
      for (const pair of rule.pairs) {
        if (new Set(pair).size !== 2 || pair.some((id) => !inference.clues[id])) {
          report("invalid pair for " + rule.id + ": " + pair.join(", "));
        }
      }
    }
    for (const suspect of c.suspects) {
      if (!inference.people[suspect.id] || (!suspect.right && !inference.objections[suspect.id])) {
        report("missing accusation text for " + suspect.id);
      }
    }
  }

  Object.keys(D.NPCS).forEach((k) => {
    const N = D.NPCS[k];
    if (N.c !== c.id) return;
    let placed = false;
    all.forEach((r) => (c.rooms[r].hs || []).forEach((h) => { if (h.talk !== undefined && String(h.talk) === k) placed = true; }));
    if (!placed) { console.log("   NPC " + N.name + " has no hotspot"); problems++; }
    if (N.img && !fs.existsSync(N.img)) { console.log("   NPC img missing: " + N.img); problems++; }
    if (N.img === undefined) { console.log("   NPC " + N.name + " img field missing"); problems++; }
    if (!N.qs || N.qs.length < 2) { console.log("   NPC " + N.name + " thin questions"); problems++; }
    if (N.press) {
      if (!c.clues[N.press.need]) { console.log("   NPC " + N.name + " press.need '" + N.press.need + "' is not a clue here"); problems++; }
      if (!c.clues[N.press.clue]) { console.log("   NPC " + N.name + " press.clue '" + N.press.clue + "' undefined"); problems++; }
    }
    if (N.press2) {
      if (!N.press) { console.log("   NPC " + N.name + " press2 without press"); problems++; }
      if (!c.clues[N.press2.need2]) { console.log("   NPC " + N.name + " press2.need2 '" + N.press2.need2 + "' is not a clue here"); problems++; }
      if (!c.clues[N.press2.clue]) { console.log("   NPC " + N.name + " press2.clue '" + N.press2.clue + "' undefined"); problems++; }
      if (N.press2.need2 === (N.press && N.press.need)) { console.log("   NPC " + N.name + " press2 reuses the same evidence"); problems++; }
      if (N.press2.hands && !D.ITEMS[N.press2.hands.id]) { console.log("   NPC " + N.name + " hands unknown item " + N.press2.hands.id); problems++; }
    }
    N.qs.forEach((qq, idx) => {
      if (!qq.q || !qq.a || !qq.az) { console.log("   NPC " + N.name + " q" + idx + " incomplete"); problems++; }
    });
    if (N.help) Object.keys(N.help).forEach((g) => {
      if ((c.gate || []).indexOf(g) < 0) { console.log("   NPC " + N.name + " help key '" + g + "' is not a gate clue"); problems++; }
    });
  });

  all.forEach((r) => {
    const room = c.rooms[r];
    if (!room.img || !fs.existsSync(room.img)) { console.log("   missing scene " + r + " -> " + room.img); problems++; }
    const hs = room.hs || [];
    hs.forEach((h) => {
      if (!(h.x >= 0 && h.y >= 0 && h.w > 0 && h.h > 0 && h.x + h.w <= 100.5 && h.y + h.h <= 100.5)) {
        console.log("   OOB " + r + "." + h.id + " (" + h.x + "," + h.y + "," + h.w + "," + h.h + ")"); problems++;
      }
    });
    for (let a = 0; a < hs.length; a++) for (let b = a + 1; b < hs.length; b++) {
      const A = hs[a], B = hs[b];
      const ox = Math.min(A.x + A.w, B.x + B.w) - Math.max(A.x, B.x);
      const oy = Math.min(A.y + A.h, B.y + B.h) - Math.max(A.y, B.y);
      if (ox > 1.5 && oy > 1.5) {
        // These areas open the in-game hotspot picker on pointer input.
        sharedHitAreas++;
      }
    }
  });
});

// witness items must land on a real object in a real room, and give a clue that exists there
Object.keys(D.TALK_U).forEach((key) => {
  const [item, target] = key.split("|");
  if (!D.ITEMS[item]) { console.log("TALK_U unknown item " + item); problems++; }
  const [room, obj] = target.split(".");
  let found = false, caseClues = null;
  D.CASES.forEach((c) => {
    if (c.rooms[room] && (c.rooms[room].hs || []).some((h) => h.id === obj)) { found = true; caseClues = c.clues; }
  });
  if (!found) { console.log("TALK_U target " + target + " is not a hotspot"); problems++; }
  const U = D.TALK_U[key];
  if (caseClues && U.clue && !caseClues[U.clue]) { console.log("TALK_U " + key + " clue '" + U.clue + "' undefined"); problems++; }
  if (!U.en || !U.zh) { console.log("TALK_U " + key + " missing text"); problems++; }
});

// every witness item should be handed out by somebody
Object.keys(D.ITEMS).forEach((id) => {
  if (!/^(wcard|hesktorch|mirakey|lenapage|ilyaglove|ambtag)$/.test(id)) return;
  let given = false;
  Object.keys(D.NPCS).forEach((k) => {
    const p = D.NPCS[k].press2;
    if (p && p.hands && p.hands.id === id) given = true;
  });
  if (!given) { console.log("item " + id + " is never handed out"); problems++; }
});

const files = fs.readdirSync("img").filter((f) => /\.jpg$/.test(f));
console.log("\nimg files: " + files.length + "   shared hit areas: " + sharedHitAreas + "   problems: " + problems);
process.exit(problems ? 1 : 0);
