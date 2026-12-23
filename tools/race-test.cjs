'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = process.cwd();
const THREE = require(path.join(root, 'game/vendor/three.min.js'));
const ctx = vm.createContext({ THREE, console, Math, Infinity, NaN, isFinite });

for (const file of ['solar.js', 'circuit.js', 'driving.js', 'race.js']) {
  const full = path.join(root, 'game/src', file);
  vm.runInContext(fs.readFileSync(full, 'utf8'), ctx, { filename: full });
}

const { Solar, Circuit, Race } = vm.runInContext('({ Solar, Circuit, Race })', ctx);
const DT = 1 / 120;
const IDLE = { gas: false, brake: false, turn: 0, drift: false };

function makeRace() {
  const sounds = [];
  const race = new Race(new Circuit(Solar), s => sounds.push(s));
  return { race, sounds };
}

function step(race, n, input = IDLE) {
  for (let i = 0; i < n; i++) race.step(typeof input === 'function' ? input(i) : input, DT);
}

function go(race) {
  race.start();
  step(race, Math.ceil(race.count / DT) + 1, IDLE);
  assert.equal(race.phase, 'race');
}

function test(name, fn) {
  fn();
  console.log('PASS', name);
}

// 1. Countdown + launch boost vs no launch boost
test('countdown', () => {
  const { race, sounds } = makeRace();
  race.start();
  assert.equal(race.phase, 'countdown');
  assert.ok(sounds.includes('count'));
  step(race, Math.ceil((race.count - 0.5) / DT), IDLE);
  step(race, Math.ceil(0.6 / DT), { ...IDLE, gas: true });
  assert.equal(race.phase, 'race');
  assert.ok(sounds.includes('go'));
  assert.ok(race.player.boost > 0, 'launch boost expected');

  const r2 = makeRace().race;
  go(r2);
  assert.equal(r2.player.boost, 0, 'no launch boost when idle');
});

// 2. Staying at start line never falsely counts a lap
test('no-false-lap-at-start', () => {
  const { race } = makeRace();
  go(race);
  step(race, 1200, IDLE);
  assert.equal(race.phase, 'race');
  assert.equal(race.player.lap, 1);
  assert.equal(race.player.splits.length, 0);
  assert.equal(race.player.finish, 0);
  assert.ok(race.player.s < 0);
});

// 3. Lap counting, finish, and results settlement
test('laps-and-results', () => {
  const { race, sounds } = makeRace();
  go(race);
  const L = race.track.length;
  const p = race.player;

  for (let lap = 1; lap <= Solar.laps; lap++) {
    p.s = lap * L - 1.5;
    p.d = 0;
    p.angle = 0;
    p.v = 25;
    step(race, 15, { ...IDLE, gas: true });
    assert.equal(p.splits.length, lap);
    if (lap < Solar.laps) assert.equal(p.lap, lap + 1);
  }
  assert.ok(p.finish > 0);
  assert.equal(race.phase, 'finish');
  assert.ok(sounds.includes('finish'));
  assert.equal(race.best, Math.min(...p.splits));
  step(race, Math.ceil(2.5 / DT), IDLE);
  assert.equal(race.phase, 'results');
});

// 4. Drift release boost (normal and super)
test('drift-release-boost', () => {
  const { race } = makeRace();
  go(race);
  race.boxes = [];
  race.pads = [];
  const p = race.player;
  p.s = 0; p.d = 0; p.angle = 0; p.v = 28;
  // Keep lateral offset at centre line while charging drift to avoid wall reset
  for (let i = 0; i < 180 && p.charge < 0.55; i++) {
    p.d = 0;
    step(race, 1, { gas: true, brake: false, turn: 1, drift: true });
  }
  assert.equal(p.drift, 1);
  assert.ok(p.charge >= 0.55 && p.charge < 1.15);
  step(race, 1, { gas: true, brake: false, turn: 0, drift: false });
  assert.equal(p.drift, 0);
  assert.equal(p.charge, 0);
  assert.ok(p.boost >= 0.8 && p.boost <= 0.9);
  assert.equal(race.note, 'DRIFT BOOST');

  p.s = 0; p.d = 0; p.angle = 0; p.v = 28; p.boost = 0; p.wall = 0;
  for (let i = 0; i < 600 && p.charge < 1.2; i++) {
    p.d = 0;
    step(race, 1, { gas: true, brake: false, turn: 1, drift: true });
  }
  assert.ok(p.charge >= 1.2);
  step(race, 1, { gas: true, brake: false, turn: 0, drift: false });
  assert.ok(p.boost >= 1.45);
  assert.equal(race.note, 'SUPER BOOST');
});

// 5. Wall scrape and recovery
test('wall-scrape-recovery', () => {
  const { race } = makeRace();
  go(race);
  const p = race.player;
  const edge = Solar.halfWidth - 0.56;
  p.s = 0; p.d = edge - 0.05; p.angle = 0.25; p.v = 26; p.drift = 1; p.charge = 0.5; p.boost = 0.9;
  step(race, 3, { gas: true, brake: false, turn: 1, drift: false });
  assert.ok(Math.abs(p.d) <= edge + 1e-6);
  assert.ok(p.wall > 0);
  assert.ok(p.v < 26);
  assert.equal(p.drift, 0);
  assert.equal(p.boost, 0);
  assert.ok(p.angle < 0, 'should steer inward off wall');

  const vAfterHit = p.v;
  step(race, 60, { gas: true, brake: false, turn: 0, drift: false });
  assert.equal(p.wall, 0);
  assert.ok(p.v > vAfterHit, 'should recover speed after scrape');
  assert.ok(Math.abs(p.d) <= edge + 1e-6);
});

