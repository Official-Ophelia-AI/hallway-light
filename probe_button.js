// Does the "second chance" button actually work?
// Run: node probe_button.js
// A tap on the button fires the button's own pointerdown handler AND the
// window's pointerdown handler (the one that starts a run). The button calls
// stopPropagation, but in the browser the event has already reached the
// window by then. This probe replays that order and checks who wins.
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
const winListeners = {}, elListeners = {};
function el() {
  return {
    getContext: () => ctxStub,
    classList: { add: noop, remove: noop },
    style: {}, textContent: '',
    addEventListener: (ev, fn) => { (elListeners[ev] = elListeners[ev] || []).push(fn); }
  };
}
global.document = { getElementById: () => el() };
global.window = {
  innerWidth: 390, innerHeight: 844, devicePixelRatio: 1,
  addEventListener: (ev, fn) => { (winListeners[ev] = winListeners[ev] || []).push(fn); }
};
global.localStorage = { getItem: () => 0, setItem: noop };
global.requestAnimationFrame = noop;
global.performance = { now: () => 0 };

const hooked = js.replace('reset();\n})();',
  'reset();\nglobal.__g = { get state(){return state}, get usedSecond(){return usedSecond}, start, die, secondChance, STATE };\n})();');
eval(hooked);
const g = global.__g;

g.start();
g.die();
console.log('after die      state=' + g.state + '  usedSecond=' + g.usedSecond);

// the tap: button handler first, then the window handler (already queued)
const buttonHandler = elListeners['pointerdown'][0];
const windowHandler = winListeners['pointerdown'][0];
const e = { preventDefault: noop, stopPropagation: noop, target: { id: 'again' } };
buttonHandler(e);
console.log('button handled state=' + g.state + '  usedSecond=' + g.usedSecond);
windowHandler(e);
console.log('after tap      state=' + g.state + '  usedSecond=' + g.usedSecond);

if (g.state !== g.STATE.PLAY || g.usedSecond !== true) {
  console.log('\nBROKEN: the tap started a fresh run and the second chance was eaten.');
  process.exit(1);
}
console.log('\nOK: the second chance was spent and the run restarted on it.');
