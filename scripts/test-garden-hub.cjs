// Run after npm run build. Exercise the map's scripts and actual HTML in Node.
// Audio is simulated so this checks playback state, not the sound of the tune.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { parse } = require('next/dist/compiled/node-html-parser');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const hub = file => read('public/garden-hub/' + file);
const document = parse(hub('index.html'));
const $ = id => document.getElementById(id);
const noop = () => {};
const listeners = {};
function listen(type, callback) {
  (listeners[type] ??= []).push(callback);
}
function emit(type, target) {
  for (const fn of listeners[type]) fn({ target });
}
function storage(entries = []) {
  const data = new Map(entries);
  return {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key),
  };
}

// Supply only the DOM operations used by the standalone map.
const Element = $('scene').constructor;
Object.defineProperty(Element.prototype, 'children', {
  get() { return this.childNodes.filter(n => n.nodeType === 1); },
});
function prepare(el) {
  // This parser's toggle ignores the browser's optional force argument.
  const classes = el.classList;
  classes.toggle = (name, force = !classes.contains(name)) => {
    if (force) classes.add(name);
    else classes.remove(name);
    return force;
  };
  Object.defineProperty(el, 'className', {
    get: () => el.getAttribute('class') || '',
    set: value => el.setAttribute('class', value),
  });
  el.dataset = {};
  el.style = { setProperty: noop };
  el.focus = noop;
  el.addEventListener = listen;
  el.append = child => el.appendChild(child);
  el.replaceChildren = () => { el.innerHTML = ''; };
  return el;
}
document.querySelectorAll('*').forEach(prepare);
document.documentElement = document.querySelector('html');
document.createElement = tag => prepare(parse('<' + tag + '></' + tag + '>').firstChild);
document.createElementNS = (_, tag) => document.createElement(tag);
document.addEventListener = listen;
$('viewport').scrollTo = noop;
$('panel').showModal = () => { $('panel').open = true; };
$('panel').close = () => { $('panel').open = false; };

let unlocked = false;
let notes = 0;
class AudioContext {
  currentTime = 0;
  state = 'suspended';
  createGain() {
    return { connect: next => next, gain: {
      cancelScheduledValues: noop, setTargetAtTime: noop, setValueAtTime: noop,
      linearRampToValueAtTime: noop, exponentialRampToValueAtTime: noop,
    } };
  }
  createDelay() { return { connect: noop, delayTime: {} }; }
  createBiquadFilter() { return { connect: noop, frequency: {} }; }
  createOscillator() { return { connect: next => next, frequency: {}, start: () => notes++, stop: noop }; }
  async resume() {
    if (!unlocked) throw new Error('Tap required');
    this.state = 'running';
    this.onstatechange();
  }
  async suspend() { this.state = 'suspended'; this.onstatechange(); }
}
const localStorage = storage();
const sessionStorage = storage([['kidgarden-hub-time', 'day']]);
const context = vm.createContext({
  document, Element, window: { addEventListener: listen }, location: { protocol: 'https:' },
  localStorage, sessionStorage, AudioContext, matchMedia: () => ({ matches: true }),
  setTimeout: noop, clearTimeout: noop, setInterval: noop, clearInterval: noop,
});
const run = code => vm.runInContext(code, context);
run(hub('season.js'));
assert.equal(run('gardenSeason.active(new Date(2026, 11, 1))'), true);
assert.equal(run('gardenSeason.active(new Date(2027, 0, 1))'), false);
const blocked = vm.createContext({});
vm.runInContext(hub('season.js'), blocked);
assert.equal(vm.runInContext('gardenSeason.active(new Date(2026, 11, 23))', blocked), true);
assert.equal(vm.runInContext("gardenSeason.collect('red')", blocked), false);
run('gardenSeason.choose(false)');
run(hub('music.js'));
run(hub('hub.js'));

const directory = parse(read('.next/server/app/games.html'));
const routes = JSON.parse(run('JSON.stringify(destinations.map(d => d[0]))'));
for (const id of routes) {
  assert.ok(fs.existsSync(path.join(__dirname, '../app', id, 'page.tsx')), id);
  if (id !== 'games') assert.ok(directory.querySelector('main a[href="/' + id + '"]'), id);
}
for (const a of document.querySelectorAll('.place')) assert.ok(routes.includes(a.dataset.path));

