import * as THREE from "three";
import { OrbitControls } from "/static/vendor/three/OrbitControls.js";
import { RoomEnvironment } from "/static/vendor/three/RoomEnvironment.js";

/* 3D folding view. Input: model from /api/dielines/{id}/fold (panels, hinges, steps, glue, grooves). */
const ROLE_COL = { root: "#8fb4ff", body: "#a9c4f7", glue: "#ffc078", dust: "#c3e6a1", close: "#8fd3df", tuck: "#dcbbf2", none: "#e3e8ef" };
const PLAIN = "#f6f7f9", INSIDE = "#e6d8b8", EDGE = "#cbb88f";
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

let renderer, scene, camera, controls, world, el, ro, raf = 0, ready = false;
let follow = true, tgtC = new THREE.Vector3(), key = null;
let lastGlue = null, M = null, opt = { thickness: 0.6, colour: true, grooves: true, glueGlow: true }, groups = [], meshes = [], progress = 0, anim = null, spanned = 1;
const cb = { step: () => {}, pick: () => {}, size: () => {}, coll: () => {}, glue: () => {} };
let offs = [], colls = [], unitOf = [], members = {};

function init(container) {
  if (ready && el === container) return;
  el = container;
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true, logarithmicDepthBuffer: true });
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 0.92; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;outline:none";
  el.appendChild(renderer.domElement);
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(35, 1, 1, 20000);
  camera.up.set(0, 1, 0);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.5;
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd7dce6, 0.35));
  key = new THREE.DirectionalLight(0xffffff, 1.1); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.6; key.shadow.radius = 4;
  scene.add(key, key.target);
  world = new THREE.Group(); scene.add(world);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = false;
  controls.addEventListener("change", draw);
  controls.addEventListener("start", () => { follow = false; });
  let down = null;
  renderer.domElement.addEventListener("pointerdown", e => { down = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener("pointerup", e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 4) return;
    const r = renderer.domElement.getBoundingClientRect(), v = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    const rc = new THREE.Raycaster(); rc.setFromCamera(v, camera);
    const hit = rc.intersectObjects(meshes, false)[0];
    if (hit) cb.pick(hit.object.userData.pid);
  });
  ro = new ResizeObserver(resize); ro.observe(el);
  ready = true; resize();
}
function resize() {
  if (!ready) return;
  const w = el.clientWidth || 1, h = el.clientHeight || 1;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); draw();
}
function draw() { if (!ready || raf) return; raf = requestAnimationFrame(() => { raf = 0; renderer.render(scene, camera); }); }
function drawNow() { if (ready) renderer.render(scene, camera); }

function pip(pt, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
function parseD(d) {
  const out = []; if (!d) return out;
  d.split("M").slice(1).forEach(seg => {
    const n = (seg.match(/-?\d+(?:\.\d+)?/g) || []).map(Number); const p = [];
    for (let i = 0; i + 1 < n.length; i += 2) p.push([n[i], n[i + 1]]);
    for (let i = 0; i + 1 < p.length; i++) out.push([p[i], p[i + 1]]);
  });
  return out;
}

function clearWorld() {
  world.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose()); });
  while (world.children.length) world.remove(world.children[0]);
  groups = []; meshes = [];
}

