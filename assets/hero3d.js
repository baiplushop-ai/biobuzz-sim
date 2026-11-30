/* ภาพปกหน้าแรกแบบเคลื่อนไหว: สนาม BIOBUZZ 3D ที่มีหุ่น 4 ตัววิ่งเก็บ POLLEN แล้วยิงเข้า HIVE ของสีตัวเอง
   ชั้นภาพ: พื้นมืด → สนาม 3D (canvas) → ภาพปกที่ตัดสนามออก (hero-front.webp) ให้ตัวหนังสือและแถบโลหะอยู่หน้าสนาม
   ถ้าเครื่องไม่รองรับ WebGL หรือผู้ใช้ตั้งลดการเคลื่อนไหว จะแสดงภาพปกนิ่งตามเดิม · หยุดวาดเองเมื่อเลื่อนพ้นจอหรือสลับแท็บ */
const THREE_URL = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/0.160.0/three.module.min.js';

const F = { half: 1.7929, wallH: 0.3228, tile: 24 * 0.0254, pollenR: 0.03556, nectarR: 0.04572, flowerTop: 0.546,
  loading: { red: [-1.7929, -1.5012, -1.1836, -0.6072], blue: [1.5012, 1.7929, 0.6072, 1.1836] },
  garden: { red: [-1.7806, -1.2042, 1.7298, 1.7929], blue: [1.2042, 1.7806, -1.7929, -1.7298] },
  flowers: [{ x: -0.5942, z: -1.7282 }, { x: 0.5942, z: 1.7282 }, { x: -1.7282, z: 0.5942 }, { x: 1.7282, z: -0.5942 }] };
const HV = { pivotY: 1.11655, pivotX: { red: -0.3237, blue: 0.3241 }, tilt: Math.PI / 6, cellDist: 0.39, cellW: 0.51, cellH: 0.36, cellD: 0.31, footX: 0.603, footHalfZ: 0.495 };
const RS = 0.43, HS = RS / 2, LAUNCH_H = 0.36, TIP_W = 7.4, NECTAR_W = 1.65;
/* มุมกล้อง: วางสนามในกรอบเดียวกับภาพปกเดิม */
const CAM = { yaw: 2.05, pitch: 0.74, dist: 6.9, look: [0.05, 0.28, 0.12], fov: 34, ox: 0, oy: 0 };

function waitFor(fn, ms = 15000) { return new Promise(res => { const t0 = performance.now(); const tick = () => { const v = fn(); if (v) return res(v); if (performance.now() - t0 > ms) return res(null); setTimeout(tick, 150); }; tick(); }); }

