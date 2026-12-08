import * as THREE from "three";
import { OrbitControls } from "/static/vendor/three/OrbitControls.js";

/* 3D view of a CNC toolpath: stock slab, cuts at their real depth (passes, tabs), rapids, and the tool moving.
   Coordinates are the machine's: X/Y over the bed, Z up, work zero at the top of the stock. Loaded lazily by cnc.js. */
let renderer, scene, camera, controls, el, ro, raf = 0, ready = false, need = true;
let camReady = false, slab, grid, cutLines, rapLines, ribbons, tool, bedBox, dimObj, beam, follow = false, THK = 3, S = null, idxCut = null, idxRap = null, idxRib = null, bounds = { w: 400, h: 400 };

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
  [slab, grid, cutLines, rapLines, ribbons, tool, bedBox, dimObj].forEach(o => { if (!o) return; scene.remove(o); o.traverse(c => { c.geometry && c.geometry.dispose(); if (c.material) { c.material.map && c.material.map.dispose(); c.material.dispose(); } }); });
  slab = grid = cutLines = rapLines = ribbons = tool = bedBox = dimObj = beam = null;
}

function label(text, bg, fg) {
  const c = document.createElement("canvas"), g = c.getContext("2d"), f = "600 34px system-ui,Segoe UI,Arial,sans-serif"; g.font = f;
  const w = Math.ceil(g.measureText(text).width) + 30, h = 56; c.width = w; c.height = h; g.font = f;
  g.fillStyle = bg || "#0f172a"; g.beginPath(); g.roundRect ? g.roundRect(0, 0, w, h, 10) : g.rect(0, 0, w, h); g.fill();
  g.fillStyle = fg || "#fff"; g.textBaseline = "middle"; g.fillText(text, 15, h / 2 + 2);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthTest: false, transparent: true })); sp.userData.ar = w / h; sp.renderOrder = 10; return sp;
}
const fmt = v => (Math.round(v * 100) / 100).toString();

/* segs: [{x0,y0,z0,x1,y1,z1,rp,cut,t0,t1}], opt: {w,h,thick,dia,laser,bedW,bedH} */
export function load(segs, opt) {
  if (!ready) return; clear(); S = segs; const pb = bounds, pk = pb.w + "x" + pb.h + "x" + THK; bounds = { w: opt.bedW || opt.w, h: opt.bedH || opt.h };
  const thick = Math.max(0.1, opt.thick || 3); THK = thick; const dia = Math.max(0.2, opt.dia || 3);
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
  // dimension of the stock: thickness gauge at the near-right corner + a label, so the slab height reads even on a big bed
  const R = Math.max(bounds.w, bounds.h); dimObj = new THREE.Group(); const dx = opt.w * 0.62, dy = -R * 0.02;
  const lm = new THREE.LineBasicMaterial({ color: "#0f172a", depthTest: false }), tk = R * 0.012;
  const pts = [[dx, dy, 0, dx, dy, -thick], [dx - tk, dy, 0, dx + tk, dy, 0], [dx - tk, dy, -thick, dx + tk, dy, -thick]]; const lp = new Float32Array(pts.flat());
  const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.BufferAttribute(lp, 3)); const dl = new THREE.LineSegments(lg, lm); dl.renderOrder = 9; dimObj.add(dl);
  const tl = label((opt.L ? opt.L.thick : "Thickness") + " " + fmt(thick) + " mm", "#0f172a"); const th = R * 0.045; tl.scale.set(th * tl.userData.ar, th, 1); tl.position.set(dx + tk + th * tl.userData.ar / 2, dy, -thick / 2); dimObj.add(tl);
  const sl = label((opt.L ? opt.L.stock : "Stock") + " " + fmt(opt.w) + " × " + fmt(opt.h) + " mm", "#a58f5c"); sl.scale.set(th * 0.8 * sl.userData.ar, th * 0.8, 1); sl.position.set(opt.w * 0.3, dy - th * 0.3, 0); dimObj.add(sl);
  scene.add(dimObj);
  // the tool: a real bit (true diameter) with collet and spindle for a router; a nozzle with its beam for a laser. Group origin = tool tip.
  tool = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: "#c9d1de", metalness: .7, roughness: .3 }), dark = new THREE.MeshStandardMaterial({ color: "#475467", metalness: .5, roughness: .5 });
  const cyl = (rt, rb, h, z, mat, seg) => { const g = new THREE.CylinderGeometry(rt, rb, h, seg || 28); g.rotateX(Math.PI / 2); g.translate(0, 0, z + h / 2); const m = new THREE.Mesh(g, mat); tool.add(m); return m; };
  if (!opt.laser) {
    const fl = Math.max(thick * 1.4, 10), sh = Math.max(dia, 3.175);
    cyl(dia / 2, dia / 2, fl, 0, new THREE.MeshStandardMaterial({ color: "#1d4ed8", metalness: .5, roughness: .35 }), 24);   // flute
    cyl(sh / 2, sh / 2, 14, fl, steel, 24);                                                                                   // shank
    cyl(11, 7, 12, fl + 14, dark); cyl(22, 22, 70, fl + 26, new THREE.MeshStandardMaterial({ color: "#98a2b3", metalness: .6, roughness: .4 }), 36);  // collet nut + spindle
  } else {
    const st = 4;                                                                                                              // stand-off above the surface
    cyl(0.6, 6, 16, st, dark, 24); cyl(6, 14, 14, st + 16, steel, 24); cyl(20, 20, 34, st + 30, new THREE.MeshStandardMaterial({ color: "#98a2b3", metalness: .6, roughness: .4 }), 4);
    const bg = new THREE.CylinderGeometry(Math.max(0.35, dia / 2), Math.max(0.35, dia / 2), st + thick, 10); bg.rotateX(Math.PI / 2); bg.translate(0, 0, (st - thick) / 2);
    beam = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ color: "#ff3b2f" })); beam.visible = false; tool.add(beam);
  }
  // ring on the stock surface under the tip: keeps the tool position readable when the bit is only a few mm wide
  const rg2 = new THREE.RingGeometry(R * 0.011, R * 0.015, 32); const ring = new THREE.Mesh(rg2, new THREE.MeshBasicMaterial({ color: opt.laser ? "#d92d20" : "#1d4ed8", side: THREE.DoubleSide, depthTest: false, transparent: true, opacity: .9 })); ring.renderOrder = 8; ring.userData.ring = true; tool.add(ring);
  scene.add(tool);
  cutLines.geometry.setDrawRange(0, 0); rapLines.geometry.setDrawRange(0, 0);
  if (pk.split("x").slice(0,2).join("x") !== bounds.w + "x" + bounds.h || !camReady) { home(); camReady = true; }
  setProgress(0, { x: 0, y: 0, z: 0 });
}