function setModel(model, options, keep) {
  if (!ready) return;
  Object.assign(opt, options || {});
  M = model; clearWorld();
  if (!M || !M.panels || !M.panels.length) { draw(); return; }
  const P = M.panels, t = opt.thickness; offs = []; colls = [];
  const origin = k => (P[k].hinge ? P[k].hinge.p : P[M.root].centroid);
  const bb = M.bbox, cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2;
  const segs = parseD(M.file_grooves).concat(M.grooves || []);
  groups = P.map(() => new THREE.Group());
  P.forEach((p, k) => {
    const o = origin(k), g = groups[k], body = new THREE.Group();
    offs[k] = p.offset || 0; body.position.z = -offs[k] * t * 1.25; g.add(body);
    const shape = new THREE.Shape(p.poly.map(([x, y]) => new THREE.Vector2(x - o[0], y - o[1])));
    (p.holes || []).forEach(h => shape.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x - o[0], y - o[1])))));
    const geo = new THREE.ShapeGeometry(shape);
    const col = opt.colour ? (ROLE_COL[p.role] || ROLE_COL.none) : PLAIN;
    const front = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: col, side: THREE.FrontSide, roughness: .62, metalness: 0, envMapIntensity: .9, userData: { panel: 1 } }));
    const back = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: INSIDE, side: THREE.BackSide, roughness: .9, metalness: 0, envMapIntensity: .7, userData: { panel: 1 } }));
    back.position.z = -t; front.userData.pid = p.id; meshes.push(front);
    [front, back].forEach(m => { m.castShadow = true; m.receiveShadow = true; });
    body.add(front, back);
    const pts = p.poly.map(([x, y]) => new THREE.Vector3(x - o[0], y - o[1], 0.03));
    body.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x3b4658, transparent: true, opacity: .75 })));
    // side wall (thin) to give thickness
    const wall = [];
    for (let i = 0; i < p.poly.length - 1; i++) { const [x1, y1] = p.poly[i], [x2, y2] = p.poly[i + 1]; wall.push(x1 - o[0], y1 - o[1], 0, x2 - o[0], y2 - o[1], 0, x2 - o[0], y2 - o[1], -t, x1 - o[0], y1 - o[1], 0, x2 - o[0], y2 - o[1], -t, x1 - o[0], y1 - o[1], -t); }
    const wg = new THREE.BufferGeometry(); wg.setAttribute("position", new THREE.Float32BufferAttribute(wall, 3)); wg.computeVertexNormals();
    body.add(new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ color: EDGE, side: THREE.DoubleSide, roughness: 1 })));
    if (p.role === "glue" && opt.glueGlow) {
      const gl = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xff8a00, transparent: true, opacity: .55, side: THREE.FrontSide, depthWrite: false }));
      gl.position.z = 0.05; body.add(gl);
    }
    if (opt.grooves) {
      const lp = [];
      segs.forEach(([a, b]) => { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (pip(m, p.poly)) lp.push(a[0] - o[0], a[1] - o[1], 0.08, b[0] - o[0], b[1] - o[1], 0.08); });
      if (lp.length) { const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.Float32BufferAttribute(lp, 3)); body.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xc026d3 }))); }
    }
  });
  P.forEach((p, k) => {
    if (p.parent === null || p.parent === undefined || !p.hinge) { groups[k].position.set(origin(k)[0] - cx, origin(k)[1] - cy, 0); world.add(groups[k]); }
    else { const po = origin(p.parent); groups[k].position.set(p.hinge.p[0] - po[0], p.hinge.p[1] - po[1], 0); groups[p.parent].add(groups[k]); }
  });
  const size = Math.max(bb[2] - bb[0], bb[3] - bb[1]);
  spanned = size;
  apply(progress);
  solveLayers();
  measure();
  if (!keep) view("iso");
}

/* Closing sequence. Steps run one after another (body, glue, dust, lid) but the tuck tongue is bent *while the lid is still closing*:
   it reaches 90° when the lid is ~70% closed and the lid then swings it in behind the front wall, as a hand does it. */