async function start() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const host = await waitFor(() => document.getElementById('bzHero'));
  if (!host || host.dataset.live) return;
  const test = document.createElement('canvas'); if (!(test.getContext('webgl2') || test.getContext('webgl'))) return;
  let THREE; try { THREE = await import(THREE_URL); } catch { return; }
  host.dataset.live = '1';
  const canvas = host.querySelector('canvas.bz-3d');
  const mobile = matchMedia('(pointer:coarse)').matches || innerWidth < 820;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setClearColor(0x000000, 0); renderer.shadowMap.enabled = !mobile; renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(CAM.fov, 640 / 446, 0.1, 40);
  scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x202020, 0.9));
  const sun = new THREE.DirectionalLight(0xffffff, 1.4); sun.position.set(3, 6, 2); sun.castShadow = !mobile; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 14 }); scene.add(sun);
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
  const M = { tileA: std(0x9aa0a6, { roughness: 0.95 }), tileB: std(0x7d838a, { roughness: 0.95 }), frame: std(0x2a2e36, { metalness: 0.5, roughness: 0.5 }),
    red: std(0xe4453c), blue: std(0x3a7bd5), yellow: std(0xf5c518, { roughness: 0.5 }), dark: std(0x15181d), pipe: std(0xd8dde3, { roughness: 0.4 }),
    clearRed: std(0xe4453c, { transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false }), clearBlue: std(0x3a7bd5, { transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false }),
    tapeRed: new THREE.MeshBasicMaterial({ color: 0xff3b30 }), tapeBlue: new THREE.MeshBasicMaterial({ color: 0x2f7cff }), green: std(0x4ad66d) };
  const box = (w, h, d, mat, x, y, z, parent = scene) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  /* พื้น + กำแพงใส */
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) box(F.tile - 0.004, 0.015, F.tile - 0.004, (i + j) % 2 ? M.tileA : M.tileB, -F.half + F.tile * (i + 0.5), -0.0075, -F.half + F.tile * (j + 0.5)).castShadow = false;
  { const wt = 0.03, glass = std(0xcfe3f5, { transparent: true, opacity: 0.1, roughness: 0.15, depthWrite: false, side: THREE.DoubleSide }), rail = std(0xb9c0c8, { metalness: 0.6, roughness: 0.35 });
    const L = 2 * F.half + 2 * wt, o = F.half + wt / 2, rh = 0.025, post = 0.035;
    const pane = (w, d, x, z) => { const m = box(w, F.wallH, d, glass, x, F.wallH / 2, z); m.castShadow = m.receiveShadow = false; m.renderOrder = 2; };
    [[0, -o], [0, o]].forEach(([x, z]) => { pane(L, wt, x, z); box(L, rh, wt + 0.01, rail, x, F.wallH - rh / 2, z); box(L, rh * 0.8, wt + 0.006, rail, x, rh * 0.4, z); });
    [[-o, 0], [o, 0]].forEach(([x, z]) => { pane(wt, 2 * F.half, x, z); box(wt + 0.01, rh, 2 * F.half, rail, x, F.wallH - rh / 2, z); box(wt + 0.006, rh * 0.8, 2 * F.half, rail, x, rh * 0.4, z); });
    for (let k = 0; k <= 3; k++) { const t = -o + k * (2 * o / 3); [[t, -o], [t, o], [-o, t], [o, t]].forEach(([x, z]) => box(post, F.wallH, post, rail, x, F.wallH / 2, z)); } }
  const tape = (b, mat, y = 0.002) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(b[1] - b[0], b[3] - b[2]), mat); m.rotation.x = -Math.PI / 2; m.position.set((b[0] + b[1]) / 2, y, (b[2] + b[3]) / 2); scene.add(m); };
  const outline = (b, mat) => { const w = 0.025; tape([b[0], b[1], b[2], b[2] + w], mat); tape([b[0], b[1], b[3] - w, b[3]], mat); tape([b[0], b[0] + w, b[2], b[3]], mat); tape([b[1] - w, b[1], b[2], b[3]], mat); };
  outline(F.loading.red, M.tapeRed); outline(F.loading.blue, M.tapeBlue); tape(F.garden.red, M.tapeRed); tape(F.garden.blue, M.tapeBlue);
  tape([-0.005, 0.005, -F.half, F.half], new THREE.MeshBasicMaterial({ color: 0x444a55 }), 0.001);
  /* โครง HIVE */
  for (const sx of [-1, 1]) {
    box(0.05, 0.055, 2 * HV.footHalfZ, M.frame, sx * HV.footX, 0.0275, 0);
    for (const sz of [-1, 1]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.19, 0.03), M.frame); const a = new THREE.Vector3(sx * 0.598, 0.03, sz * 0.46), b = new THREE.Vector3(sx * 0.325, 1.08, 0); leg.position.copy(a).lerp(b, 0.5); leg.lookAt(b); leg.rotateX(Math.PI / 2); leg.castShadow = true; scene.add(leg); }
  }
  box(0.7, 0.05, 0.05, M.frame, 0, 1.105, 0); box(0.72, 0.16, 0.01, M.dark, 0, 1.0, 0.03).castShadow = false;
  const hive = {};
  for (const c of ['red', 'blue']) {
    const g = new THREE.Group(); g.position.set(HV.pivotX[c], HV.pivotY, 0); scene.add(g);
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 2 * HV.cellDist), M.frame));
    const cells = [];
    for (const sz of [-1, 1]) {
      const cell = new THREE.Group(); cell.position.set(0, 0, sz * HV.cellDist); g.add(cell); const mat = c === 'red' ? M.clearRed : M.clearBlue;
      const back = new THREE.Mesh(new THREE.BoxGeometry(HV.cellW, HV.cellH, 0.012), mat); back.position.set(0, HV.cellH / 2 - 0.04, -sz * HV.cellD / 2); cell.add(back);
      for (const sx of [-1, 1]) { const side = new THREE.Mesh(new THREE.BoxGeometry(0.012, HV.cellH, HV.cellD), mat); side.position.set(sx * HV.cellW / 2, HV.cellH / 2 - 0.04, 0); cell.add(side); }
      const floor = new THREE.Mesh(new THREE.BoxGeometry(HV.cellW, 0.012, HV.cellD), c === 'red' ? M.red : M.blue); floor.position.set(0, -0.04, 0); cell.add(floor);
      cells.push({ g: cell, sz, balls: [] });
    }
    /* up = ใบที่หงาย (ใบที่ z ติดลบเมื่อ rotation.x = +tilt) */
    hive[c] = { g, cells, up: 0, ang: HV.tilt, from: HV.tilt, to: HV.tilt, t: 1, tips: 0 };
    g.rotation.x = HV.tilt;
  }
  /* FLOWER (ตกแต่ง พร้อม POLLEN 4 ลูก) */
  const ballGeo = { pollen: new THREE.SphereGeometry(F.pollenR, 14, 10), nectar: new THREE.SphereGeometry(F.nectarR, 14, 10) };
  F.flowers.forEach(f => {
    const ring = (y, r, tube) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 8, 28), M.pipe); m.rotation.x = Math.PI / 2; m.position.set(f.x, y, f.z); scene.add(m); };
    ring(F.flowerTop, 0.065, 0.008); ring(0.101, 0.065, 0.008); ring(0.006, 0.05, 0.006);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, p = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, F.flowerTop - 0.101, 6), M.pipe); p.position.set(f.x + Math.cos(a) * 0.062, (F.flowerTop + 0.101) / 2, f.z + Math.sin(a) * 0.062); scene.add(p); }
    for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(ballGeo.pollen, M.yellow); m.position.set(f.x, F.pollenR + 0.01 + i * 2 * F.pollenR, f.z); scene.add(m); }
  });
  /* ลูกบอล */
  const balls = [];
  const addBall = (kind, color, x, z) => { const m = new THREE.Mesh(ballGeo[kind], kind === 'pollen' ? M.yellow : color === 'red' ? M.red : M.blue); m.castShadow = !mobile; scene.add(m); const b = { kind, color, m, where: 'floor', x, y: kind === 'pollen' ? F.pollenR : F.nectarR, z, vx: 0, vy: 0, vz: 0, claim: null }; m.position.set(x, b.y, z); balls.push(b); return b; };
  const rad = b => b.kind === 'pollen' ? F.pollenR : F.nectarR;
  for (let i = 0; i < 4; i++) { addBall('pollen', 0, -1.75 + i * 0.09, 1.757); addBall('pollen', 0, 1.75 - i * 0.09, -1.757); }
  const rnd = (a, b) => a + Math.random() * (b - a);
  for (let i = 0; i < 18; i++) { let x, z; do { x = rnd(-1.5, 1.5); z = rnd(-1.5, 1.5); } while (Math.abs(x) < 0.85 && Math.abs(z) < 0.75); addBall('pollen', 0, x, z); }
  /* NECTAR 3 ลูกใน CELL ที่หงายตอนเริ่ม */
  const cellSpot = (cell, i) => new THREE.Vector3(((i % 3) - 1) * 0.12, -0.04 + 0.05 + Math.floor(i / 3) * 0.075, ((Math.floor(i / 3) % 2) - 0.5) * 0.1);
  const intoCell = (c, b) => { const h = hive[c], cell = h.cells[h.up]; scene.remove(b.m); cell.g.add(b.m); b.where = 'cell'; b.m.position.copy(cellSpot(cell, cell.balls.length)); cell.balls.push(b); };
  for (const c of ['red', 'blue']) for (let i = 0; i < 3; i++) { const b = addBall('nectar', c, 0, 0); intoCell(c, b); }
  const cellWeight = c => hive[c].cells[hive[c].up].balls.reduce((s, b) => s + (b.kind === 'nectar' ? NECTAR_W : 1), 0);
  const upCellWorld = c => { const h = hive[c]; const v = new THREE.Vector3(); h.cells[h.up].g.getWorldPosition(v); return v; };
  /* หุ่น */
  const robots = [['R1', 'red', -1.3, 0.2], ['R2', 'red', -1.2, -1.3], ['B1', 'blue', 1.3, -0.2], ['B2', 'blue', 1.2, 1.3]].map(([id, al, x, z], k) => {
    const g = new THREE.Group(); scene.add(g);
    const body = box(RS, 0.18, RS, M.dark, 0, 0.11, 0, g); box(RS + 0.01, 0.06, RS + 0.01, al === 'red' ? M.red : M.blue, 0, 0.05, 0, g);
    box(0.2, 0.14, 0.2, std(0xffffff, { transparent: true, opacity: 0.35 }), 0, 0.27, 0.02, g).castShadow = false;
    const el = 67 * Math.PI / 180, BAR = 0.16, sh = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, BAR, 14), M.pipe); sh.rotation.set(-(Math.PI / 2 - el), 0, 0); sh.position.set(0, LAUNCH_H - Math.sin(el) * BAR / 2, -0.05 + Math.cos(el) * BAR / 2); g.add(sh);
    const intake = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, RS - 0.08, 10), M.green); intake.rotation.z = Math.PI / 2; intake.position.set(0, 0.05, -HS - 0.02); g.add(intake);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.04, 12), M.frame); w.rotation.z = Math.PI / 2; w.position.set(sx * 0.19, 0.052, sz * 0.168); g.add(w); }
    const carried = []; for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(ballGeo.pollen, M.yellow); m.scale.setScalar(0.85); m.position.set(-0.075 + i * 0.05, 0.3, 0.02); m.visible = false; g.add(m); carried.push(m); }
    return { id, al, g, intake, carried, x, z, th: al === 'red' ? -Math.PI / 2 : Math.PI / 2, vx: 0, vz: 0, load: [], mode: 'collect', tgt: null, wait: k * 0.6, spot: null, cd: 0, spin: 0 };
  });
  /* หุ่นหันด้าน intake (−z ของหุ่น) ไปทางที่วิ่ง · ด้านปืน (+z) หันเข้า HIVE ตอนยิง */
  const fwd = th => [Math.sin(th), Math.cos(th)];
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const flights = [];
  const trailGeo = new THREE.BufferGeometry(), TRAIL = 240, trailPos = new Float32Array(TRAIL * 3); trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
  const trail = new THREE.Points(trailGeo, new THREE.PointsMaterial({ color: 0x3ec97a, size: 0.028, transparent: true, opacity: 0.9 })); trail.frustumCulled = false; scene.add(trail); let trailN = 0;
  const lim = F.half - HS - 0.02;
  const inBase = (x, z, m = 0) => Math.abs(x) < HV.footX + HS + m && Math.abs(z) < HV.footHalfZ + HS + m;

  const now = () => performance.now() / 1000;
  function pickTarget(r) {
    let best = null, bd = 1e9;
    for (const b of balls) { if (b.where !== 'floor' || b.claim || (b.skip || 0) > now() || Math.hypot(b.vx, b.vz) > 0.3) continue; if (b.kind === 'nectar' && b.color !== r.al) continue; if (inBase(b.x, b.z, -0.05)) continue;
      const own = r.al === 'red' ? b.x < 0.6 : b.x > -0.6, d = Math.hypot(b.x - r.x, b.z - r.z) + (own ? 0 : 1.2) + Math.random() * 0.3; if (d < bd) { bd = d; best = b; } }
    if (best) best.claim = r.id; return best;
  }
  function shootSpot(r) {
    const u = upCellWorld(r.al), side = r.al === 'red' ? -1 : 1, d = rnd(1.0, 1.35), a = rnd(-0.9, 0.9) + (r.id.endsWith('2') ? 0.5 : -0.5) * Math.sign(u.z || 1);
    let x = u.x + side * Math.cos(a) * d, z = u.z + Math.sin(a) * d; x = Math.max(-lim, Math.min(lim, x)); z = Math.max(-lim, Math.min(lim, z));
    if (inBase(x, z, 0.08)) x = side * (HV.footX + HS + 0.15); return { x, z };
  }
  function drive(r, tx, tz, dt, face) {
    const dx = tx - r.x, dz = tz - r.z, d = Math.hypot(dx, dz);
    let ux = d > 1e-3 ? dx / d : 0, uz = d > 1e-3 ? dz / d : 0;
    /* เลี่ยงฐาน HIVE และหุ่นคันอื่น */
    const bx = r.x / (HV.footX + HS + 0.1), bz = r.z / (HV.footHalfZ + HS + 0.1), bb = Math.hypot(bx, bz);
    if (bb < 1.35) { const k = (1.35 - bb) * 2.2; ux += (bx / (bb || 1)) * k; uz += (bz / (bb || 1)) * k; }
    for (const o of robots) if (o !== r) { const ex = r.x - o.x, ez = r.z - o.z, e = Math.hypot(ex, ez); if (e < 0.75 && e > 1e-3) { const k = (0.75 - e) * 2.4; ux += ex / e * k; uz += ez / e * k; } }
    const n = Math.hypot(ux, uz) || 1, sp = Math.min(1.25, d * 2.2);
    const ax = (ux / n * sp - r.vx), az = (uz / n * sp - r.vz), am = Math.hypot(ax, az), amax = 3.2 * dt;
    r.vx += am > amax ? ax / am * amax : ax; r.vz += am > amax ? az / am * amax : az;
    const want = face != null ? face : (Math.hypot(r.vx, r.vz) > 0.15 ? Math.atan2(-r.vx, -r.vz) : r.th);
    const dth = wrap(want - r.th); r.th += Math.sign(dth) * Math.min(Math.abs(dth), 4.2 * dt);
    return d;
  }
  function launch(r) {
    const i = r.load.pop(); if (i == null) return; const b = balls[i]; r.carried[r.load.length].visible = false;
    const f = fwd(r.th), sx = r.x + f[0] * 0.05, sz = r.z + f[1] * 0.05, u = upCellWorld(r.al).add(new THREE.Vector3(rnd(-0.08, 0.08), 0.06, rnd(-0.05, 0.05)));
    b.where = 'air'; b.m.visible = true; scene.add(b.m);
    flights.push({ b, r: r.al, p0: new THREE.Vector3(sx, LAUNCH_H, sz), p1: u, t: 0, T: 0.62 + Math.hypot(u.x - sx, u.z - sz) * 0.12, apex: 0.55 });
  }
  function tip(c) {
    const h = hive[c], old = h.cells[h.up]; h.tips++;
    h.from = h.ang; h.to = -h.ang; h.t = 0; h.up = 1 - h.up;
    /* ลูกใน CELL เดิมร่วงลงพื้น */
    const tmp = new THREE.Vector3();
    old.balls.splice(0).forEach(b => { b.m.getWorldPosition(tmp); old.g.remove(b.m); scene.add(b.m); Object.assign(b, { where: 'fall', x: tmp.x, y: tmp.y, z: tmp.z, vx: rnd(-0.6, 0.6) + (c === 'red' ? -0.5 : 0.5), vy: rnd(0, 0.6), vz: rnd(-0.6, 0.6) + Math.sign(tmp.z) * 0.6, claim: null }); });
  }

  function step(dt, t) {
    for (const r of robots) {
      if (r.wait > 0) { r.wait -= dt; continue; }
      if (r.mode === 'collect') {
        if (!r.tgt || r.tgt.where !== 'floor') { r.tgt = pickTarget(r); r.best = 9; r.stuck = 0; if (!r.tgt) { if (r.load.length) { r.mode = 'aim'; r.spot = shootSpot(r); } else drive(r, r.x * 0.9, r.z * 0.9, dt); continue; } }
        const b = r.tgt; drive(r, b.x, b.z, dt);
        const f = fwd(r.th), ix = r.x - f[0] * (HS + 0.04), iz = r.z - f[1] * (HS + 0.04);
        const dd = Math.hypot(b.x - r.x, b.z - r.z);
        /* วิ่งไม่ถึงลูกนี้สักที (ติดหุ่นอื่น / ติดกำแพง) = เปลี่ยนไปลูกอื่น */
        if (dd < r.best - 0.05) { r.best = dd; r.stuck = 0; } else if ((r.stuck += dt) > 2.2) { b.claim = null; b.skip = now() + 5; r.tgt = null; r.best = 9; r.stuck = 0; continue; }
        if (Math.hypot(b.x - ix, b.z - iz) < 0.13 || dd < HS + 0.09) {
          b.where = 'held'; b.claim = null; b.m.visible = false; r.load.push(balls.indexOf(b)); r.carried[r.load.length - 1].visible = true; r.tgt = null; r.best = 9;
          if (r.load.length >= 4) { r.mode = 'aim'; r.spot = shootSpot(r); r.stuck = 0; }
        }
      } else if (r.mode === 'aim') {
        const u = upCellWorld(r.al), face = Math.atan2(u.x - r.x, u.z - r.z), d = drive(r, r.spot.x, r.spot.z, dt, Math.hypot(r.spot.x - r.x, r.spot.z - r.z) < 0.35 ? face : null);
        if (d < 0.08 && Math.abs(wrap(face - r.th)) < 0.08 && hive[r.al].t >= 1) { r.mode = 'shoot'; r.cd = 0.15; r.stuck = 0; }
        else if ((r.stuck = (r.stuck || 0) + dt) > 4) { r.spot = shootSpot(r); r.stuck = 0; }
      } else if (r.mode === 'shoot') {
        drive(r, r.x, r.z, dt, Math.atan2(upCellWorld(r.al).x - r.x, upCellWorld(r.al).z - r.z));
        if (hive[r.al].t < 1) continue;
        r.cd -= dt; if (r.cd <= 0 && r.load.length) { launch(r); r.cd = 0.42; }
        if (!r.load.length && r.cd <= 0.2) { r.mode = 'collect'; r.wait = 0.25; }
      }
      r.x += r.vx * dt; r.z += r.vz * dt;
      if (Math.abs(r.x) > lim) { r.x = Math.sign(r.x) * lim; r.vx = 0; } if (Math.abs(r.z) > lim) { r.z = Math.sign(r.z) * lim; r.vz = 0; }
      if (inBase(r.x, r.z, -0.02)) { const px = (HV.footX + HS) - Math.abs(r.x), pz = (HV.footHalfZ + HS) - Math.abs(r.z); if (px < pz) { r.x = Math.sign(r.x || 1) * (HV.footX + HS); r.vx = 0; } else { r.z = Math.sign(r.z || 1) * (HV.footHalfZ + HS); r.vz = 0; } }
    }
    for (let i = 0; i < robots.length; i++) for (let j = i + 1; j < robots.length; j++) { const a = robots[i], b = robots[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d < RS && d > 1e-3) { const p = (RS - d) / 2, ux = dx / d, uz = dz / d; a.x -= ux * p; a.z -= uz * p; b.x += ux * p; b.z += uz * p; } }
    /* ลูกในอากาศ */
    trailN = 0;
    for (let k = flights.length - 1; k >= 0; k--) {
      const fl = flights[k]; fl.t += dt; const s = Math.min(1, fl.t / fl.T);
      const p = fl.p0.clone().lerp(fl.p1, s); p.y += Math.sin(Math.PI * s) * fl.apex; fl.b.m.position.copy(p);
      for (let q = 0; q < 14 && trailN < TRAIL; q++) { const ss = s * q / 14, pp = fl.p0.clone().lerp(fl.p1, ss); pp.y += Math.sin(Math.PI * ss) * fl.apex; trailPos.set([pp.x, pp.y, pp.z], trailN * 3); trailN++; }
      if (s >= 1) { flights.splice(k, 1); const h = hive[fl.r]; if (h.t < 1) { Object.assign(fl.b, { where: 'fall', x: p.x, y: p.y, z: p.z, vx: rnd(-0.4, 0.4), vy: 0, vz: rnd(-0.4, 0.4) }); continue; } intoCell(fl.r, fl.b); if (cellWeight(fl.r) > TIP_W) tip(fl.r); }
    }
    trailGeo.setDrawRange(0, trailN); trailGeo.attributes.position.needsUpdate = true;
    /* ลูกที่ร่วง / กลิ้งบนพื้น */
    for (const b of balls) {
      if (b.where === 'fall') { b.vy -= 9.81 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const r0 = rad(b); if (b.y <= r0) { b.y = r0; if (Math.abs(b.vy) > 0.6) b.vy *= -0.35; else { b.vy = 0; b.where = 'floor'; } } }
      if (b.where === 'floor') {
        b.x += b.vx * dt; b.z += b.vz * dt; const fr = Math.exp(-2.2 * dt); b.vx *= fr; b.vz *= fr;
        for (const r of robots) { const dx = b.x - r.x, dz = b.z - r.z, d = Math.hypot(dx, dz); if (d < HS + 0.03 && r.tgt !== b && d > 1e-3) { b.x = r.x + dx / d * (HS + 0.03); b.z = r.z + dz / d * (HS + 0.03); b.vx += dx / d * 0.4; b.vz += dz / d * 0.4; } }
      }
      if (b.where === 'floor' || b.where === 'fall') {
        const l = F.half - rad(b); if (Math.abs(b.x) > l) { b.x = Math.sign(b.x) * l; b.vx *= -0.5; } if (Math.abs(b.z) > l) { b.z = Math.sign(b.z) * l; b.vz *= -0.5; }
        /* ลูกที่ตกใต้ HIVE กลิ้งออกมาให้หุ่นเก็บได้ */
        if (b.where === 'floor' && inBase(b.x, b.z, -HS + 0.06)) { const ax = Math.abs(b.x) / (HV.footX + 0.06), az = Math.abs(b.z) / (HV.footHalfZ + 0.06); if (az >= ax * 0.8) b.vz += Math.sign(b.z || (Math.random() - 0.5)) * 2.2 * dt; else b.vx += Math.sign(b.x || 1) * 2.2 * dt; }
        b.m.position.set(b.x, b.y, b.z);
      }
    }
    /* HIVE พลิก: เด้งเล็กน้อยตอนจบ */
    for (const c of ['red', 'blue']) { const h = hive[c]; if (h.t < 1) { h.t = Math.min(1, h.t + dt / 0.75); const e = h.t, k = 1 + 2.2 * Math.pow(e - 1, 3) + 1.2 * Math.pow(e - 1, 2); h.ang = h.from + (h.to - h.from) * k; h.g.rotation.x = h.ang; } }
    for (const r of robots) { r.g.position.set(r.x, 0, r.z); r.g.rotation.y = r.th; r.intake.rotation.x += dt * 14 * (r.mode === 'collect' ? 1 : 0.15); }
  }

  /* กล้อง: แกว่งช้า ๆ และเอียงตามเมาส์ / นิ้วเล็กน้อย */
  let px = 0, py = 0, tpx = 0, tpy = 0;
  host.addEventListener('pointermove', e => { const b = host.getBoundingClientRect(); tpx = (e.clientX - b.left) / b.width - 0.5; tpy = (e.clientY - b.top) / b.height - 0.5; });
  host.addEventListener('pointerleave', () => { tpx = tpy = 0; });
  function placeCam(t) {
    px += (tpx - px) * 0.05; py += (tpy - py) * 0.05;
    const yaw = CAM.yaw + Math.sin(t * 0.13) * 0.05 + px * 0.16, pitch = CAM.pitch + Math.sin(t * 0.09) * 0.015 - py * 0.06;
    camera.position.set(CAM.look[0] + Math.sin(yaw) * Math.cos(pitch) * CAM.dist, CAM.look[1] + Math.sin(pitch) * CAM.dist, CAM.look[2] + Math.cos(yaw) * Math.cos(pitch) * CAM.dist);
    camera.lookAt(CAM.look[0], CAM.look[1], CAM.look[2]);
    if (camera.fov !== CAM.fov) { camera.fov = CAM.fov; camera.updateProjectionMatrix(); }
  }
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.5 : 2)); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.setViewOffset(w, h, CAM.ox * w, CAM.oy * h, w, h); camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas); resize();
  let visible = true, last = performance.now(), T = 0, raf = 0;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) loop(); }, { threshold: 0.01 }).observe(host);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) loop(); });
  function loop() {
    if (raf) return;
    raf = requestAnimationFrame(function f(now) {
      raf = 0; if (!visible || document.hidden || !host.isConnected) { last = now; return; }
      const dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt;
      step(dt, T); placeCam(T); renderer.render(scene, camera);
      if (!host.classList.contains('live')) host.classList.add('live');
      raf = requestAnimationFrame(f);
    });
  }
  /* กลับมาหน้าแรกอีกรอบ (host ถูกย้ายกลับเข้าหน้า) ให้เดินต่อ */
  new MutationObserver(() => { if (host.isConnected) loop(); }).observe(document.body, { childList: true, subtree: true });
  window.BZHero = { where: () => balls.reduce((o, b) => (o[b.where] = (o[b.where] || 0) + 1, o), {}), CAM, step: (n, d = 1 / 60) => { for (let i = 0; i < n; i++) { T += d; step(d, T); } placeCam(T); renderer.render(scene, camera); }, robots, hive, render: () => { placeCam(T); renderer.render(scene, camera); } };
  loop();
}
start();