// 6. AI continuous forward motion without teleporting
test('ai-continuous-no-teleport', () => {
  const { race } = makeRace();
  go(race);
  const ai = race.cars.filter(c => c.id > 0);
  const startS = ai.map(c => c.s);
  const prevS = ai.map(c => c.s);

  for (let i = 0; i < 10 / DT; i++) {
    race.step(IDLE, DT);
    for (let k = 0; k < ai.length; k++) {
      const c = ai[k];
      assert.ok(isFinite(c.s) && isFinite(c.d) && isFinite(c.v) && isFinite(c.angle));
      const ds = c.s - prevS[k];
      assert.ok(ds >= -1e-6 && ds < 1.5, `AI ${c.id} jumped ds=${ds} at tick ${i}`);
      prevS[k] = c.s;
    }
  }
  for (let k = 0; k < ai.length; k++) {
    assert.ok(ai[k].s - startS[k] > 120, `AI ${ai[k].id} stalled: ${ai[k].s - startS[k]}`);
  }
});

// 7. Four items and shield blocking trap
test('items-and-shield-block', () => {
  const { race } = makeRace();
  go(race);
  const p = race.player;

  p.item = 0; p.boost = 0; race.use(p);
  assert.equal(p.item, -1); assert.equal(p.boost, 2.1);

  p.item = 1; p.shield = 0; race.use(p);
  assert.equal(p.item, -1); assert.equal(p.shield, 10);

  p.item = 2; race.use(p);
  assert.equal(p.item, -1); assert.equal(race.traps.length, 1);
  assert.equal(race.traps[0].owner, p.id);
  assert.ok(Math.abs(race.traps[0].s - (p.s - 3.5)) < 1e-6);

  p.rank = 2; p.item = 3; p.magnet = 0; race.use(p);
  assert.equal(p.item, -1); assert.equal(p.magnet, 3.25);
  p.rank = 1; p.item = 3; p.magnet = 0; race.use(p);
  assert.equal(p.magnet, 1.55);

  // Shield blocks enemy trap
  p.safe = 0; p.spin = 0; p.shield = 10;
  race.traps.push({ s: p.s, d: p.d, owner: 1, life: 10 });
  race.collect(p, DT);
  assert.equal(p.shield, 0);
  assert.equal(p.spin, 0);
  assert.ok(p.safe > 0);
  assert.equal(race.note, 'BLOCKED');

  // Without shield, trap spins out and slows down
  p.safe = 0; p.v = 20; p.boost = 1;
  race.traps.push({ s: p.s, d: p.d, owner: 1, life: 10 });
  race.collect(p, DT);
  assert.ok(p.spin > 0);
  assert.ok(p.v < 15);
  assert.equal(p.boost, 0);
  assert.equal(race.note, 'SAND TRAP');
});

// Pickup crates are shared scenery but each kart can claim one once per lap.
// An AI claim must not make the player miss the same crate.
test('pickup-refresh-and-player-claim', () => {
  const { race } = makeRace();
  go(race);
  const p = race.player, ai = race.cars[1], box = race.boxes[0];
  p.s = box.s; p.d = box.d; p.lap = 1; p.item = -1;
  ai.s = box.s; ai.d = box.d; ai.lap = 1; ai.item = -1;
  race.collect(ai, DT);
  assert.ok(ai.item >= 0, 'AI should claim the crate');
  race.collect(p, DT);
  assert.ok(p.item >= 0, 'player should still claim an AI-claimed crate');
  p.item = -1;
  race.collect(p, DT);
  assert.equal(p.item, -1, 'a kart cannot claim the same crate twice in one lap');
  p.lap = 2;
  race.collect(p, DT);
  assert.ok(p.item >= 0, 'crate should refresh for the next lap');
});


// Full-distance integration with digital controls, no edits to race state.
test('three-lap-race-from-the-grid', () => {
  const { race, sounds } = makeRace();
  race.start();
  const car = race.player, track = race.track;
  let input;
  for (let tick = 0; tick < 160 / DT && race.phase !== 'results'; tick++) {
    if (tick % 10 === 0) {
      const curve = track.bend(car.s + 5);
      const apex = Math.max(-4, Math.min(4, curve * 111));
      const heading = (apex - car.d) * .09;
      const correction = .56 * curve + ((heading - car.angle) * 6.7 + 3.85 * heading) / Math.max(14, car.v);
      input = { ...IDLE, gas: true, turn: Math.abs(correction) < .0132 ? 0 : Math.sign(correction) };
    }
    race.step(input, DT);
  }
  assert.equal(race.phase, 'results');
  assert.equal(car.rank, 1);
  assert.equal(car.splits.length, 3);
  assert.equal(sounds.filter(x => x === 'finish').length, 1);
  assert(Math.abs(car.splits.reduce((a,b) => a+b, 0) - car.finish) < 1e-8);
  assert(sounds.includes('pickup'));
  race.start();
  assert.equal(race.player.item, -1);
  assert.equal(race.player.splits.length, 0);
  assert.equal(race.traps.length, 0);
  assert.equal(race.time, 0);
});
console.log('ALL 9 TESTS PASSED');