const TONGUE = { from: 0.1, dur: 0.6, slide: 0.4 };
const leadOf = pn => (!opt.orient && pn.role === "tuck" && pn.parent !== null && pn.parent !== undefined && M.panels[pn.parent] && M.panels[pn.parent].role === "close") ? 1 : 0;
function timing() {
  const S = Math.max(1, M.steps.length), ts = M.steps.findIndex(s => s.key === "tuck"), lead = M.panels.some(p => leadOf(p) > 0) ? 1 : 0;
  return { S, ts, lead, span: S - lead };
}
function bend(k, th) {
  const pn = M.panels[k], g = groups[k];
  g.quaternion.setFromAxisAngle(new THREE.Vector3(pn.hinge.u[0], pn.hinge.u[1], 0).normalize(), th);
  /* thick board: the panel bends about its mid-plane, so the hinge shifts by (c - R·c), c = (0,0,-t/2). */
  if (!g.userData.base) g.userData.base = g.position.clone();
  if (opt.midplane !== false) { const c = new THREE.Vector3(0, 0, -opt.thickness / 2); g.position.copy(g.userData.base).add(c).sub(c.clone().applyQuaternion(g.quaternion)); }
}
function apply(p) {
  progress = clamp(p, 0, 1);
  if (!M || !M.panels.length) return;
  const { S, ts, lead, span } = timing(), u = progress * span;
  M.panels.forEach((pn, k) => {
    if (!pn.hinge || pn.step === null || pn.step === undefined) return;
    const ld = leadOf(pn), tw = ld ? clamp((u - (pn.step - 1 + TONGUE.from)) / TONGUE.dur, 0, 1) : clamp(u - pn.step, 0, 1), th = pn.flat ? 0 : ease(tw) * Math.PI / 2;
    bend(k, th);
    if (ld && opt.slide !== false) groups[k].children[0].position.z = -(offs[k] || 0) * opt.thickness * 1.25 * ease(clamp(tw / TONGUE.slide, 0, 1));
  });
  world.rotation.x = opt.orient ? ease(clamp(progress * 1.0, 0, 1)) * Math.PI / 2 : 0;
  const si = lead && ts >= 0 && u > ts - 1 + TONGUE.from ? ts : Math.min(S - 1, Math.floor(u - 1e-9));
  cb.step(M.steps[Math.max(0, si)] ? M.steps[Math.max(0, si)].key : null, Math.max(0, si), S, progress);
  if (follow) frame(anim ? .35 : 1);
  draw();
}
function frame(k) {
  if (!ready || !M || !M.panels.length) return;
  world.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(world); if (bb.isEmpty()) return;
  const c = bb.getCenter(new THREE.Vector3()), sph = bb.getBoundingSphere(new THREE.Sphere());
  const fov = camera.fov * Math.PI / 180, fh = Math.min(fov, 2 * Math.atan(Math.tan(fov / 2) * camera.aspect));
  const dist = sph.radius / Math.sin(fh / 2) * 1.4;
  const dir = camera.position.clone().sub(controls.target); if (dir.lengthSq() < 1e-6) dir.set(.6, .55, .9); dir.normalize();
  const tg = controls.target.clone().lerp(c, k), d0 = camera.position.distanceTo(controls.target), d1 = d0 + (dist - d0) * k;
  controls.target.copy(tg); camera.position.copy(tg).addScaledVector(dir, d1); camera.near = Math.max(1, d1 * 0.02); camera.far = d1 * 20 + 5000; camera.updateProjectionMatrix();
  const L = Math.max(150, sph.radius * 2.4);
  key.position.copy(c).add(new THREE.Vector3(.5, .9, 1.1).normalize().multiplyScalar(L * 1.5)); key.target.position.copy(c);
  const sc = key.shadow.camera; sc.left = -L; sc.right = L; sc.top = L; sc.bottom = -L; sc.near = 1; sc.far = L * 4; sc.updateProjectionMatrix();
  controls.update();
}

