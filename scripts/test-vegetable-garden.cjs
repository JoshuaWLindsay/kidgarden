const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const game = {};
const source = fs.readFileSync(path.join(__dirname, '../lib/vegetable-garden.ts'), 'utf8');
new Function('exports', ts.transpile(source, {
  module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020,
}))(game);
const { comparison, newGarden, restoreGarden, ripe, updateGarden } = game;

let garden = newGarden();
const use = (tool, index = 0) => { garden = updateGarden(garden, { tool, index }); };
use('water');
use('lettuce');
use('pick', 9);
assert.deepEqual(garden, newGarden());
for (const [i, kind] of ['carrot', 'lettuce', 'carrot'].entries()) {
  use('dig', i);
  assert.equal(garden.plots[i], 'hole');
  use(kind, i);
  use('pick', i);
  assert.equal(garden.basket, null);
  use('water', i);
}
use('light', 2);
for (let i = 0; i < 2; i++) use('week');
assert.deepEqual(garden.plots.map(p => p.growth), [4, 4, 4], 'Seeds sprout before shade slows growth');
for (let i = 0; i < 3; i++) use('week');
assert.deepEqual(garden.plots.map(p => p.growth), [8, 8, 6], 'Growth pauses in dry soil');
for (let i = 0; i < 2; i++) use('water', i);
use('week');
use('week');
assert.deepEqual(garden.plots.map(ripe), [false, true, false]);
use('pick', 1);
assert.equal(garden.basket, 'lettuce');
const saved = restoreGarden(JSON.stringify(garden));
assert.deepEqual(saved, garden);
use('week');
use('dig', 1);
assert.deepEqual(saved, garden, 'The garden waits while Wilfred eats');
use('feed');
use('feed');
assert.deepEqual(garden.fed, { carrot: 0, lettuce: 1 });
use('week');
use('week');
use('water');
use('week');
use('week');
assert.ok(ripe(garden.plots[0]));
use('pick');
use('feed');
assert.deepEqual(garden.plots, ['soil', 'soil', saved.plots[2]]);
assert.deepEqual(garden.fed, { carrot: 1, lettuce: 1 });
assert.deepEqual(comparison('water', 4).map(p => p.growth), [12, 4]);
assert.deepEqual(comparison('light', 4).map(p => p.growth), [12, 8]);
for (const bad of [null, 'bad', '{}', JSON.stringify({ ...garden, plots: [null, 'soil', 'soil'] }),
  JSON.stringify({ ...garden, basket: 'pea' }), JSON.stringify({ ...garden, week: -1 })]) {
  assert.deepEqual(restoreGarden(bad), newGarden());
}
console.log('Garden passed planting, moisture, sunlight, time lapse, both meals, experiments and saved games.');
