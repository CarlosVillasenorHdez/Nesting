import * as THREE from "three";
import { OrbitControls } from "/static/vendor/three/OrbitControls.js";

/* 3D view of a CNC toolpath: stock slab, cuts at their real depth (passes, tabs), rapids, and the tool moving.
   Coordinates are the machine's: X/Y over the bed, Z up, work zero at the top of the stock. Loaded lazily by cnc.js. */
let renderer, scene, camera, controls, el, ro, raf = 0, ready = false, need = true;
let slab, grid, cutLines, rapLines, ribbons, tool, bedBox, S = null, idxCut = null, idxRap = null, idxRib = null, bounds = { w: 400, h: 400 };

export function init(container) {
  if (ready && el === container) { resize(); return; }
  el = container;
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;outline:none";
  el.appendChild(renderer.domElement);
  scene = new THREE.Scene(); scene.background = new THREE.Color("#e7eaf0");
  camera = new THREE.PerspectiveCamera(38, 1, 1, 20000); camera.up.set(0, 0, 1);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a93a3, 1.0));
  const d = new THREE.DirectionalLight(0xffffff, 1.1); d.position.set(300, -400, 700); scene.add(d);
  controls = new OrbitControls(camera, renderer.domElement); controls.enableDamping = true; controls.dampingFactor = 0.12; controls.screenSpacePanning = true;
  controls.addEventListener("change", () => { need = true; });
  ro = new ResizeObserver(resize); ro.observe(el);
  ready = true; resize(); loop();
}

function resize() {
  if (!ready) return; const w = el.clientWidth || 800, h = el.clientHeight || 480;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); need = true;
}
function loop() { raf = requestAnimationFrame(loop); if (controls.update() || need) { renderer.render(scene, camera); need = false; } }

function clear() {
  [slab, grid, cutLines, rapLines, ribbons, tool, bedBox].forEach(o => { if (!o) return; scene.remove(o); o.geometry && o.geometry.dispose(); });
  slab = grid = cutLines = rapLines = ribbons = tool = bedBox = null;
}

