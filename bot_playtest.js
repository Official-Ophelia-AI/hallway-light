// Test player for Hallway Light.
//
// Run:  node bot_playtest.js
// Needs: index.html in the same folder, node on PATH.
//
// The bot is deliberately dumb: one rule, no look-ahead. If a dumb bot can
// last 30+ seconds, a human with eyes can. If it dies in 9 seconds at the
// same spot every run, the game is broken, not the bot.
//
// Screen coordinates: y grows DOWNWARD. Doors spawn above the screen at
// negative y and scroll down toward the light. So "the next wall I have to
// get through" is the door with the LARGEST y that is still <= light.y.
// (Getting that backwards cost me most of an afternoon: every bot I wrote
// filtered out the very doors it needed to aim at.)

const fs = require('fs');
const vm = require('vm');

const W = 390, H = 844;

function makeSandbox() {
  const els = {};
  function El() { return { textContent:'', style:{}, classList:{ add(){}, remove(){} }, addEventListener(){} }; }
  const document = { getElementById: id => els[id] || (els[id] = El()) };
  const window = { innerWidth:W, innerHeight:H, devicePixelRatio:1, addEventListener(){} };
  const localStorage = { getItem:()=>0, setItem(){} };
  const ctx2d = new Proxy({}, { get:(t,k) => {
    if (k === 'createRadialGradient' || k === 'createLinearGradient') return () => ({ addColorStop(){} });
    return () => {};
  }});
  const canvas = { getContext:()=>ctx2d, style:{} };
  document.getElementById = id => id === 'c' ? canvas : (els[id] || (els[id] = El()));

  const sandbox = { window, document, localStorage, performance:{ now:()=>0 },
                    requestAnimationFrame:()=>{}, console, Math };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);

  const html = fs.readFileSync(__dirname + '/index.html', 'utf8');
  const js = html.slice(html.indexOf('<script>') + 8, html.indexOf('</script>'));
  const PROBE = 'reset();\n' +
    'globalThis.__t = { reset, update, start, doorEdges, reachWindow,' +
    ' get state(){return state}, get light(){return light}, get doors(){return doors},' +
    ' get roomCount(){return roomsWalked}, get speed(){return speed},' +
    ' get why(){return dieReason}, setHolding(v){holding=v} };\n})();';
  if (!js.includes('reset();\n})();')) throw new Error('probe anchor not found in index.html');
  vm.runInContext(js.replace('reset();\n})();', PROBE), sandbox);
  return sandbox;
}

function makeRng(sandbox) {
  let seed = 1;
  sandbox.Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  return v => { seed = v; };
}

function play(T, setSeed, s) {
  setSeed(s);
  T.start();
  audit.seen = new Set(T.doors);   // fresh run: the opening three are fixed
  let f = 0;
  while (f < 40000 && T.state === 1) {
    const ls = T.light;
    // next wall to get through: largest y still at or above the light
    let d = null;
    for (const x of T.doors) {
      if (x.y > ls.y) continue;          // already scrolled below me
      if (!d || x.y > d.y) d = x;        // closest one coming down
    }
    let hold = false;
    if (d) {
      const e = T.doorEdges(d);
      hold = ls.y > (e.top + e.bottom) / 2 + 6;   // gap is above me: rise
    }
    T.setHolding(hold);
    T.update(1 / 60);
    audit();
    f++;
  }
  return { secs: f / 60, rooms: T.roomCount, why: T.why };
}

const sandbox = makeSandbox();
const setSeed = makeRng(sandbox);
const T = sandbox.__t;

// Reachability audit. The rule the generator promises: every new doorway's
// gap sits within `reach` of the doorway before it, measured at the speed
// the hall will be scrolling when it arrives. If that ever breaks, a player
// gets a doorway they physically cannot cross, which is the bug that made
// the first version unplayable.
//
// Checked at SPAWN, against the door objects themselves, because a doorway
// must be judged by the promise it was given, not by the speed the hall
// happens to be at when it's later looked at.
let unreachable = 0, pairs = 0;
function audit() {
  if (!audit.seen) audit.seen = new Set(T.doors);
  for (const d of T.doors) {
    if (audit.seen.has(d)) continue;
    audit.seen.add(d);
    // The door it hangs off: the one just below it on the screen (new doors
    // are pushed at the top, above everything else), so the neighbour we want
    // has the SMALLEST y that is still greater than d.y.
    let nb = null;
    for (const x of T.doors) {
      if (x === d) continue;
      if (x.y > d.y && (!nb || x.y < nb.y)) nb = x;
    }
    if (!nb) continue;
    pairs++;
    const need = Math.abs(d.gapY - nb.gapY);
    const reach = T.reachWindow(d.spacing, d.granted);
    if (need > reach + 0.01) unreachable++;
  }
}

const runs = [];
for (let i = 1; i <= 15; i++) runs.push(play(T, setSeed, i * 7919 + 13));

runs.forEach((r, i) =>
  console.log(String(i).padStart(2), 'secs', r.secs.toFixed(1).padStart(5), 'rooms', r.rooms));
const secs = runs.map(r => r.secs).sort((a, b) => a - b);
const rooms = runs.map(r => r.rooms).sort((a, b) => a - b);
console.log('median secs', secs[7].toFixed(1), ' max', secs[secs.length - 1].toFixed(1));
console.log('rooms median', rooms[7], 'max', rooms[rooms.length - 1]);
console.log('unreachable doorway pairs:', unreachable, 'of', pairs);

// A game where a one-rule player dies in seconds is broken.
if (secs[7] < 15) { console.log('FAIL: median under 15s, the game is not playable'); process.exit(1); }
if (unreachable > 0) { console.log('FAIL: the generator made an impossible doorway'); process.exit(1); }
console.log('OK');
