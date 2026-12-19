const assert = require('node:assert/strict');
const ts = require('typescript');
const fs = require('node:fs');
const source = fs.readFileSync(require('node:path').join(__dirname, '../lib/falcon-audio.ts'), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const mod = { exports: {} };
new Function('exports', 'module', compiled)(mod.exports, mod);
const { findWingStrokes, passedCue, DEFAULT_WING_STROKES, FalconFlightAudio } = mod.exports;
const near = (actual, expected, tolerance, label) => assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: ${actual} is not within ${tolerance} of ${expected}`);

// A cue is passed once per loop, including across the loop point.
assert.equal(passedCue(0.08, 0.11, 0.1), true);
assert.equal(passedCue(0.1, 0.12, 0.1), false);
assert.equal(passedCue(0.09, 0.1, 0.1), true);
assert.equal(passedCue(0.2, 0.3, 0.1), false);
assert.equal(passedCue(0.97, 0.02, 0), true);
assert.equal(passedCue(0.97, 0.02, 0.99), true);
assert.equal(passedCue(0.97, 0.02, 0.5), false);
assert.equal(passedCue(0.4, 0.4, 0.4), false);
let fired = 0;
for (let frame = 0, clock = 0; frame < 600; frame++) {
  const next = (clock + 1 / 60) % 1;
  if (passedCue(clock, next, 0.1)) fired++;
  clock = next;
}
assert.equal(fired, 10, 'ten seconds of a one-second loop pass a cue ten times');

// Wing-tip heights of Pip's Flap clip (1s loop), measured from the GLB every 0.05s.
const pip = [0.487, 0.461, 0.434, 0.358, 0.277, 0.172, 0.066, -0.019, -0.1, -0.131, -0.16, -0.132, -0.102, -0.022, 0.062, 0.169, 0.273, 0.355, 0.432, 0.46];
const strokes = findWingStrokes(pip, 1);
near(strokes.down.start, 0.1, 0.026, 'downstroke start');
near(strokes.down.peak, 0.25, 0.03, 'downstroke peak');
near(strokes.down.end, 0.4, 0.026, 'downstroke end');
near(strokes.up.start, 0.6, 0.026, 'upstroke start');
near(strokes.up.peak, 0.75, 0.03, 'upstroke peak');
near(strokes.up.end, 0.9, 0.026, 'upstroke end');
for (const kind of ['down', 'up']) for (const key of ['start', 'peak', 'end']) near(strokes[kind][key], DEFAULT_WING_STROKES[kind][key], 0.03, `default ${kind} ${key}`);

// A faster clip that begins mid-upstroke: strokes may wrap around the loop point.
const wave = Array.from({ length: 48 }, (_, i) => Math.sin((i / 48) * 2 * Math.PI));
const wrapped = findWingStrokes(wave, 0.5);
near(wrapped.down.peak, 0.25, 0.011, 'sine downstroke peak');
assert.ok(wrapped.up.start > 0.25 && wrapped.up.start < 0.5, 'upstroke starts late in the loop');
near(wrapped.up.peak, 0.5, 0.011, 'sine upstroke peaks at the loop point');
assert.ok(wrapped.up.end > 0.5 && wrapped.up.end < 0.75, 'upstroke runs past the loop point');

// A wing that never moves, or too few samples, gives no strokes.
assert.equal(findWingStrokes(new Array(40).fill(1.2), 1), null);
assert.equal(findWingStrokes([0, 1, 0], 1), null);

// With no audio device (as here in Node) every call is a safe no-op.
const audio = new FalconFlightAudio();
audio.startFlight(); audio.setBoost(true); audio.wingStroke('down', 0.15, 0.15); audio.quietWings();
audio.pause(); audio.resume(); audio.setMuted(true); audio.finish(); audio.dispose();
console.log('Falcon audio checks passed: cue timing, wing-stroke detection, and silent fallback.');
