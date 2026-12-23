const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const source = fs.readFileSync(path.join(__dirname, '../lib/carrot-quest.ts'), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const game = {};
new Function('exports', compiled)(game);
const { begin, directions, mazes, play, trail } = game;

function follow(run, target) {
  const maze = mazes[run.level];
  for (const step of trail({ ...maze, carrot: target }, run.cell)) {
    const direction = directions.find(d => maze.paths[run.cell][d] === step);
    assert.ok(direction, 'Hint must use a real passage');
    run = play(run, direction);
    assert.equal(run.cell, step);
  }
  return run;
}

let run = begin();
let lastLength = 0;
for (const [level, maze] of mazes.entries()) {
  const { columns, paths, start, carrot, leaves } = maze;
  assert.equal(run.level, level);
  assert.equal(run.cell, start);
  assert.equal(run.previousLeaves, level * 3);
  assert.equal(new Set(leaves).size, 3);
  const visited = new Set([start]);
  for (const cell of visited) {
    for (const [i, direction] of directions.entries()) {
      const next = paths[cell][direction];
      const moved = play({ ...run, cell }, direction);
      if (next === undefined || cell === carrot) {
        assert.equal(moved.cell, cell);
        continue;
      }
      assert.equal(moved.cell, next);
      assert.equal(next - cell, [-columns, 1, columns, -1][i]);
      if (i % 2) assert.equal(Math.floor(next / columns), Math.floor(cell / columns));
      assert.equal(paths[next][directions[(i + 2) % 4]], cell);
      visited.add(next);
    }
  }
  assert.equal(visited.size, paths.length);
  for (const cell of visited) {
    const hint = play({ ...run, cell }, 'sniff').hint;
    assert.deepEqual(hint, trail(maze, cell).slice(0, 3));
    assert.equal(follow({ ...run, cell }, carrot).cell, carrot);
  }
  const route = trail(maze, start);
  assert.ok(route.length > lastLength);
  lastLength = route.length;
  const direct = follow(run, carrot);
  assert.equal(direct.eaten.length, 2);
  assert.deepEqual(play(direct, 'restart'), run);
  assert.deepEqual(play(run, 'next'), run);
  for (const leaf of leaves) run = follow(run, leaf);
  run = follow(run, leaves[0]);
  assert.equal(run.eaten.length, 3);
  run = play(follow(run, carrot), 'next');
  console.log(`Maze ${level + 1}: ${visited.size} reachable cells, ${route.length} steps, all leaves collectible`);
}
assert.deepEqual(run, begin(), 'Play again resets the whole quest');
