'use strict';
// Elevated night test-circuit architecture: cyan telemetry gantries, viaduct piers,
// wet-road additive reflections, diagnostic pylons, and monospace start/finish portal.
function buildMidnightWorld(scene, track) {
  const {scenery: set, colors: c, halfWidth: w} = track.theme, L = track.length;
  const frame = new Batch(), glow = new Batch(), subtle = new Batch();

  function gantry(s, idx) {
    const p = track.sample(s);
    frame.road(p);
    glow.road(p);
    subtle.road(p);
    const span = w + 1.55;
    const h = 8.4;
    for (const side of [-1, 1]) {
      const x = side * span;
      // Sleek chamfered dark steel uprights (lifted indigo-slate tone for readable silhouette)
      frame.box(x, h * .46, 0, 1.05, h * .92, 1.15, '#132038');
      frame.box(x + side * .35, .9, 0, .65, 1.8, 1.45, '#1B2D4D');
      // Vertical inner cyan telemetry light tube
      glow.box(x - side * .54, h * .46, 0, .18, h * .82, .22, c.cyan);
      subtle.box(x - side * .56, h * .46, .34, .08, h * .78, .08, '#0D5E75');
      subtle.box(x - side * .56, h * .46, -.34, .08, h * .78, .08, '#0D5E75');
      // 45-degree chamfer knee connecting upright inward to overhead span
      frame.box(x - side * .92, h - .28, 0, 2.35, .86, 1.08, '#132038', 0, 0, -side * .64);
      glow.box(x - side * 1.12, h - .56, 0, 2.15, .18, .22, c.cyan, 0, 0, -side * .64);
      // Small outer acid-lime status tick
      glow.box(x + side * .56, 2.6, 0, .1, .75, .16, c.lime);
      // Every 3rd gantry adds sleek cantilever telemetry arm & beacon for architectural variety
      if (idx % 3 === 0) {
        frame.box(x + side * 1.35, h + .25, 0, 2.6, .32, .42, '#1A2B4A');
        glow.box(x + side * 2.55, h + .48, 0, .26, .26, .26, side > 0 ? c.magenta : c.cyan);
      }
    }
    // Overhead bridge truss
    frame.box(0, h + .48, 0, span * 2 - 2.0, .96, 1.08, '#111C31');
    frame.box(0, h + 1.02, 0, span * 1.55, .22, .65, '#1F3457');
    if (idx % 3 === 1) {
      // Twin overhead telemetry cable stays
      for (const side of [-1, 1]) {
        frame.box(side * 4.2, h + 1.55, 0, .18, 1.1, .18, '#1F3457');
        glow.box(side * 4.2, h + 2.15, 0, .22, .12, .22, c.cyan);
      }
    }
    // Underside continuous glowing cyan light tube
    glow.box(0, h - .02, 0, span * 2 - 3.6, .2, .24, c.cyan);
    // Thin telemetry tick markers along outer face
    for (let k = -2; k <= 2; k++) {
      glow.box(k * 2.4, h + .48, .56, .65, .09, .05, k === 0 ? c.lime : c.cyan);
    }
    // Monospace sector ID plate mounted on every 2nd gantry
    if (idx % 2 === 0) {
      const tag = 'S09-' + String(idx + 1).padStart(2, '0');
      const tex = graphic(192, 64, (g, gw, gh) => {
        g.fillStyle = '#090D16'; g.fillRect(0, 0, gw, gh);
        g.strokeStyle = '#00F0FF'; g.lineWidth = 4; g.strokeRect(3, 3, gw - 6, gh - 6);
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = '700 34px ui-monospace, Consolas, monospace';
        g.fillStyle = '#E6F1FF'; g.fillText(tag, gw / 2, gh / 2 + 2);
      });
      const plate = new THREE.Mesh(
        new THREE.PlaneGeometry(2.5, .84),
        new THREE.MeshBasicMaterial({map: tex, side: THREE.DoubleSide})
      );
      place(plate, p, h + .48);
      plate.translateZ(.60);
      scene.add(plate);
    }
  }

  set.gantries.forEach((u, i) => gantry(u * L, i));

  // Elevated viaduct piers dropping down into the wireframe terrain grid
  const pierCount = 26;
  for (let i = 0; i < pierCount; i++) {
    const s = (i + .45) * L / pierCount;
    const p = track.sample(s);
    const drop = p.y - set.gridY + 12;
    frame.road(p);
    glow.road(p);
    // Under-deck crossbeam
    frame.box(0, -.75, 0, w * 2 + 1.4, .95, 1.75, '#0F182A');
    for (const side of [-1, 1]) {
      const px = side * (w - 2.1);
      frame.box(px, -drop / 2 - .8, 0, 1.35, drop, 1.35, '#0C1424');
      frame.box(px, -2.2, 0, 1.65, .45, 1.65, '#192944');
      // Subtle vertical cyan telemetry strip on pier face
      glow.box(px, -5.2, .7, .09, 4.2, .05, '#0B7B94');
    }
    // Diagonal strut between piers
    frame.box(0, -4.4, 0, (w - 2.1) * 2, .45, .6, '#132038');
  }

  // Diagnostic telemetry masts on select outer bends
  for (const [u, side] of set.pylons) {
    const p = track.sample(u * L, side * (w + 6.8));
    frame.road(p, -2);
    glow.road(p, -2);
    frame.box(0, 10, 0, 1.1, 22, 1.1, '#0F192B');
    frame.box(0, 14, 0, 2.2, .35, 2.2, '#1A2D4A');
    frame.box(0, 19.5, 0, 1.7, .3, 1.7, '#1A2D4A');
    for (let k = 0; k < 4; k++) {
      glow.box(0, 6 + k * 3.8, .58, .55, .14, .06, c.cyan);
    }
    glow.box(0, 21.4, 0, .42, .42, .42, c.magenta);
  }

  // Flanking vertical telemetry data-column monoliths along key night sectors
  for (const [u, side, accent] of [
    [.06, -1, c.cyan], [.11, 1, c.lime], [.24, -1, c.cyan],
    [.37, 1, c.magenta], [.52, -1, c.lime], [.68, 1, c.cyan], [.84, -1, c.magenta]
  ]) {
    const p = track.sample(u * L, side * (w + 4.4));
    frame.road(p, -.4);
    glow.road(p, -.4);
    subtle.road(p, -.4);
    frame.box(0, 4.6, 0, .95, 9.2, .95, '#13213A');
    frame.box(0, .7, 0, 1.45, 1.4, 1.45, '#1B2E4E');
    glow.box(-side * .49, 4.9, 0, .08, 6.8, .22, accent);
    for (let k = 0; k < 5; k++) {
      subtle.box(0, 2.2 + k * 1.35, .5, .58, .12, .05, k === 4 ? c.lime : c.cyan);
    }
    glow.box(0, 9.45, 0, .36, .36, .36, accent);
  }

  scene.add(frame.mesh(enamel, false));
  scene.add(subtle.mesh(poster, false));
  scene.add(glow.mesh(poster, false));

  // Wet-road additive reflection bands under every cyan overhead gantry
  const reflTex = graphic(256, 256, (g, gw, gh) => {
    const grad = g.createLinearGradient(0, 0, 0, gh);
    grad.addColorStop(0, 'rgba(0,240,255,0)');
    grad.addColorStop(.32, 'rgba(0,240,255,0.16)');
    grad.addColorStop(.5, 'rgba(0,240,255,0.34)');
    grad.addColorStop(.68, 'rgba(0,240,255,0.16)');
    grad.addColorStop(1, 'rgba(0,240,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, gw, gh);
    // Stronger reflection streaks along left/right pillars & wet tracks
    for (const cx of [.14, .28, .72, .86]) {
      const rg = g.createRadialGradient(gw * cx, gh * .5, 2, gw * cx, gh * .5, gw * .16);
      rg.addColorStop(0, 'rgba(180,252,255,0.28)');
      rg.addColorStop(1, 'rgba(0,240,255,0)');
      g.fillStyle = rg;
      g.fillRect(0, 0, gw, gh);
    }
  });
  const reflMat = new THREE.MeshBasicMaterial({
    map: reflTex,
    transparent: true,
    opacity: .68,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const reflGeo = new THREE.PlaneGeometry(w * 2 - .5, 13.5);
  reflGeo.rotateX(-PI / 2);
  for (const u of [0, ...set.gantries]) {
    const m = new THREE.Mesh(reflGeo, reflMat);
    place(m, track.sample(u * L), .036);
    scene.add(m);
  }

  // Braking-zone distance telemetry cards (100 / 50 / 0) before major bends
  const distBoards = ['100', '50', '0'].map((txt, idx) => graphic(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#090D16'; ctx.fillRect(0, 0, w, h);
    const col = idx === 2 ? '#FF2A6D' : idx === 1 ? '#CCFF00' : '#00F0FF';
    ctx.strokeStyle = col; ctx.lineWidth = 8; ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = col; ctx.fillRect(14, 14, w - 28, 12);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 50px ui-monospace, Consolas, monospace';
    ctx.fillStyle = '#E6F1FF'; ctx.fillText(txt, w / 2, 74);
    ctx.font = '700 18px ui-monospace, Consolas, monospace';
    ctx.fillStyle = col; ctx.fillText('M', w / 2, 108);
  }));
  const distGeo = new THREE.PlaneGeometry(1.32, 1.32);
  const distMats = distBoards.map(tex => new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
  for (const [apexU, side] of [[.16, -1], [.42, 1], [.71, -1]]) {
    for (let k = 0; k < 3; k++) {
      const p = track.sample((apexU - (2 - k) * .018) * L, side * (w + 2.15));
      const card = new THREE.Mesh(distGeo, distMats[k]);
      place(card, p, 1.85);
      card.rotation.y += -side * .35;
      scene.add(card);
    }
  }

  return buildMidnightGate(scene, track);
}

function buildMidnightGate(scene, track) {
  const base = track.sample(0), c = track.theme.colors;
  const b = new Batch().road(base);
  const g = new Batch().road(base);
  for (const s of [-1, 1]) {
    b.box(s * 9.85, 4.5, 0, 2.0, 11.4, 2.3, '#0F192B');
    b.box(s * 9.85, 1.2, 0, 2.4, 2.8, 2.7, '#182842');
    g.box(s * 8.82, 4.7, 0, .24, 9.6, .28, c.cyan);
    g.box(s * 9.85, 5.8, 1.18, .22, 6.8, .08, c.cyan);
    g.box(s * 10.88, 3.2, 0, .14, 4.4, .18, c.lime);
  }
  b.box(0, 9.1, 0, 21.8, 3.1, 2.2, '#0D1626');
  g.box(0, 10.68, 0, 22.0, .22, 2.3, c.cyan);
  g.box(0, 7.52, 0, 21.4, .22, 1.9, c.cyan);
  b.box(0, 6.76, 0, 6.4, 1.0, .78, '#090D16');
  g.box(0, 6.26, .4, 6.4, .08, .08, c.cyan);
  scene.add(b.mesh(enamel, false), g.mesh(poster, false));

  const makeBoard = (label) => graphic(1536, 216, (ctx, w, h) => {
    ctx.fillStyle = '#090D16';
    ctx.fillRect(0, 0, w, h);
    // Subtle blueprint scanlines
    ctx.fillStyle = 'rgba(0,240,255,0.06)';
    for (let y = 0; y < h; y += 8) ctx.fillRect(0, y, w, 2);
    // Cyan outer tactical border
    ctx.strokeStyle = '#00F0FF';
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    // Telemetry side grids
    ctx.fillStyle = '#00F0FF';
    for (let row = 0; row < 4; row++) for (let col = 0; col < 5; col++) {
      if ((row + col) % 2 === 0) {
        ctx.fillRect(28 + col * 42, 26 + row * 42, 34, 34);
        ctx.fillRect(w - 28 - (col + 1) * 42, 26 + row * 42, 34, 34);
      }
    }
    ctx.textAlign = 'center';
    ctx.font = '700 132px ui-monospace, Consolas, monospace';
    ctx.shadowColor = '#00F0FF';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#E6F1FF';
    ctx.fillText(label, w / 2, 146);
    ctx.shadowBlur = 0;
    ctx.font = '700 22px ui-monospace, Consolas, monospace';
    ctx.fillStyle = '#00F0FF';
    ctx.fillText('SECTOR 09  //  MIDNIGHT TELEMETRY', w / 2, 188);
    // Acid-lime chevrons
    ctx.strokeStyle = '#CCFF00';
    ctx.lineWidth = 14;
    for (const k of [-1, 1]) for (let i = 0; i < 2; i++) {
      const x = w / 2 + k * (340 + i * 44);
      ctx.beginPath();
      ctx.moveTo(x, 60);
      ctx.lineTo(x - 24 * k, 108);
      ctx.lineTo(x, 156);
      ctx.stroke();
    }
  });
  const startBoard = placard(makeBoard('START'), 17.2, 2.42, base.x, base.y + 9.1, base.z + 1.13, scene);
  const finishBoard = placard(makeBoard('FINISH'), 17.2, 2.42, base.x, base.y + 9.1, base.z + 1.13, scene);
  finishBoard.visible = false;
  const bulbs = [];
  for (let i = 0; i < 6; i++) {
    const lamp = new THREE.Mesh(
      new THREE.CircleGeometry(.31, 16),
      new THREE.MeshBasicMaterial({transparent: true})
    );
    lamp.position.set(base.x + (i - 2.5) * .96, base.y + 6.78, base.z + .42);
    scene.add(lamp);
    bulbs.push(lamp);
  }
  return {bulbs, boards: {START: startBoard, FINISH: finishBoard}};
}