/* ---- collision check + automatic layering (closed pose). Panels are thin convex slabs; SAT between pairs. */
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function slab(k) {
  const body = groups[k].children[0], p = M.panels[k], o = p.hinge ? p.hinge.p : M.panels[M.root].centroid, t = opt.thickness, top = [], bot = [];
  const v = new THREE.Vector3();
  const pts = p.poly.slice(0, -1);
  pts.forEach(([x, y]) => { v.set(x - o[0], y - o[1], 0); body.localToWorld(v); top.push([v.x, v.y, v.z]); v.set(x - o[0], y - o[1], -t); body.localToWorld(v); bot.push([v.x, v.y, v.z]); });
  const n = top.length, edges = []; for (let i = 0; i < n; i++) edges.push(sub3(top[(i + 1) % n], top[i]));
  // Newell's method: sums over every edge, so it's robust to extra/collinear vertices (a real
  // dieline panel rarely has a clean 4-point rectangle -- picking just two arbitrary edges, as the
  // old code did, could land on a parallel pair and produce a degenerate or outright wrong normal.
  const N = [0, 0, 0];
  for (let i = 0; i < n; i++) { const [x1, y1, z1] = top[i], [x2, y2, z2] = top[(i + 1) % n]; N[0] += (y1 - y2) * (z1 + z2); N[1] += (z1 - z2) * (x1 + x2); N[2] += (x1 - x2) * (y1 + y2); }
  const nl = Math.hypot(...N) || 1;
  let Nn = N.map(c => c / nl); const bn = sub3(top[0], bot[0]); if (dot3(Nn, bn) < 0) Nn = Nn.map(c => -c);
  return { verts: top.concat(bot), edges, N: Nn };
}
function overlapDepth(A, B) {
  const axes = [A.N, B.N], EA = A.edges.concat([A.N]), EB = B.edges.concat([B.N]);
  A.edges.forEach(e => axes.push(crs(e, A.N))); B.edges.forEach(e => axes.push(crs(e, B.N)));
  EA.forEach(a => EB.forEach(b => axes.push(crs(a, b))));
  let best = 1e9;
  for (const ax of axes) {
    const l = Math.hypot(...ax); if (l < 1e-6) continue; const u = [ax[0] / l, ax[1] / l, ax[2] / l];
    let a0 = 1e18, a1 = -1e18, b0 = 1e18, b1 = -1e18;
    for (const v of A.verts) { const d = dot3(u, v); if (d < a0) a0 = d; if (d > a1) a1 = d; }
    for (const v of B.verts) { const d = dot3(u, v); if (d < b0) b0 = d; if (d > b1) b1 = d; }
    const ov = Math.min(a1, b1) - Math.max(a0, b0); if (ov <= 0) return 0; if (ov < best) best = ov;
  }
  return best;
}
function findColl(slabs, epsK = 0.2) {
  const P = M.panels, out = [], eps = Math.max(epsK * opt.thickness, 0.05);
  for (let a = 0; a < P.length; a++) for (let b = a + 1; b < P.length; b++) {
    if (P[a].parent === b || P[b].parent === a) continue;
    if (!P[a].hinge && !P[b].hinge) continue;
    if (unitOf[a] === unitOf[b]) continue;
    const A = slabs[a], B = slabs[b];
    const bb = (S, ax) => [Math.min(...S.verts.map(v => v[ax])), Math.max(...S.verts.map(v => v[ax]))];
    let far = false; for (let ax = 0; ax < 3 && !far; ax++) { const x = bb(A, ax), y = bb(B, ax); if (x[1] < y[0] - 0.01 || y[1] < x[0] - 0.01) far = true; }
    if (far) continue;
    const dp = overlapDepth(A, B); if (dp > eps) out.push([a, b, dp]);
  }
  return out;
}
const RANK = { tuck: 5, dust: 4, glue: 4, close: 2, body: 1, root: 0, none: 1 };
function poseClosed() { M.panels.forEach((pn, k) => { if (pn.hinge) bend(k, pn.flat ? 0 : Math.PI / 2); }); world.rotation.x = 0; world.updateMatrixWorld(true); }
function setOff(k, v) { offs[k] = v; groups[k].children[0].position.z = -v * opt.thickness * 1.25; groups[k].updateMatrixWorld(true); }
function solveLayers() {
  if (!M || M.panels.length > 60) return;
  const P = M.panels, keep = progress; poseClosed();
  unitOf = []; members = {};
  P.forEach((p, k) => { let u = k; while (P[u].flat && P[u].parent !== null && P[u].parent !== undefined) u = P[u].parent; unitOf[k] = u; (members[u] = members[u] || []).push(k); });
  Object.keys(members).forEach(u => { const v = offs[u]; members[u].forEach(m => { if (m !== +u) setOff(m, v); }); });
  const slabsAll = () => P.map((_, k) => slab(k));
  let sl = slabsAll(), cur = findColl(sl);
  for (let it = 0; it < 60 && cur.length; it++) {
    const [a, b] = cur[0], cand = [];
    [unitOf[a], unitOf[b]].forEach(k => [1, -1, 2, -2].forEach(d => cand.push([k, offs[k] + d])));
    let best = null;
    for (const [k, v] of cand) {
      const old = offs[k]; members[k].forEach(m => setOff(m, v)); const n = findColl(slabsAll()).length;
      const other = k === unitOf[a] ? b : a;
      /* Each panel's *default* offset (app/fold.py's {"glue":1,"dust":1,"tuck":3}, else 0) already
         encodes the correct inside-to-outside depth order for the flaps that close over each other
         (tuck tucks in deepest, then dust, with the lid/close sitting outermost/visible) -- that part
         was never the bug. The bug was this search happily moving a panel to the WRONG side of
         another one it collided with, as long as that cut the global collision count, with nothing
         stopping e.g. a dust flap (meant to stay hidden behind/under the lid) from being pushed out
         in FRONT of it just because that was the fastest way to stop colliding with the tuck tongue
         elsewhere. Penalise (not forbid outright, so an unresolvable collision still gets *some*
         answer) any candidate that flips a pair's default relative order -- enough to beat the
         `Math.abs(...)` distance term, but still only a fraction of one extra collision, so it never
         stops the search from clearing a real collision when that's genuinely the only way. */
      const defK = P[k].offset || 0, defOther = P[other].offset || 0;
      const order = defK === defOther ? 0 : (defK > defOther ? (v <= offs[other] ? 6 : 0) : (v >= offs[other] ? 6 : 0));
      const score = n * 100 + order + (RANK[P[k].role] >= RANK[P[other].role] ? 0 : 3) + Math.abs(v - (P[k].offset || 0));
      if (!best || score < best.score) best = { k, v, score, n };
      members[k].forEach(m => setOff(m, old));
    }
    if (!best || best.n >= cur.length) break;
    members[best.k].forEach(m => setOff(m, best.v)); sl = slabsAll(); cur = findColl(sl);
  }
  /* The loop above only reacts to panels whose thin boards actually interpenetrate (findColl requires
     real penetration depth, not just proximity) -- so once a panel has been nudged a couple of steps
     away from one neighbour to clear an unrelated collision (e.g. a dust flap pushed away from the
     tuck tongue), it can end up with a clean, non-colliding gap to ANOTHER panel it was never actually
     touching, but on the WRONG SIDE of it (e.g. a dust flap ending up in front of, rather than hidden
     behind, the lid it should tuck under) -- and nothing above ever notices, because there is no
     collision left to resolve. This pass catches exactly that: for any two hinged panels whose
     *footprints* genuinely overlap and that sit in roughly the same physical layer (close enough in
     world z that they could plausibly be part of the same "flaps closing over the opening" stack),
     their final depth order must match the order their DEFAULT offsets implied (tuck deepest, then
     dust, with the lid/close sitting outermost) -- if it doesn't, nudge whichever of the two the main
     loop's own RANK convention would already prefer to move, just far enough onto the correct side. */
  (function enforceDepthOrder() {
    let sl2 = slabsAll(), changed = true, guard = 0;
    const bb = (S, ax) => [Math.min(...S.verts.map(v => v[ax])), Math.max(...S.verts.map(v => v[ax]))];
    while (changed && guard++ < 40) {
      changed = false;
      for (let a = 0; a < P.length && !changed; a++) for (let b = a + 1; b < P.length && !changed; b++) {
        if (!P[a].hinge || !P[b].hinge) continue;
        const ua = unitOf[a], ub = unitOf[b]; if (ua === ub) continue;
        const defA = P[a].offset || 0, defB = P[b].offset || 0; if (defA === defB) continue;
        const A = sl2[a], B = sl2[b];
        /* These panels are, by this point, each flattened to lie (almost) perpendicular to their own
           local hinge normal -- which axis of WORLD space ends up being that near-constant "which
           layer am I in" axis depends on the box's own orientation, not a fixed index, so check the
           footprint overlap across EVERY pair of axes and keep whichever pairing gives the smallest
           "layer gap" on the third axis -- that's the one that's actually the stacking direction here. */
        let ox = -1e9, oy = -1e9, zgap = 1e9;
        for (const [i, j, k] of [[0, 1, 2], [0, 2, 1], [1, 2, 0]]) {
          const [ai, bi] = [bb(A, i), bb(B, i)], [aj, bj] = [bb(A, j), bb(B, j)], [ak, bk] = [bb(A, k), bb(B, k)];
          const g = Math.max(ak[0], bk[0]) - Math.min(ak[1], bk[1]);
          if (g < zgap) { zgap = g; ox = Math.min(ai[1], bi[1]) - Math.max(ai[0], bi[0]); oy = Math.min(aj[1], bj[1]) - Math.max(aj[0], bj[0]); }
        }
        /* Only one of the two in-plane axes needs a *real* overlap (ox): the panels are flaps of
           different shapes and sizes (e.g. a 25mm-wide dust tab against an 85mm-wide lid), so on the
           other in-plane axis (oy) a close miss -- they're merely stacked one thin board-thickness
           apart, exactly as intended when correctly nested -- must still count as "the same stack",
           not be waved off as unrelated; only genuinely far-apart panels should be skipped there. */
        if (ox < 1 || oy < -4 * opt.thickness || zgap > 8 * opt.thickness) continue;
        const wantAInner = defA > defB;
        if (wantAInner ? offs[ua] > offs[ub] : offs[ua] < offs[ub]) continue; // already correctly ordered
        const aHigher = RANK[P[a].role] >= RANK[P[b].role];
        const mv = aHigher ? ua : ub, stay = aHigher ? ub : ua, wantMvInner = aHigher ? wantAInner : !wantAInner;
        members[mv].forEach(m => setOff(m, wantMvInner ? offs[stay] + 1 : offs[stay] - 1));
        members[mv].forEach(m => { sl2[m] = slab(m); });
        changed = true;
      }
    }
    sl = slabsAll(); cur = findColl(sl);
  })();
  const gi = P.findIndex(p => p.role === "glue" && p.hinge);
  if (gi >= 0 && opt.glueSide) {
    /* glue flap inside / outside: among the offsets that collide least, take the one on the requested side of the wall it is glued to, closest to that wall */
    const cen = S => { const c = [0, 0, 0]; S.verts.forEach(v => { c[0] += v[0]; c[1] += v[1]; c[2] += v[2]; }); return c.map(x => x / S.verts.length); };
    const sl0 = slabsAll(), N = sl0[gi].N, Cg = cen(sl0[gi]);
    const bodies = P.map((p, k) => k).filter(k => (P[k].role === "body" || P[k].role === "root") && unitOf[k] !== unitOf[gi]);
    const Cb = [0, 0, 0]; bodies.forEach(k => { const c = cen(sl0[k]); for (let i = 0; i < 3; i++) Cb[i] += c[i] / bodies.length; });
    let W = null, wd = 1e9;
    bodies.forEach(k => { if (Math.abs(dot3(sl0[k].N, N)) < .95) return; const d = Math.abs(dot3(N, sub3(cen(sl0[k]), Cg))); if (d < wd) { wd = d; W = k; } });
    if (W !== null) {
      const Cw = cen(sl0[W]), inw = Math.sign(dot3(N, sub3(Cb, Cw))) || 1, want = opt.glueSide === "out" ? -1 : 1, u = unitOf[gi], base = offs[u], rows = [];
      for (const d of [0, 1, -1, 2, -2, 3, -3]) {
        members[u].forEach(m => setOff(m, base + d)); const sl = slabsAll(), sc = dot3(N.map((_, i) => N[i]), sub3(cen(sl[gi]), Cw)) * inw;
        rows.push({ d, n: findColl(sl).length, sc, ok: sc * want > 0 });
      }
      const minN = Math.min(...rows.map(r => r.n)), okRows = rows.filter(r => r.ok && r.n <= minN).sort((a, b) => Math.abs(a.sc) - Math.abs(b.sc));
      const pick = okRows[0] || rows.filter(r => r.n <= minN)[0] || rows[0];
      members[u].forEach(m => setOff(m, base + pick.d)); cur = findColl(slabsAll());
      lastGlue = { ok: !!okRows[0], side: opt.glueSide, sc: +pick.sc.toFixed(3), d: pick.d, rows: rows.map(r => [r.d, r.n, +r.sc.toFixed(2)]) }; cb.glue && cb.glue(!!okRows[0]);
    }
  }
  colls = cur;
  groups.forEach(g => g.traverse(o => { if (o.isMesh && o.material && o.material.emissive && o.material.userData.panel) o.material.emissive.set(0x000000); }));
  const sev = d => d > opt.thickness * 1.15, bad = new Set(), tight = new Set();
  cur.forEach(([a, b, d]) => { (sev(d) ? bad : tight).add(a); (sev(d) ? bad : tight).add(b); });
  const paint = (set, col) => set.forEach(k => groups[k].traverse(o => { if (o.isMesh && o.material && o.material.emissive && o.material.userData.panel) { o.material.emissive.set(col); o.material.emissiveIntensity = .45; } }));
  paint(tight, 0xff9900); paint(bad, 0xff2222);
  cb.coll(cur.map(([a, b, d]) => [P[a].name + " (" + P[a].role + ")", P[b].name + " (" + P[b].role + ")", +d.toFixed(2), sev(d) ? "bad" : "tight"]));
  apply(keep);
}
function measure() {
  if (!M || !M.panels.length) return;
  const keep = progress; const S = M.steps.length;
  // full fold, bbox of body (without flaps hanging out is fine: tucked)
  M.panels.forEach((pn, k) => { if (pn.hinge) bend(k, pn.flat ? 0 : Math.PI / 2); });
  world.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(world), s = new THREE.Vector3(); b.getSize(s);
  cb.size([s.x, s.y, s.z]);
  apply(keep);
}
function view(name) {
  if (!ready) return;
  follow = true;
  const v = { iso: [0.6, 0.55, 0.9], front: [0, 0, 1], back: [0, 0, -1], top: [0, 1, 0.001], side: [1, 0, 0.0001], under: [0.5, -0.8, 0.9] }[name] || [0.6, 0.55, 0.9];
  camera.position.copy(controls.target).add(new THREE.Vector3(...v).normalize().multiplyScalar(spanned * 2.2));
  frame(1); drawNow();
}
function setProgress(p) { stop(); apply(p); }
function stop() { if (anim) { cancelAnimationFrame(anim.id); anim = null; } }
function animateTo(target, secs, done) {
  stop(); const from = progress, t0 = performance.now(), dur = Math.max(.2, secs * 1000 * Math.abs(target - from));
  const tick = now => {
    const k = clamp((now - t0) / dur, 0, 1); apply(from + (target - from) * k);
    if (k < 1) anim.id = requestAnimationFrame(tick); else { anim = null; if (done) done(); }
  };
  anim = { id: requestAnimationFrame(tick) };
}
/* Off-screen still of the current model for the PDF drawings: closed pose (p=1) seen from azimuth/elevation (degrees), white background, JPEG. */
function capture(o) {
  o = Object.assign({ az: 33, el: 28, w: 1100, h: 800, p: 1, bg: 0xffffff }, o || {});
  if (!ready || !M || !M.panels.length) return null;
  const sz = renderer.getSize(new THREE.Vector2()), cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha();
  const keep = { p: progress, pos: camera.position.clone(), tg: controls.target.clone(), fol: follow, asp: camera.aspect, pr: renderer.getPixelRatio(), step: cb.step };
  cb.step = () => { }; follow = false;
  try {
    renderer.setPixelRatio(1); renderer.setSize(o.w, o.h, false); camera.aspect = o.w / o.h; camera.updateProjectionMatrix();
    apply(o.p); world.updateMatrixWorld(true);
    const az = o.az * Math.PI / 180, el = clamp(o.el, -89, 89) * Math.PI / 180;
    camera.position.copy(controls.target).add(new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(spanned * 2.2));
    frame(1);
    renderer.setClearColor(o.bg, 1); renderer.render(scene, camera);
    return renderer.domElement.toDataURL("image/jpeg", 0.92);
  } finally {
    cb.step = keep.step; renderer.setClearColor(cc, ca); renderer.setPixelRatio(keep.pr); renderer.setSize(sz.x, sz.y, false); camera.aspect = keep.asp; camera.updateProjectionMatrix();
    follow = keep.fol; apply(keep.p); camera.position.copy(keep.pos); controls.target.copy(keep.tg); controls.update(); draw();
  }
}
/* Progress at which the body is formed and the flaps (dust / close / tuck) have not started to fold: the "open box". */
function openP() { if (!M || !M.steps.length) return 1; const i = M.steps.findIndex(s => s.key === "dust" || s.key === "close" || s.key === "tuck"); if (i < 0) return 1; return clamp(i / timing().span, 0, 1); }
function snapshot() { drawNow(); return renderer.domElement.toDataURL("image/png"); }