export function home() {
  if (!ready) return; const w = bounds.w, h = bounds.h, r = Math.max(w, h);
  follow = false; camera.near = r / 200; controls.target.set(w / 2, h / 2, -1); camera.position.set(w / 2 - r * .4, h / 2 - r * 1.35, r * 1.05); camera.far = r * 30; camera.updateProjectionMatrix(); controls.update(); need = true;
}
export function zoom(f) { if (!ready) return; const v = camera.position.clone().sub(controls.target).multiplyScalar(f); camera.position.copy(controls.target).add(v); controls.update(); need = true; }

/* i: index of the segment being cut; p: {x,y,z} tool position */
export function setProgress(i, p) {
  if (!ready || !S) return; i = Math.max(0, Math.min(S.length, i));
  cutLines.geometry.setDrawRange(0, idxCut[i] * 2); rapLines.geometry.setDrawRange(0, idxRap[i] * 2); ribbons.count = idxRib[i]; ribbons.instanceMatrix.needsUpdate = true;
  tool.position.set(p.x, p.y, (p.z || 0));
  const sg = i > 0 ? S[Math.min(i, S.length) - 1] : null; if (beam) beam.visible = !!(sg && sg.cut && !sg.rp && i < S.length && p.z != null);
  tool.children.forEach(c => { if (c.userData.ring) c.position.z = -(p.z || 0); });   // ring stays on the stock surface (Z=0)
  if (follow) { const tgt = new THREE.Vector3(p.x, p.y, -THK / 2), dl = tgt.clone().sub(controls.target); controls.target.copy(tgt); camera.position.add(dl); }
  need = true;
}
export function setFollow(on) {
  if (!ready) return; follow = !!on; if (!follow) { home(); return; }
  const t = tool.position, d = Math.max(60, Math.max(bounds.w, bounds.h) * 0.12); camera.near = 0.5;
  controls.target.set(t.x, t.y, -THK / 2); camera.position.set(t.x - d * .35, t.y - d * 1.1, d * .8); camera.updateProjectionMatrix(); controls.update(); need = true;
}
export function isFollow() { return follow; }
export function dispose() { if (!ready) return; cancelAnimationFrame(raf); ro.disconnect(); clear(); renderer.dispose(); renderer.domElement.remove(); ready = false; el = null; }
