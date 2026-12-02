import * as THREE from "three";
import { OrbitControls } from "/static/vendor/three/OrbitControls.js";

/* 3D folding view. Input: model from /api/dielines/{id}/fold (panels, hinges, steps, glue, grooves). */
const ROLE_COL = { root: "#7aa7ff", body: "#8ab4f8", glue: "#ffb454", dust: "#b6e08a", close: "#6bc5d6", tuck: "#d6a8f0", none: "#cfd6e0" };
const INSIDE = "#efe7d6";
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const ease = t => t * t * (3 - 2 * t);

let renderer, scene, camera, controls, world, el, ro, raf = 0, ready = false;
let M = null, opt = { thickness: 0.6, colour: true, grooves: true, glueGlow: true }, groups = [], meshes = [], progress = 0, anim = null, spanned = 1;
const cb = { step: () => {}, pick: () => {}, size: () => {} };

function init(container) {
  if (ready && el === container) return;
  el = container;
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;outline:none";
  el.appendChild(renderer.domElement);
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(35, 1, 1, 20000);
  camera.up.set(0, 1, 0);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb8c0cc, 0.9));
  const d1 = new THREE.DirectionalLight(0xffffff, 1.0); d1.position.set(300, -400, 600); scene.add(d1);
  const d2 = new THREE.DirectionalLight(0xffffff, 0.45); d2.position.set(-400, 300, -500); scene.add(d2);
  world = new THREE.Group(); scene.add(world);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = false;
  controls.addEventListener("change", draw);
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
  const P = M.panels, t = opt.thickness;
  const origin = k => (P[k].hinge ? P[k].hinge.p : P[M.root].centroid);
  const bb = M.bbox, cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2;
  const segs = parseD(M.file_grooves).concat(M.grooves || []);
  groups = P.map(() => new THREE.Group());
  P.forEach((p, k) => {
    const o = origin(k), g = groups[k], body = new THREE.Group();
    body.position.z = -(p.offset || 0) * t * 1.25; g.add(body);
    const shape = new THREE.Shape(p.poly.map(([x, y]) => new THREE.Vector2(x - o[0], y - o[1])));
    (p.holes || []).forEach(h => shape.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x - o[0], y - o[1])))));
    const geo = new THREE.ShapeGeometry(shape);
    const col = opt.colour ? (p.role === "glue" ? ROLE_COL.glue : ROLE_COL[p.role] || ROLE_COL.none) : "#f1f3f7";
    const front = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: col, side: THREE.FrontSide, roughness: .85, metalness: 0, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
    const back = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: INSIDE, side: THREE.BackSide, roughness: .95, metalness: 0 }));
    back.position.z = -t; front.userData.pid = p.id; meshes.push(front);
    body.add(front, back);
    const pts = p.poly.map(([x, y]) => new THREE.Vector3(x - o[0], y - o[1], 0.03));
    body.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x1c2430 })));
    // side wall (thin) to give thickness
    const wall = [];
    for (let i = 0; i < p.poly.length - 1; i++) { const [x1, y1] = p.poly[i], [x2, y2] = p.poly[i + 1]; wall.push(x1 - o[0], y1 - o[1], 0, x2 - o[0], y2 - o[1], 0, x2 - o[0], y2 - o[1], -t, x1 - o[0], y1 - o[1], 0, x2 - o[0], y2 - o[1], -t, x1 - o[0], y1 - o[1], -t); }
    const wg = new THREE.BufferGeometry(); wg.setAttribute("position", new THREE.Float32BufferAttribute(wall, 3)); wg.computeVertexNormals();
    body.add(new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ color: "#d8cbb0", side: THREE.DoubleSide, roughness: 1 })));
    if (p.role === "glue" && opt.glueGlow) {
      const gl = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xff8a00, transparent: true, opacity: .55, side: THREE.FrontSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      gl.position.z = 0.04; body.add(gl);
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
  measure();
  if (!keep) view("iso");
}

function apply(p) {
  progress = clamp(p, 0, 1);
  if (!M || !M.panels.length) return;
  const S = Math.max(1, M.steps.length);
  M.panels.forEach((pn, k) => {
    if (!pn.hinge || pn.step === null || pn.step === undefined) return;
    const t = clamp(progress * S - pn.step, 0, 1), th = ease(t) * Math.PI / 2;
    groups[k].quaternion.setFromAxisAngle(new THREE.Vector3(pn.hinge.u[0], pn.hinge.u[1], 0).normalize(), th);
  });
  const si = Math.min(S - 1, Math.floor(progress * S - 1e-9));
  cb.step(M.steps[Math.max(0, si)] ? M.steps[Math.max(0, si)].key : null, Math.max(0, si), S, progress);
  draw();
}
function measure() {
  if (!M || !M.panels.length) return;
  const keep = progress; const S = M.steps.length;
  // full fold, bbox of body (without flaps hanging out is fine: tucked)
  M.panels.forEach((pn, k) => { if (pn.hinge) groups[k].quaternion.setFromAxisAngle(new THREE.Vector3(pn.hinge.u[0], pn.hinge.u[1], 0).normalize(), Math.PI / 2); });
  world.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(world), s = new THREE.Vector3(); b.getSize(s);
  cb.size([s.x, s.y, s.z]);
  apply(keep);
}
function view(name) {
  if (!ready) return;
  const d = spanned * 2.1, tz = -spanned * 0.22;
  controls.target.set(0, 0, tz);
  const v = { iso: [0.62, -0.72, 0.85], front: [0, 0, 1], back: [0, 0, -1], top: [0, 0.01, 1.0], side: [1, 0, 0.0001] }[name] || [0.62, -0.72, 0.85];
  if (name === "top") { camera.position.set(0, spanned * 1.4, tz + 0.01); }
  else camera.position.set(v[0] * d, v[1] * d, tz + v[2] * d);
  controls.update(); drawNow();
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
function snapshot() { drawNow(); return renderer.domElement.toDataURL("image/png"); }

window.Fold3D = { init, resize, setModel, setProgress, animateTo, stop, view, snapshot, getProgress: () => progress, isReady: () => ready, cb,
  setOptions: o => { Object.assign(opt, o); if (M) setModel(M, {}, true); }, isPlaying: () => !!anim };
window.dispatchEvent(new Event("fold3d-ready"));