/* Collisions of the tuck tongue (and its flat parts) against the rest, sampled along the motion. */
function sweep(n = 40) {
  if (!M || !M.panels.length) return [];
  const keep = progress, P = M.panels, res = [];
  for (let i = 0; i <= n; i++) {
    const p = i / n; apply(p); world.updateMatrixWorld(true);
    const sl = P.map((_, k) => slab(k)), hit = findColl(sl, 0.6).filter(([a, b]) => leadOf(P[a]) > 0 || leadOf(P[b]) > 0);
    if (hit.length) res.push({ p: +p.toFixed(3), pairs: hit.map(([a, b, d]) => P[a].name + "/" + P[b].name + ":" + d.toFixed(2)) });
  }
  apply(keep); return res;
}
window.Fold3D = { model: () => M, offs: () => offs, depths: () => colls.map(([a, b, d]) => [M.panels[a].name, M.panels[b].name, +d.toFixed(3)]), sweep, tune: (a, b, c) => { if (a !== undefined) TONGUE.from = a; if (b !== undefined) TONGUE.dur = b; if (c !== undefined) TONGUE.slide = c; },  collisions: () => colls.map(([a, b]) => [a, b]), opt, dbg: () => ({ meshes, groups, world, THREE }), init, resize, setModel, openP, setProgress, animateTo, stop, view, snapshot, getProgress: () => progress, isReady: () => ready, cb,
  setOptions: o => { Object.assign(opt, o); if (M) setModel(M, {}, true); }, isPlaying: () => !!anim, glueInfo: () => lastGlue, capture };
window.dispatchEvent(new Event("fold3d-ready"));
