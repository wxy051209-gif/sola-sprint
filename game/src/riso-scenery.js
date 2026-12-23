'use strict';
// 1970s European countryside Risograph scenery: ink-outlined pine hills, striped paddock tents,
// vintage timber overhead gantries, circular geometric number signboards, and poster start/finish gate.
function buildRisoWorld(scene, track) {
  const {scenery: set, colors: c, halfWidth: w} = track.theme, L = track.length;
  const rand = seeded(set.seed), pick = arr => arr[Math.floor(rand() * arr.length)];
  const terrain = new Batch();
  const props = new Batch();
  const inkLines = new Batch();

  // Rolling countryside meadow banks & tiered hillside ridges framing the rally loop
  const contour = (s, d, y) => {
    const p = track.sample(s, d);
    return [p.x, p.y + y, p.z];
  };
  const n = 180;
  for (let i = 0; i < n; i++) {
    const s = i * L / n, t = (i + 1) * L / n;
    terrain.at();
    // Outer countryside slope down into pine meadows
    const a1 = contour(s, w + 1.5, -.1), e1 = contour(t, w + 1.5, -.1);
    const f1 = contour(s, w + 26, -11), g1 = contour(t, w + 26, -11);
    const colOuter = i % 2 ? '#5A9474' : '#4B8B6F';
    terrain.tri(a1, e1, g1, colOuter);
    terrain.tri(a1, g1, f1, colOuter);
    // Inner hillside terrace rising gently with patchwork olive/pine countryside fields
    const a2 = contour(s, -(w + 1.8), -.1), e2 = contour(t, -(w + 1.8), -.1);
    const f2 = contour(s, -(w + 26), 4.5 + Math.sin(i * .28) * 3.5);
    const g2 = contour(t, -(w + 26), 4.5 + Math.sin((i + 1) * .28) * 3.5);
    const colInner = i % 3 === 0 ? '#7BA36A' : i % 2 ? '#4B8B6F' : '#5F9673';
    terrain.quad(a2, e2, g2, f2, colInner);

    // Ink-outlined rolling countryside pine clusters & cypresses
    if (i % 2 === 0 && rand() < .72) {
      for (const side of [-1, 1]) {
        if (rand() < .42) continue;
        const dist = w + 5.8 + rand() * 9.5;
        const p = track.sample(s, side * dist);
        const drop = side > 0 ? -Math.max(0, (dist - w - 3) * .32) : Math.max(0, (dist - w - 4) * .16);
        props.road(p, drop);
        const h = 4.2 + rand() * 5.2;
        if (rand() < .68) {
          // Layered vintage pine tree (3 crisp stacked cones)
          props.tube(0, 1.0, 0, .18, .26, 2.2, c.wood, 6);
          const col = pick(c.greens);
          props.tube(0, 2.3 + h * .18, 0, .12, 1.95, h * .46, col, 7);
          props.tube(0, 2.3 + h * .44, 0, .09, 1.52, h * .42, col, 7);
          props.tube(0, 2.3 + h * .68, 0, .04, 1.04, h * .38, col, 7);
        } else {
          // Rounded countryside bush/cypress clump
          props.tube(0, .8, 0, .14, .22, 1.6, c.wood, 6);
          props.rock(0, 1.8 + h * .28, 0, 1.55, h * .34, 1.55, pick(c.greens), 0, .04, rand(), .05);
        }
      }
    }
  }

  // Vintage striped European paddock tents along trackside
  function tent(u, side, stripeCol) {
    const p = track.sample(u * L, side * (w + 6.4));
    props.road(p, -.2, side > 0 ? -PI / 2 : PI / 2);
    // Corner poles
    for (const sx of [-2.4, 2.4]) for (const sz of [-1.7, 1.7]) {
      props.tube(sx, 1.55, sz, .08, .08, 3.1, c.ink, 6);
    }
    // Back timber awning panel
    props.box(0, 1.4, -1.65, 4.9, 2.6, .18, c.paper);
    props.box(0, 1.4, -1.52, 4.7, .35, .08, stripeCol);
    // Striped pitched canopy roof (alternating vermilion/blue/ochre & cream)
    for (let k = -3; k <= 3; k++) {
      const col = Math.abs(k) % 2 === 0 ? stripeCol : c.paper;
      props.box(k * .72, 3.65, .9, .71, .16, 2.35, col, .42);
      props.box(k * .72, 3.65, -.9, .71, .16, 2.35, col, -.42);
    }
    // Bold charcoal roof ridge bar & pennant flag
    props.box(0, 4.18, 0, 5.15, .2, .22, c.ink);
    props.tube(0, 5.0, 0, .04, .05, 1.6, c.ink, 6);
    props.tri([0, 5.8, 0], [0, 5.15, 0], [1.1, 5.48, 0], stripeCol);
  }
  for (const [u, side, col] of set.tents) tent(u, side, col);

  // Mid-circuit vintage striped overhead racing bridges (pure geometric stripes + '74', no real brands)
  function retroBridge(u) {
    const base = track.sample(u * L);
    props.road(base);
    for (const s of [-1, 1]) {
      const x = s * (w + 2.05);
      // Red/cream striped twin columns
      for (let seg = 0; seg < 6; seg++) {
        props.box(x, .75 + seg * 1.45, 0, 1.35, 1.44, 1.35, seg % 2 ? c.paper : c.vermilion);
      }
      props.box(x, 9.2, 0, 1.55, .36, 1.55, c.ink);
      // Pole & striped pennant atop each column
      props.tube(x, 10.6, 0, .05, .06, 2.6, c.ink, 6);
      props.quad([x, 11.8, 0], [x + s * 1.85, 11.5, 0], [x + s * 1.85, 10.65, 0], [x, 10.85, 0], s > 0 ? c.vermilion : c.blue);
    }
    // Overhead span board with vintage tri-color stripes
    props.box(0, 8.2, 0, (w + 2.05) * 2 + 1.2, 2.25, 1.05, c.paper);
    props.box(0, 9.35, 0, (w + 2.05) * 2 + 1.4, .22, 1.18, c.ink);
    props.box(0, 7.05, 0, (w + 2.05) * 2 + 1.4, .22, 1.18, c.ink);
    // Decorative checkered ends on the bridge face
    for (const s of [-1, 1]) {
      for (let r = 0; r < 3; r++) for (let colIdx = 0; colIdx < 3; colIdx++) {
        const bx = s * (w - .15 - colIdx * .72);
        const by = 7.48 + r * .72;
        props.box(bx, by, .56, .70, .70, .06, (r + colIdx) % 2 ? c.paper : c.vermilion);
        props.box(bx, by, -.56, .70, .70, .06, (r + colIdx) % 2 ? c.paper : c.vermilion);
      }
    }
    // Center tri-color stripe accent
    props.box(0, 8.55, .56, 8.2, .26, .06, c.vermilion);
    props.box(0, 8.20, .56, 8.2, .26, .06, c.ochre);
    props.box(0, 7.85, .56, 8.2, .26, .06, c.blue);
  }
  for (const u of set.bridges) retroBridge(u);

  // Trackside festival pennants
  for (const u of set.flags) for (const side of [-1, 1]) {
    const p = track.sample(u * L, side * (w + 1.9));
    props.road(p, 0, -side * .35);
    props.tube(0, 2.9, 0, .05, .08, 5.8, c.ink, 6);
    const col = (Math.round(u * 1000) + side) % 3 === 0 ? c.ochre : side > 0 ? c.vermilion : c.blue;
    props.quad([0, 5.7, 0], [side * 1.45, 5.3, 0], [side * 1.15, 2.75, 0], [0, 2.45, 0], col);
    props.quad([0, 4.3, .02], [side * 1.32, 4.0, .02], [side * 1.28, 3.65, .02], [0, 3.92, .02], c.paper);
  }

  // Countryside European heritage landmarks: hilltop farmhouse + campanile bell tower,
  // vineyard rows, ink-outlined hay bales, and slender poplar tree rows (100% original, zero commercial IP!)
  for (const [u, side] of [[.072, -1], [.52, -1]]) {
    const p = track.sample(u * L, side * (w + 22));
    props.road(p, 3.2, side > 0 ? -PI / 2 : PI / 2);
    // Stone farmhouse main wing + vermilion pitched roof
    props.box(0, 3.2, 0, 9.4, 6.4, 6.2, c.paper);
    props.box(0, 6.9, 1.7, 9.8, .35, 3.8, c.vermilion, .35);
    props.box(0, 6.9, -1.7, 9.8, .35, 3.8, c.vermilion, -.35);
    props.box(0, 7.6, 0, 10.0, .24, .32, c.ink);
    // Arched windows & shutter accents
    for (const wx of [-2.8, 0, 2.8]) props.box(wx, 3.8, 3.16, 1.1, 1.7, .12, c.blue);
    // Iconic slender geometric campanile bell tower beside the farmhouse
    props.box(5.8, 6.8, -.5, 2.7, 13.6, 2.7, c.paper);
    props.box(5.8, 11.4, .9, 1.1, 1.9, .14, c.ink);
    props.tube(5.8, 15.1, -.5, .14, 2.15, 3.1, c.vermilion, 4);
    // Tall slender poplar row flanking the farmhouse ridge
    for (let k = 0; k < 5; k++) {
      const px = -8.5 - k * 2.8;
      props.tube(px, 1.4, -1.2, .12, .18, 2.8, c.wood, 5);
      props.tube(px, 5.4, -1.2, .16, .95, 7.4, k % 2 ? '#31644E' : '#4B8B6F', 6);
    }
  }
  // Vineyard contour strips & ink-outlined golden hay bales on countryside meadows
  for (const u of [.045, .115, .215, .345, .475, .645, .785, .905]) {
    const pVine = track.sample(u * L, -(w + 11.5));
    props.road(pVine, 1.1);
    for (let r = 0; r < 3; r++) {
      props.box(-r * 2.2, .55, 0, .72, 1.1, 12.5, r % 2 ? '#31644E' : '#4B8B6F');
    }
    const pBale = track.sample((u + .02) * L, -(w + 7.2));
    props.road(pBale, .25);
    props.tube(0, .75, 0, .95, .95, 1.5, '#E6BE58', 10, 0, .4, PI / 2);
    props.tube(-1.9, .75, 1.4, .95, .95, 1.5, '#D9AD46', 10, 0, -.3, PI / 2);
  }

  // Vintage 1970s covered wooden spectator grandstands with striped canvas awnings & pennants
  for (const [gu, gside] of [[.028, 1], [.962, -1], [.142, 1]]) {
    const pStand = track.sample(gu * L, gside * (w + 6.8));
    props.road(pStand, 0, gside > 0 ? -PI / 2 : PI / 2);
    // Wooden base & stepped bleachers
    props.box(0, .5, 0, 14.5, 1.0, 5.2, '#6A4A35');
    for (let row = 0; row < 3; row++) {
      props.box(0, 1.3 + row * .85, -1.5 + row * 1.35, 13.8, .48, 1.05, row % 2 ? '#F6EFE0' : '#D9AD46');
    }
    // Roof posts & red-and-cream striped canopy
    for (const px of [-6.6, 0, 6.6]) {
      props.tube(px, 3.0, -2.1, .14, .16, 4.8, c.ink, 6);
      props.tube(px, 3.3, 2.2, .14, .16, 5.4, c.ink, 6);
    }
    for (let seg = 0; seg < 7; seg++) {
      props.box(-6.0 + seg * 2.0, 5.75, .1, 2.0, .34, 5.8, seg % 2 ? c.paper : c.vermilion, -.14);
    }
  }
  // Hand-painted '74' stone countryside milestone marker along the valley bend
  const pMile = track.sample(.066 * L, -(w + 3.2));
  props.road(pMile, 0, .25);
  props.box(0, .92, 0, 1.45, 1.85, .58, '#EFE6D1');
  props.box(0, 1.98, 0, 1.56, .24, .66, c.vermilion);

  // Vintage 1970s 2-story timber-and-stone Timekeeper's Race Control Tower beside start straight
  const pTower = track.sample(.978 * L, w + 7.4);
  props.road(pTower, 0, -PI / 2);
  props.box(0, 2.4, 0, 7.2, 4.8, 5.4, '#EFE6D1');
  props.box(0, 5.0, 0, 8.0, .36, 6.2, c.ink);
  props.box(0, 7.1, 0, 6.2, 3.8, 4.4, c.paper);
  props.box(0, 7.3, 2.24, 5.2, 1.55, .1, c.blue);
  props.box(0, 9.3, 0, 7.1, .42, 5.3, c.vermilion);
  props.box(0, 9.65, 0, 7.3, .22, 5.5, c.ink);
  props.tube(0, 11.4, 0, .06, .08, 3.4, c.ink, 6);
  props.quad([0, 12.9, 0], [2.1, 12.55, 0], [2.1, 11.65, 0], [0, 11.95, 0], c.ochre);

  // Festive European hillclimb triangular bunting garlands strung across countryside straights
  for (const bu of [.055, .17, .44, .69, .89]) {
    const pB = track.sample(bu * L);
    props.road(pB);
    const span = w + 1.95;
    for (const side of [-1, 1]) props.tube(side * span, 3.9, 0, .07, .1, 7.8, c.ink, 6);
    const cols = [c.vermilion, c.ochre, c.blue, c.paper];
    for (let k = 0; k < 10; k++) {
      const f0 = k / 10, f1 = (k + 1) / 10, fm = (f0 + f1) * .5;
      const x0 = -span + f0 * span * 2, x1 = -span + f1 * span * 2, xm = (x0 + x1) * .5;
      const sag = u => 7.45 - Math.sin(u * PI) * 1.15;
      props.tri([x0, sag(f0), 0], [x1, sag(f1), 0], [xm, sag(fm) - .92, 0], cols[k % 4]);
    }
  }

  // Original circular geometric vintage race number boards (NO real brand badges!)
  const makeRoundelBoard = (num, accent) => graphic(256, 256, (g, gw, gh) => {
    g.clearRect(0, 0, gw, gh);
    // Offset Riso blue shadow circle
    g.fillStyle = 'rgba(30,78,121,0.45)';
    g.beginPath(); g.arc(134, 134, 110, 0, TAU); g.fill();
    // Main cream disc + bold ink border
    g.fillStyle = '#F6EFE0';
    g.beginPath(); g.arc(124, 124, 108, 0, TAU); g.fill();
    g.lineWidth = 14; g.strokeStyle = '#1C1B1A'; g.stroke();
    // Inner colored racing ring
    g.lineWidth = 14; g.strokeStyle = accent;
    g.beginPath(); g.arc(124, 124, 86, 0, TAU); g.stroke();
    // Bold retro numeral
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 108px Impact, "Arial Black", sans-serif';
    g.fillStyle = '#E63B2E';
    g.fillText(num, 129, 131);
    g.fillStyle = '#1C1B1A';
    g.fillText(num, 124, 126);
  });
  for (const [u, side, num, accent] of set.boards) {
    const p = track.sample(u * L, side * (w + 3.25));
    props.road(p, 0, -side * .28);
    props.tube(0, 1.5, 0, .08, .09, 3.0, c.ink, 6);
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(2.7, 2.7),
      new THREE.MeshBasicMaterial({map: makeRoundelBoard(num, accent), transparent: true, side: THREE.DoubleSide})
    );
    place(m, p, 3.25);
    m.rotation.y += -side * .28;
    scene.add(m);
  }

  // Add terrain (softly lit) and ink-outlined countryside props!
  const terrMesh = terrain.mesh(enamel, false);
  const propMesh = props.mesh(enamel, false);
  const propOutline = props.outlineMesh(.085, c.ink);
  scene.add(terrMesh, propMesh, propOutline);
  if (inkLines.points.length) scene.add(inkLines.mesh(poster, false));

  return buildRisoGate(scene, track);
}