/* segs: [{x0,y0,z0,x1,y1,z1,rp,cut,t0,t1}], opt: {w,h,thick,dia,laser,bedW,bedH} */
export function load(segs, opt) {
  if (!ready) return; clear(); S = segs; bounds = { w: opt.bedW || opt.w, h: opt.bedH || opt.h };
  const thick = Math.max(0.5, opt.thick || 3), dia = Math.max(0.2, opt.dia || 3);
  // stock slab with its edges
  const sg = new THREE.BoxGeometry(opt.w, opt.h, thick); sg.translate(opt.w / 2, opt.h / 2, -thick / 2);
  slab = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ color: "#e8d9b5", roughness: .9, transparent: true, opacity: .55, depthWrite: false }));
  slab.add(new THREE.LineSegments(new THREE.EdgesGeometry(sg), new THREE.LineBasicMaterial({ color: "#a58f5c" }))); scene.add(slab);
  const bg = new THREE.PlaneGeometry(bounds.w, bounds.h); bg.translate(bounds.w / 2, bounds.h / 2, -thick - 0.2);
  bedBox = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ color: "#ffffff", side: THREE.DoubleSide })); bedBox.add(new THREE.LineSegments(new THREE.EdgesGeometry(bg), new THREE.LineBasicMaterial({ color: "#98a2b3" }))); scene.add(bedBox);
  // index tables: how many cut / rapid / ribbon segments precede each segment
  const n = segs.length; idxCut = new Uint32Array(n + 1); idxRap = new Uint32Array(n + 1); idxRib = new Uint32Array(n + 1);
  let nc = 0, nr = 0, nb = 0;
  for (let i = 0; i < n; i++) { idxCut[i] = nc; idxRap[i] = nr; idxRib[i] = nb; const s = segs[i]; if (s.rp) nr++; else if (s.cut) { nc++; if (Math.abs(s.z1 - s.z0) < 1e-6 && Math.hypot(s.x1 - s.x0, s.y1 - s.y0) > 1e-6) nb++; } }
  idxCut[n] = nc; idxRap[n] = nr; idxRib[n] = nb;
  const cp = new Float32Array(Math.max(1, nc) * 6), cc = new Float32Array(Math.max(1, nc) * 6), rp = new Float32Array(Math.max(1, nr) * 6); let a = 0, b = 0;
  const lo = new THREE.Color("#f0a35e"), hi = new THREE.Color("#7a2e0e"), col = new THREE.Color();
  for (const s of segs) {
    if (s.rp) { rp.set([s.x0, s.y0, s.z0, s.x1, s.y1, s.z1], b); b += 6; }
    else if (s.cut) { cp.set([s.x0, s.y0, s.z0, s.x1, s.y1, s.z1], a); const k = Math.min(1, -Math.min(s.z0, s.z1) / thick); col.copy(opt.laser ? new THREE.Color("#d92d20") : lo.clone().lerp(hi, k)); cc.set([col.r, col.g, col.b, col.r, col.g, col.b], a); a += 6; }
  }
  let g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(cp, 3)); g.setAttribute("color", new THREE.BufferAttribute(cc, 3));
  cutLines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true })); cutLines.frustumCulled = false; scene.add(cutLines);
  g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(rp, 3));
  rapLines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: "#8a94a6", transparent: true, opacity: .35 })); rapLines.frustumCulled = false; scene.add(rapLines);
  // swept-width ribbons for horizontal cutting moves (the kerf / the groove the bit leaves)
  const rg = new THREE.BoxGeometry(1, 1, 1), rm = new THREE.MeshStandardMaterial({ color: opt.laser ? "#b42318" : "#6b3b1d", roughness: .8 });
  ribbons = new THREE.InstancedMesh(rg, rm, Math.max(1, nb)); const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 0, 1); let k = 0;
  const wid = opt.laser ? Math.max(0.15, opt.dia) : dia, hh = opt.laser ? 0.1 : Math.min(0.6, thick / 5);
  for (const s of segs) {
    if (s.rp || !s.cut || Math.abs(s.z1 - s.z0) > 1e-6) continue; const len = Math.hypot(s.x1 - s.x0, s.y1 - s.y0); if (len < 1e-6) continue;
    q.setFromAxisAngle(up, Math.atan2(s.y1 - s.y0, s.x1 - s.x0)); p.set((s.x0 + s.x1) / 2, (s.y0 + s.y1) / 2, s.z0 - hh / 2); sc.set(len + wid * 0.15, wid, hh); m.compose(p, q, sc); ribbons.setMatrixAt(k++, m);
  }
  ribbons.count = 0; ribbons.frustumCulled = false; scene.add(ribbons);
  // the tool
  const len = 22, tg = new THREE.CylinderGeometry(dia / 2, dia / 2, len, 20); tg.rotateX(Math.PI / 2); tg.translate(0, 0, len / 2);
  tool = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ color: opt.laser ? "#d92d20" : "#1d4ed8", metalness: .4, roughness: .4, transparent: opt.laser, opacity: opt.laser ? .5 : 1 })); scene.add(tool);
  cutLines.geometry.setDrawRange(0, 0); rapLines.geometry.setDrawRange(0, 0);
  home(); setProgress(0, { x: 0, y: 0, z: 0 });
}

export function home() {
  if (!ready) return; const w = bounds.w, h = bounds.h, r = Math.max(w, h);
  controls.target.set(w / 2, h / 2, -1); camera.position.set(w / 2 - r * .4, h / 2 - r * 1.35, r * 1.05); camera.near = r / 200; camera.far = r * 30; camera.updateProjectionMatrix(); controls.update(); need = true;
}
export function zoom(f) { if (!ready) return; const v = camera.position.clone().sub(controls.target).multiplyScalar(f); camera.position.copy(controls.target).add(v); controls.update(); need = true; }

/* i: index of the segment being cut; p: {x,y,z} tool position */
export function setProgress(i, p) {
  if (!ready || !S) return; i = Math.max(0, Math.min(S.length, i));
  cutLines.geometry.setDrawRange(0, idxCut[i] * 2); rapLines.geometry.setDrawRange(0, idxRap[i] * 2); ribbons.count = idxRib[i]; ribbons.instanceMatrix.needsUpdate = true;
  tool.position.set(p.x, p.y, (p.z || 0)); need = true;
}
export function dispose() { if (!ready) return; cancelAnimationFrame(raf); ro.disconnect(); clear(); renderer.dispose(); renderer.domElement.remove(); ready = false; el = null; }
