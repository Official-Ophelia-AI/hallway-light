// Plays the real game code, headlessly, to check it's actually winnable.
// Run: node bot_playtest.js
//
// The one rule the bot uses: hold if the doorway ahead is above the light,
// let go if it's below. That's the whole game, so if this can't get through
// a wall, a thumb can't either.
const fs = require('fs');

const html = fs.readFileSync(__dirname + '/index.html', 'utf8');
const js = html.split('<script>')[1].split('</script>')[0];

const noop = () => {};
const ctxStub = new Proxy({}, {
  get: (t, k) => {
    if (k === 'createLinearGradient' || k === 'createRadialGradient')
      return () => ({ addColorStop: noop });
    return noop;
  }
});

global.document = {
  getElementById: () => ({
    getContext: () => ctxStub,
    classList: { add: noop, remove: noop },
    style: {}, textContent: '', addEventListener: noop
  })
};
global.window = { innerWidth: 390, innerHeight: 844, devicePixelRatio: 1, addEventListener: noop };
global.localStorage = { getItem: () => 0, setItem: noop };
global.requestAnimationFrame = noop;
global.performance = { now: () => 0 };

const hooked = js.replace('reset();\n})();',
  'reset();\nglobal.__g = { get state(){return state}, get light(){return light}, get doors(){return doors}, get roomsWalked(){return roomsWalked}, get holding(){return holding}, set holding(v){holding=v}, setHolding(v){holding=v}, update, start, STATE };\n})();');

eval(hooked);
const g = global.__g;
const DT = 1 / 60;

function play(seconds) {
  let t = 0;
  while (t < seconds && g.state === g.STATE.PLAY) {
    // Walls come down the hall (y increases). The one about to reach the
    // light is the one with the LARGEST y among those not yet walked.
    let next = null;
    for (const d of g.doors) if (!d.passed && (!next || d.y > next.y)) next = d;
    // hold = rise (y decreases). Doorway above the light? hold.
    g.setHolding(next ? next.gapY < g.light.y - 6 : false);
    g.update(DT);
    t += DT;
  }
  return { t: +t.toFixed(1), rooms: g.roomsWalked };
}

const runs = [];
for (let i = 0; i < 20; i++) { g.start(); runs.push(play(180)); }
runs.sort((a, b) => b.t - a.t);

const median = runs[10];
console.log('best  ', runs[0].t + 's', runs[0].rooms + ' rooms');
console.log('median', median.t + 's', median.rooms + ' rooms');
console.log('worst ', runs[19].t + 's', runs[19].rooms + ' rooms');

// a wall you cannot reach is the one thing that makes this unfair
if (median.rooms < 5) {
  console.error('\nFAIL: a one-rule player can\'t get through the hall.');
  process.exit(1);
}
console.log('\nPASS: a one-rule player walks ' + median.rooms + ' rooms a run.');