function buildRisoGate(scene, track) {
  const base = track.sample(0), c = track.theme.colors;
  const b = new Batch().road(base);
  for (const s of [-1, 1]) {
    const x = s * 9.85;
    // Classic diagonally/horizontally striped red-and-cream 1970s Grand Prix gantry towers
    for (let seg = 0; seg < 7; seg++) {
      b.box(x, .78 + seg * 1.52, 0, 2.0, 1.50, 2.1, seg % 2 ? c.paper : c.vermilion);
    }
    b.box(x, 11.2, 0, 2.35, .42, 2.35, c.ink);
    b.tube(x, 13.0, 0, .06, .08, 3.6, c.ink, 7);
    b.quad([x, 14.7, 0], [x + s * 2.9, 14.25, 0], [x + s * 2.9, 13.0, 0], [x, 13.35, 0], s > 0 ? c.vermilion : c.blue);
    b.quad([x, 14.1, .03], [x + s * 2.9, 13.7, .03], [x + s * 2.9, 13.45, .03], [x, 13.85, .03], c.paper);
  }
  b.box(0, 9.05, 0, 21.8, 3.18, 2.1, c.paper);
  b.box(0, 10.68, 0, 22.3, .28, 2.35, c.ink);
  b.box(0, 7.42, 0, 21.6, .28, 2.0, c.ink);
  b.box(0, 6.72, 0, 6.1, 1.0, .78, c.ink);
  scene.add(b.mesh(enamel, false), b.outlineMesh(.09, c.ink));

  const makeBoard = (label) => graphic(1536, 216, (g, gw, gh) => {
    g.fillStyle = '#F6EFE0';
    g.fillRect(0, 0, gw, gh);
    // Bold ink outer frame
    g.strokeStyle = '#1C1B1A'; g.lineWidth = 14;
    g.strokeRect(7, 7, gw - 14, gh - 14);
    // Red-and-cream classic Grand Prix side checks
    for (let row = 0; row < 4; row++) for (let col = 0; col < 5; col++) {
      g.fillStyle = (row + col) % 2 === 0 ? '#E63B2E' : '#F6EFE0';
      g.fillRect(14 + col * 50, 14 + row * 47, 50, 47);
      g.fillRect(gw - 14 - (col + 1) * 50, 14 + row * 47, 50, 47);
    }
    // Tri-color racing ribbon stripes across top & bottom
    g.fillStyle = '#1E4E79'; g.fillRect(268, 18, gw - 536, 12);
    g.fillStyle = '#F2A900'; g.fillRect(268, 30, gw - 536, 10);
    g.fillStyle = '#E63B2E'; g.fillRect(268, gh - 30, gw - 536, 12);
    // Vintage editorial serif-sans title with Risograph red misregistration shadow
    g.textAlign = 'center';
    g.font = 'italic 900 132px Georgia, "Times New Roman", serif';
    g.fillStyle = '#E63B2E';
    g.fillText(label, gw / 2 + 8, 158);
    g.fillStyle = '#1C1B1A';
    g.fillText(label, gw / 2, 152);
    // Original '74 side roundels
    for (const k of [-1, 1]) {
      const cx = gw / 2 + k * 375;
      g.fillStyle = '#F2A900';
      g.beginPath(); g.arc(cx, 110, 46, 0, TAU); g.fill();
      g.lineWidth = 7; g.strokeStyle = '#1C1B1A'; g.stroke();
      g.font = '900 44px Impact, "Arial Black", sans-serif';
      g.fillStyle = '#1C1B1A';
      g.fillText('74', cx, 126);
    }
  });
  const startBoard = placard(makeBoard('START'), 17.1, 2.4, base.x, base.y + 9.05, base.z + 1.09, scene);
  const finishBoard = placard(makeBoard('FINISH'), 17.1, 2.4, base.x, base.y + 9.05, base.z + 1.09, scene);
  finishBoard.visible = false;
  const bulbs = [];
  for (let i = 0; i < 6; i++) {
    const lamp = new THREE.Mesh(
      new THREE.CircleGeometry(.31, 14),
      new THREE.MeshBasicMaterial({transparent: true})
    );
    lamp.position.set(base.x + (i - 2.5) * .95, base.y + 6.76, base.z + .43);
    scene.add(lamp);
    bulbs.push(lamp);
  }
  return {bulbs, boards: {START: startBoard, FINISH: finishBoard}};
}
