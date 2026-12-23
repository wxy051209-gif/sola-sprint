'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = process.cwd();
const THREE = require(path.join(root, 'game/vendor/three.min.js'));
const ctx = vm.createContext({ THREE, console, Math, Infinity, NaN, isFinite });

for (const file of ['solar.js', 'midnight.js', 'riso.js', 'circuit.js', 'driving.js', 'race.js']) {
  const full = path.join(root, 'game/src', file);
  vm.runInContext(fs.readFileSync(full, 'utf8'), ctx, { filename: full });
}

const { Solar, Midnight, Riso, Circuit, Race } = vm.runInContext('({ Solar, Midnight, Riso, Circuit, Race })', ctx);
const DT = 1 / 120;
const IDLE = { gas: false, brake: false, turn: 0, drift: false };

function makeRace(theme = Solar, opts = {}) {
  const sounds = [];
  const race = new Race(new Circuit(theme), s => sounds.push(s), opts);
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


// Human/player pickup via Race.step() travel & crossing for all four item types,
// nearest-crate claim, no large-dt tunneling, and next-lap crate refresh.
test('player-pickup-all-four-items-via-step', () => {
  for (const theme of [Solar, Midnight, Riso]) {
    // Rank 4 uses balanced pool [0, 1, 2, 3]; pick deterministic random() values
    // that select each of the four items cleanly during actual Race.step() travel.
    const targets = [
      { id: 0, roll: 0.05, name: 'boost' },
      { id: 1, roll: 0.30, name: 'shield' },
      { id: 2, roll: 0.55, name: 'trap' },
      { id: 3, roll: 0.80, name: 'magnet' }
    ];
    for (const target of targets) {
      const { race, sounds } = makeRace(theme);
      go(race);
      const p = race.player;
      assert.equal(p.id, 0);
      assert.equal(p.lap, 1);
      assert.equal(p.item, -1);

      const box = race.boxes[2]; // row 0, d = +1.75
      assert.equal(box.claims[0], undefined, 'fresh Race box claims[0] starts undefined');
      // Place 3 AI cars ahead and 4 behind so player is rank 4 (pool [0,1,2,3])
      race.cars.forEach((c, idx) => {
        if (idx === 0) return;
        c.s = idx <= 3 ? box.s + 50 + idx * 10 : box.s - 60 - idx * 5;
        c.d = -4;
      });
      // Position player ahead of crate approach and drive through via Race.step()
      p.s = box.s - 3.2;
      p.d = box.d;
      p.v = 26;
      p.angle = 0;
      p.boost = 0; p.shield = 0; p.magnet = 0;
      race.traps = [];
      race.random = () => target.roll;

      for (let i = 0; i < 40 && p.item === -1; i++) {
        p.d = box.d;
        race.step({ gas: true, brake: false, turn: 0, drift: false }, DT);
      }
      assert.equal(p.item, target.id, `${theme.id}: expected player to acquire ${target.name} via Race.step`);
      assert.equal(box.claims[0], 1, `${theme.id}: crate should record player lap 1 claim`);
      assert.ok(sounds.includes('pickup'), `${theme.id}: pickup sound should fire`);

      // Activate item with Race.use(player) and verify actual gameplay effect
      const trapsBefore = race.traps.length;
      race.use(p);
      assert.equal(p.item, -1, `${theme.id}: slot should clear after Race.use`);
      if (target.id === 0) {
        assert.ok(p.boost >= 2.0, `${theme.id}: boost item should apply boost`);
      } else if (target.id === 1) {
        assert.equal(p.shield, 10, `${theme.id}: shield item should grant 10s shield`);
      } else if (target.id === 2) {
        assert.equal(race.traps.length, trapsBefore + 1, `${theme.id}: trap item should spawn hazard`);
        assert.equal(race.traps[race.traps.length - 1].owner, 0, `${theme.id}: trap owner should be player`);
      } else if (target.id === 3) {
        assert.ok(p.magnet >= 3.0, `${theme.id}: magnet item should engage slipstream pull`);
      }

      // Same crate cannot be re-claimed on lap 1 by driving across it again
      p.s = box.s - 3.2; p.d = box.d; p.v = 26; p.angle = 0;
      for (let i = 0; i < 40; i++) {
        p.d = box.d;
        race.step({ gas: true, brake: false, turn: 0, drift: false }, DT);
      }
      assert.equal(p.item, -1, `${theme.id}: same crate must not re-trigger on same lap`);

      // On lap 2, driving across the same crate position must refresh and yield an item again
      p.lap = 2;
      p.s = race.track.length + box.s - 3.2; p.d = box.d; p.v = 26; p.angle = 0;
      race.cars.forEach((c, idx) => {
        if (idx === 0) return;
        c.s = idx <= 3 ? p.s + 50 + idx * 10 : p.s - 60 - idx * 5;
      });
      for (let i = 0; i < 40 && p.item === -1; i++) {
        p.d = box.d;
        race.step({ gas: true, brake: false, turn: 0, drift: false }, DT);
      }
      assert.equal(p.item, target.id, `${theme.id}: crate must refresh on lap 2 via Race.step`);
      assert.equal(box.claims[0], 2);
    }
  }
});

// Nearest-crate claim & swept crossing (no wrong-crate bias, no high-speed tunneling).
test('player-pickup-nearest-crate-and-no-tunneling', () => {
  const { race } = makeRace(Midnight);
  go(race);
  const p = race.player;
  const row0 = race.boxes.slice(0, 4); // d = [-5.25, -1.75, +1.75, +5.25]

  // Move AI away from row 0
  race.cars.forEach((c, idx) => { if (idx) c.s = -200; });

  // Drive at d = +0.45: closer to box[2] (+1.75, dist 1.30) than box[1] (-1.75, dist 2.20)
  p.s = row0[2].s - 3.0; p.d = 0.45; p.v = 26; p.angle = 0; p.item = -1;
  for (let i = 0; i < 40 && p.item === -1; i++) {
    p.d = 0.45;
    race.step({ gas: true, brake: false, turn: 0, drift: false }, DT);
  }
  assert.ok(p.item >= 0, 'player should pick up nearest crate');
  assert.equal(row0[2].claims[0], 1, 'should claim nearest crate (+1.75)');
  assert.equal(row0[1].claims[0], undefined, 'must not claim farther left crate (-1.75)');

  // Swept crossing: even with a coarse dt step that leaps over box.s, crate is still collected
  const boxNext = race.boxes[4]; // row 1, d = -5.25
  p.item = -1;
  p.s = boxNext.s - 2.2; p.d = boxNext.d; p.v = 45; p.angle = 0;
  race.step({ gas: true, brake: false, turn: 0, drift: false }, 0.1);
  assert.ok(p.s > boxNext.s + 1.9, 'kart stepped past box.s in one tick');
  assert.ok(p.item >= 0, 'swept crossing must prevent high-speed crate tunneling');
  assert.equal(boxNext.claims[0], 1);
});

// Midnight theme full 3-lap integration race from grid to results.
test('midnight-three-lap-race-from-the-grid', () => {
  const { race, sounds } = makeRace(Midnight);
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
  assert(sounds.includes('pickup'));
});

// Riso Grand Prix theme full 3-lap integration race from grid to results.
test('riso-three-lap-race-from-the-grid', () => {
  const { race, sounds } = makeRace(Riso);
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
  assert(sounds.includes('pickup'));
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

// 14. Four-tier AI difficulty changes AI pace only; player physics stay identical.
test('difficulty-tiers-ai-pace-and-player-physics-invariance', () => {
  const aiProgress = {};
  const playerSnap = {};
  for (const diff of ['easy', 'normal', 'hard', 'hell']) {
    const { race } = makeRace(Riso, { difficulty: diff });
    assert.equal(race.difficulty, diff);
    go(race);
    // Drive player forward on a clean straight with identical inputs and no collisions
    race.boxes = [];
    race.pads = [];
    const p = race.player;
    p.s = 120; p.d = 0; p.v = 0; p.angle = 0;
    race.cars.forEach((c, idx) => { if (idx) { c.s = 250 + idx * 14; c.d = (idx % 2 ? 1 : -1) * 2.4; } });
    for (let i = 0; i < 6 / DT; i++) {
      race.step({ gas: true, brake: false, turn: 0, drift: false }, DT);
    }
    playerSnap[diff] = { s: p.s, v: p.v, d: p.d };
    const ai = race.cars.filter(c => c.id > 0);
    aiProgress[diff] = ai.reduce((sum, c) => sum + c.s, 0) / ai.length;
  }
  assert.ok(aiProgress.easy < aiProgress.normal, `expected easy (${aiProgress.easy}) < normal (${aiProgress.normal})`);
  assert.ok(aiProgress.normal < aiProgress.hard, `expected normal (${aiProgress.normal}) < hard (${aiProgress.hard})`);
  assert.ok(aiProgress.hard < aiProgress.hell, `expected hard (${aiProgress.hard}) < hell (${aiProgress.hell})`);
  // Player handling & acceleration must be bit-for-bit invariant across all difficulties
  for (const diff of ['easy', 'hard', 'hell']) {
    assert.equal(playerSnap[diff].s, playerSnap.normal.s, `player s changed under ${diff}`);
    assert.equal(playerSnap[diff].v, playerSnap.normal.v, `player v changed under ${diff}`);
  }
});

// 15. Local 2P split-screen mode: side-by-side grid, independent steering/pickup/use/finish.
test('two-player-mode-independent-controls-pickup-and-finish', () => {
  const { race } = makeRace(Solar, { players: 2, difficulty: 'hard' });
  assert.equal(race.players, 2);
  assert.ok(race.player && race.player2);
  assert.equal(race.player.livery[0], 'P1');
  assert.equal(race.player2.livery[0], 'P2');
  // All 8 karts must occupy distinct starting grid slots
  const slots = new Set(race.cars.map(c => `${c.s.toFixed(2)},${c.d.toFixed(2)}`));
  assert.equal(slots.size, 8, 'all 8 karts must have distinct grid positions in 2P');

  race.start();
  const cdTicks = Math.ceil(race.count / DT) + 1;
  for (let i = 0; i < cdTicks; i++) {
    race.step(IDLE, DT, IDLE);
  }
  assert.equal(race.phase, 'race');

  // P1 holds gas only, P2 stays idle -> P1 pulls far ahead while P2 stays back
  const p1 = race.player, p2 = race.player2;
  const p1Start = p1.s, p2Start = p2.s;
  for (let i = 0; i < 120; i++) {
    race.step({ gas: true, brake: false, turn: 0, drift: false }, DT, IDLE);
  }
  assert.ok(p1.s > p1Start + 5, 'P1 should accelerate on P1 input');
  assert.ok(Math.abs(p2.s - p2Start) < 0.05, 'P2 should stay idle when P2 input is idle');

  // Both P1 and P2 can claim the same crate independently on lap 1 and activate items
  const box = race.boxes[2];
  p1.item = -1; p2.item = -1;
  p1.s = box.s - 2.4; p1.d = box.d; p1.v = 24; p1.angle = 0;
  p2.s = box.s - 2.4; p2.d = box.d; p2.v = 24; p2.angle = 0;
  race.cars.forEach((c, idx) => { if (idx >= 2) c.s = -300; });
  for (let i = 0; i < 30 && (p1.item === -1 || p2.item === -1); i++) {
    p1.d = box.d; p2.d = box.d;
    race.step({ gas: true, brake: false, turn: 0, drift: false }, DT, { gas: true, brake: false, turn: 0, drift: false });
  }
  assert.ok(p1.item >= 0, 'P1 should acquire an item');
  assert.ok(p2.item >= 0, 'P2 should acquire an item independently');
  race.use(p1);
  race.use(p2);
  assert.equal(p1.item, -1);
  assert.equal(p2.item, -1);

  // Finishing both P1 and P2 settles finalOrder & transitions to results
  const L = race.track.length;
  p1.lap = Solar.laps; p1.s = Solar.laps * L - 1; p1.v = 28; p1.d = -2; p1.angle = 0;
  p2.lap = Solar.laps; p2.s = Solar.laps * L - 1; p2.v = 28; p2.d = 2; p2.angle = 0;
  for (let i = 0; i < 30; i++) {
    race.step({ gas: true, brake: false, turn: 0, drift: false }, DT, { gas: true, brake: false, turn: 0, drift: false });
  }
  assert.equal(race.phase, 'finish');
  for (let i = 0; i < Math.ceil(2.5 / DT); i++) race.step(IDLE, DT, IDLE);
  assert.equal(race.phase, 'results');
  assert.equal(race.finalOrder.length, 8);
});

// 16. Non-fixed dynamic item crate placement & per-lap rotation (anti-memorization).
test('dynamic-crate-rotation-and-anti-memorization', () => {
  const { race: rA } = makeRace(Riso, { dynamicBoxes: true, boxSeed: 101 });
  const { race: rB } = makeRace(Riso, { dynamicBoxes: true, boxSeed: 202 });
  const sig = r => r.boxes.map(b => `${b.s.toFixed(1)}:${b.d.toFixed(2)}`).join('|');
  assert.notEqual(sig(rA), sig(rB), 'different races with dynamicBoxes must vary crate positions');

  go(rA);
  const lap1Sig = sig(rA);
  const lap1Revs = rA.boxes.map(b => b.rev);
  // Advance player across start/finish line into lap 2 while keeping all cars away from pickup rows
  const L = rA.track.length, p = rA.player;
  rA.cars.forEach((c, idx) => { if (idx) c.s = L - 8; });
  p.s = L - 1.2; p.d = 0; p.v = 26; p.angle = 0;
  step(rA, 16, { gas: true, brake: false, turn: 0, drift: false });
  assert.equal(p.lap, 2);
  assert.notEqual(sig(rA), lap1Sig, 'crates must rotate layout on lap transition');
  assert.ok(rA.boxes.some((b, i) => b.rev > lap1Revs[i]), 'rotated crates must bump rev for view sync');

  // Verify player can still reliably collect a dynamically rotated crate via Race.step()
  const targetBox = rA.boxes[0];
  p.item = -1; p.s = L + targetBox.s - 2.6; p.d = targetBox.d; p.v = 26; p.angle = 0;
  for (let i = 0; i < 40 && p.item === -1; i++) {
    p.d = targetBox.d;
    rA.step({ gas: true, brake: false, turn: 0, drift: false }, DT);
  }
  assert.ok(p.item >= 0, 'player must reliably collect rotated crate on lap 2');
});

// 17. Distinct SFX event routing for all 4 items, collisions, walls, drift tiers, and laps.
test('distinct-sfx-events-for-items-collisions-and-laps', () => {
  const events = [];
  const race = new Race(new Circuit(Midnight), (sfx, detail) => events.push([sfx, detail]));
  go(race);
  const p = race.player;
  // All 4 item pickups + uses emit distinct detail ids 0..3
  for (let itemId = 0; itemId < 4; itemId++) {
    p.item = itemId;
    race.signal(p, 'pickup', 'TEST', itemId);
    race.use(p);
  }
  for (let itemId = 0; itemId < 4; itemId++) {
    assert.ok(events.some(([s, d]) => s === 'pickup' && d === itemId), `missing pickup detail ${itemId}`);
    assert.ok(events.some(([s, d]) => s === 'use' && d === itemId), `missing use detail ${itemId}`);
  }
  // Shield block vs trap hit
  p.safe = 0; p.shield = 10;
  race.traps.push({ s: p.s, d: p.d, owner: 1, life: 10 });
  race.collect(p, DT);
  assert.ok(events.some(([s]) => s === 'shieldBlock'), 'missing shieldBlock SFX');
  p.safe = 0; p.shield = 0; p.v = 20;
  race.traps.push({ s: p.s, d: p.d, owner: 1, life: 10 });
  race.collect(p, DT);
  assert.ok(events.some(([s]) => s === 'trapHit'), 'missing trapHit SFX');

  // Kart-to-kart bump
  p.spin = 0; p.bump = 0; race.cars[1].bump = 0;
  p.s = 80; p.d = 0; p.v = 28;
  race.cars[1].s = 81.2; race.cars[1].d = 0.6; race.cars[1].v = 20;
  step(race, 2, { gas: true, brake: false, turn: 0, drift: false });
  assert.ok(events.some(([s]) => s === 'bump'), 'missing kart bump SFX');

  // Wall scrape
  p.wall = 0; p.s = 120; p.d = Midnight.halfWidth - 0.5; p.angle = 0.25; p.v = 25;
  step(race, 3, { gas: true, brake: false, turn: 1, drift: false });
  assert.ok(events.some(([s]) => s === 'wall'), 'missing wall scrape SFX');

  // Drift slide + charge1 + charge2 + superBoost
  race.boxes = []; race.pads = [];
  p.wall = 0; p.spin = 0; p.s = 0; p.d = 0; p.angle = 0; p.v = 28; p.drift = 0; p.charge = 0;
  for (let i = 0; i < 600 && p.charge < 1.2; i++) {
    p.d = 0;
    step(race, 1, { gas: true, brake: false, turn: 1, drift: true });
  }
  step(race, 1, { gas: true, brake: false, turn: 0, drift: false });
  assert.ok(events.some(([s]) => s === 'slide'), 'missing slide SFX');
  assert.ok(events.some(([s]) => s === 'charge1'), 'missing charge1 SFX');
  assert.ok(events.some(([s]) => s === 'charge2'), 'missing charge2 SFX');
  assert.ok(events.some(([s]) => s === 'superBoost'), 'missing superBoost SFX');

  // Lap 2 + Final Lap distinct events
  const L = race.track.length;
  p.lap = 1; p.s = L - 1; p.v = 25; p.d = 0; p.angle = 0;
  step(race, 15, { gas: true, brake: false, turn: 0, drift: false });
  p.s = 2 * L - 1; p.v = 25; p.d = 0; p.angle = 0;
  step(race, 15, { gas: true, brake: false, turn: 0, drift: false });
  assert.ok(events.some(([s]) => s === 'lap'), 'missing lap SFX');
  assert.ok(events.some(([s]) => s === 'finalLap'), 'missing finalLap SFX');
});

console.log('ALL 17 TESTS PASSED');
