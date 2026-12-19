const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const src = fs.readFileSync(path.join(__dirname, '../public/alpine-race/race.js'), 'utf8')
const { createRace, updateRace, finalStandings, course, lengthM } =
  new Function(src + '\nreturn {createRace, updateRace, finalStandings, course, lengthM}')()

function run(seed, steer, boost, fps) {
  const r = createRace(seed)
  const p = r.birds[0]
  assert.ok(r.birds.every(b => b.d === 0))
  const aim = v => steer && Math.abs(v) > 1.5 ? Math.sign(v) : 0
  const sub = Math.ceil(120 / fps)
  while (p.time === null && r.time < 90) {
    const target = course[p.gate]
    const input = {x:aim(target.x-p.x-p.dx*.16), y:aim(target.y-p.y-p.dy*.16), boost}
    for (let j=0; j<sub && p.time===null; j++) updateRace(r,input,1/(fps*sub))
    assert.ok(p.energy >= 0 && p.energy <= 1)
  }
  const frozen = JSON.stringify(r)
  const results = finalStandings(r)
  assert.equal(frozen, JSON.stringify(r))
  assert.ok(results.every(b => b.time > 0 && b.d === lengthM && b.gate === course.length))
  assert.ok(results[0].time <= results[1].time && results[1].time <= results[2].time)
  return {winner:results[0].i, hits:p.hits, time:p.time}
}

for (const fps of [30, 60, 120]) {
  const rivals = new Set()
  for (const seed of [0, .25, .5, .65, .9, 1]) {
    const idle = run(seed, false, false, fps)
    const onlyBoost = run(seed, false, true, fps)
    const piloted = run(seed, true, true, fps)
    assert.notEqual(idle.winner, 0)
    assert.notEqual(onlyBoost.winner, 0)
    assert.equal(piloted.winner, 0)
    assert.equal(piloted.hits, course.length)
    assert.ok(piloted.time < onlyBoost.time)
    rivals.add(idle.winner)
  }
  assert.equal(rivals.size, 2)
  console.log('Passed 18 race simulations at ' + fps + ' fps')
}