assert.equal(notes, 0);
unlocked = true;
emit('pointerup', $('scene'));
assert.ok(notes > 0);
assert.equal($('music').title, 'Turn off music');
document.hidden = true;
emit('visibilitychange');
assert.equal(run('music.playing'), false);
document.hidden = false;
emit('visibilitychange');
assert.equal(run('music.playing'), true);
$('music').onclick();
emit('pointerup', $('scene'));
assert.equal(run('music.playing'), false);
const saved = () => JSON.parse(localStorage.getItem('kidgarden-hub-v1'));
assert.equal(saved().music, false);

assert.equal($('count').textContent, '0/6');
$('quest').onclick();
assert.ok($('find-bee').classList.contains('hinted'));
for (const id of ['bee', 'butterfly', 'lady', 'firefly', 'moth', 'owl']) {
  const target = $('find-' + id);
  if (id === 'firefly') {
    assert.equal(target.hidden, true);
    $('time').onclick();
    assert.equal(sessionStorage.getItem('kidgarden-hub-time'), 'night');
  }
  assert.equal(target.hidden, false);
  target.onclick();
  const fact = run('friends.find(f => f.id === "' + id + '").fact');
  assert.ok($('message').textContent.includes(fact), id);
  assert.equal($('message').querySelector('img').src, id + '.webp');
}
$('find-owl').onclick();
assert.equal(saved().found.length, 6);
assert.equal($('count').textContent, '6/6');
$('journal').onclick();
assert.equal($('content').querySelectorAll('.find').length, 6);
assert.equal(saved().music, false);
assert.equal($('morning').src, 'day.webp');
$('content').querySelector('.season-switch').onclick();
assert.equal($('morning').src, 'christmas-day.webp');
assert.equal($('evening').src, 'christmas-night.webp');
assert.equal($('fir').hidden, false);
$('fir').onclick();
assert.equal($('content').querySelectorAll('.ornaments a').length, 3);
$('panel').close();
for (const color of ['red', 'blue']) {
  assert.equal(run(`gardenSeason.collect('${color}')`), true);
  assert.equal(run(`gardenSeason.collect('${color}')`), false);
  run('arrive()');
  assert.equal($('fir').querySelector('.' + color).hidden, false);
  assert.ok($('message').textContent.includes(color));
  assert.equal(run('gardenSeason.homecoming()'), null);
}

// Boot the actual studio with the same two stores and paint the star.
const studioFile = name => read('public/garden-play/' + name);
const studio = parse(studioFile('index.html'));
studio.documentElement = studio.querySelector('html');
const artContext = vm.createContext({
  document: studio, localStorage, sessionStorage, window: { scrollTo: noop },
  location: { protocol: 'https:', hash: '#coloring-game' }, URLSearchParams,
  setTimeout: noop, clearTimeout: noop, addEventListener: noop,
});
for (const source of [hub('season.js'), studioFile('art.js'), studioFile('games.js')]) {
  vm.runInContext(source, artContext);
}
const star = studio.querySelector('[data-star]');
assert.equal(star.getAttribute('aria-label'), 'Star, unpainted');
star.onclick();
assert.equal(star.getAttribute('aria-label'), 'Star, Red');
studio.getElementById('undo').onclick();
assert.equal(star.getAttribute('aria-label'), 'Star, unpainted');
studio.getElementById('next').onclick();
assert.equal(studio.getElementById('subject').textContent, 'Bunny');
run('arrive()');
assert.ok($('fir').classList.contains('complete'));
assert.ok($('message').textContent.includes('Merry Christmas'));
$('journal').onclick();
$('content').querySelector('.season-switch').onclick();
assert.equal($('fir').hidden, true);
assert.equal($('evening').src, 'night.webp');
assert.equal(saved().found.length, 6);
assert.equal(saved().music, false);
assert.equal(run('gardenSeason.colors.every(gardenSeason.found)'), true);
console.log('Passed links, music, clues, animal finds, Journal, season switch, coloring and all three ornaments.');
