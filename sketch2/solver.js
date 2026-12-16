"use strict";
/*
 * sketch2/solver.js — the real constraint solver the old static/studio.js never had.
 *
 * Why this exists: every bug we chased in the old editor (a rectangle that warped into a
 * triangle, a size dimension that silently did nothing, a "tangent" relation that moved the
 * wrong thing, a fillet that needed its own bespoke trig) came from the same root cause — the
 * old engine had no single model of "this sketch's entities must simultaneously satisfy all of
 * its relations." Instead, every interaction (drag a node, edit a dimension, apply a relation)
 * was its own hand-written special case that moved SOME specific set of points by a formula
 * worked out for THAT case. Every new combination of shape + relation needed a new case.
 *
 * A real 2D sketch solver, like SolidWorks'/AutoCAD's/FreeCAD's, instead represents the sketch
 * as a flat list of free parameters (point coordinates, circle radii, ...) and a list of
 * constraints, each contributing one or more residual equations that must all be ~0 at once. A
 * numeric solver (Levenberg–Marquardt, below) finds the parameter values that satisfy all of
 * them together. Dragging a point or editing a driving dimension both become the same operation
 * underneath: change what's fixed/driven, re-solve from the current configuration (a warm
 * start), and let EVERY relation re-satisfy itself in one pass — no per-shape case needed.
 *
 * This module is plain, dependency-free JS so it can be unit-tested with plain `node` (see
 * test/solver_test.js) before any browser UI is built on top of it.
 */

// ---------- tiny linear algebra (small dense systems only -- a sketch's DOF count is small) ----------

function zeros(n) { return new Array(n).fill(0); }
function zerosMat(n, m) { const M = new Array(n); for (let i = 0; i < n; i++) M[i] = new Array(m).fill(0); return M; }

/** Solve A x = b for a square matrix A (n x n) via Gaussian elimination with partial pivoting.
 * Returns null if A is (numerically) singular. */
function solveLinear(A, b) {
  const n = A.length;
  const M = A.map(row => row.slice());
  const v = b.slice();
  for (let col = 0; col < n; col++) {
    let piv = col, best = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) { const a = Math.abs(M[r][col]); if (a > best) { best = a; piv = r; } }
    if (best < 1e-13) return null;
    if (piv !== col) { [M[col], M[piv]] = [M[piv], M[col]]; [v[col], v[piv]] = [v[piv], v[col]]; }
    const pivVal = M[col][col];
    for (let r = col + 1; r < n; r++) {
      const f = M[r][col] / pivVal; if (f === 0) continue;
      for (let c = col; c < n; c++) M[r][c] -= f * M[col][c];
      v[r] -= f * v[col];
    }
  }
  const x = zeros(n);
  for (let r = n - 1; r >= 0; r--) {
    let s = v[r];
    for (let c = r + 1; c < n; c++) s -= M[r][c] * x[c];
    x[r] = s / M[r][r];
  }
  return x;
}

// J: residuals x params (array of rows). Returns J^T J (params x params) and J^T F (params).
function normalEquations(J, F) {
  const m = J.length, n = m ? J[0].length : 0;
  const JTJ = zerosMat(n, n), JTF = zeros(n);
  for (let k = 0; k < m; k++) {
    const row = J[k], fk = F[k];
    for (let i = 0; i < n; i++) {
      if (row[i] === 0) continue;
      JTF[i] += row[i] * fk;
      for (let j = i; j < n; j++) JTJ[i][j] += row[i] * row[j];
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) JTJ[i][j] = JTJ[j][i];
  return { JTJ, JTF };
}

function numericJacobian(residualFn, x, F0) {
  const n = x.length, m = F0.length;
  const J = new Array(m); for (let k = 0; k < m; k++) J[k] = new Array(n);
  for (let i = 0; i < n; i++) {
    const h = 1e-6 * Math.max(1, Math.abs(x[i]));
    const xp = x.slice(); xp[i] += h; const Fp = residualFn(xp);
    const xm = x.slice(); xm[i] -= h; const Fm = residualFn(xm);
    for (let k = 0; k < m; k++) J[k][i] = (Fp[k] - Fm[k]) / (2 * h);
  }
  return J;
}

function dot(a, b) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }

/** Eigen-decomposition of a small SYMMETRIC matrix A (n x n) via the classical Jacobi rotation
 * method: repeatedly zero the largest off-diagonal element with a plane rotation until the
 * matrix is (numerically) diagonal. Returns eigenvalues and their matching orthonormal
 * eigenvectors (vectors[i] is the eigenvector for values[i]). Converges reliably for any real
 * symmetric matrix; no pivoting/shift tricks needed at the sizes a sketch's free-parameter count
 * ever reaches (this is run on J^T J below, so n = number of free coordinates, not residuals). */
function jacobiEigenSymmetric(A, maxSweeps) {
  const n = A.length;
  const a = A.map(row => row.slice());
  const v = zerosMat(n, n);
  for (let i = 0; i < n; i++) v[i][i] = 1;
  for (let sweep = 0; sweep < (maxSweeps || 100); sweep++) {
    let off = 0;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += a[i][j] * a[i][j];
    if (off < 1e-24) break;
    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        if (Math.abs(a[p][q]) < 1e-300) continue;
        const theta = (a[q][q] - a[p][p]) / (2 * a[p][q]);
        const sign = theta >= 0 ? 1 : -1;
        const t = sign / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
        const c = 1 / Math.sqrt(t * t + 1), s = t * c;
        const app = a[p][p], aqq = a[q][q], apq = a[p][q];
        a[p][p] = c * c * app - 2 * s * c * apq + s * s * aqq;
        a[q][q] = s * s * app + 2 * s * c * apq + c * c * aqq;
        a[p][q] = a[q][p] = 0;
        for (let k = 0; k < n; k++) {
          if (k === p || k === q) continue;
          const akp = a[k][p], akq = a[k][q];
          a[k][p] = a[p][k] = c * akp - s * akq;
          a[k][q] = a[q][k] = s * akp + c * akq;
        }
        for (let k = 0; k < n; k++) {
          const vkp = v[k][p], vkq = v[k][q];
          v[k][p] = c * vkp - s * vkq;
          v[k][q] = s * vkp + c * vkq;
        }
      }
    }
  }
  const values = new Array(n);
  for (let i = 0; i < n; i++) values[i] = a[i][i];
  const vectors = new Array(n);
  for (let i = 0; i < n; i++) { vectors[i] = new Array(n); for (let k = 0; k < n; k++) vectors[i][k] = v[k][i]; }
  return { values, vectors };
}

/** Levenberg–Marquardt: finds x minimizing 0.5*||residualFn(x)||^2, starting from x0 (a warm
 * start matters a lot here -- see SketchSystem.solve's note on why). */
function solveLM(x0, residualFn, opts) {
  opts = opts || {};
  const maxIter = opts.maxIter || 60, tol = opts.tol || 1e-20;
  let x = x0.slice(), lambda = opts.lambda0 || 1e-3;
  let F = residualFn(x), cost = dot(F, F);
  for (let iter = 0; iter < maxIter; iter++) {
    if (cost < tol) break;
    if (x.length === 0) break;
    const J = numericJacobian(residualFn, x, F);
    const { JTJ, JTF } = normalEquations(J, F);
    let accepted = false;
    for (let tries = 0; tries < 20 && !accepted; tries++) {
      const A = JTJ.map((row, i) => row.map((v, j) => v + (i === j ? lambda * Math.max(1e-12, row[i]) : 0)));
      const negJTF = JTF.map(v => -v);
      const dx = solveLinear(A, negJTF);
      if (!dx) { lambda *= 10; continue; }
      const xNew = x.map((v, i) => v + dx[i]);
      const FNew = residualFn(xNew), costNew = dot(FNew, FNew);
      if (costNew < cost || costNew < 1e-22) { x = xNew; F = FNew; cost = costNew; lambda = Math.max(lambda / 7, 1e-14); accepted = true; }
      else lambda *= 9;
    }
    if (!accepted) break;
  }
  return { x, residual: F, cost };
}

// ---------- the sketch model: entities + constraints ----------

class SketchSystem {
  constructor() {
    this.points = [];   // { x, y, fixed }
    this.circles = [];  // { c: pointIndex, r, rFixed }
    this.constraints = []; // { type, ...refs, value? }
  }
  addPoint(x, y, fixed) { this.points.push({ x, y, fixed: !!fixed }); return this.points.length - 1; }
  addCircle(cIdx, r, rFixed) { this.circles.push({ c: cIdx, r, rFixed: !!rFixed }); return this.circles.length - 1; }
  addLine(p1, p2) { return { p1, p2 }; } // a line is just a pair of point indices; nothing to store

  /** type: "coincident" p1,p2 | "horizontal"/"vertical" line{p1,p2} | "parallel"/"perpendicular"/
   * "equalLength" line,line2 | "tangentCC" circle,circle2 | "tangentLC" line,circle |
   * "concentric" circle,circle2 | "pointOnLine" p,line | "distance" p1,p2,value |
   * "radius" circle,value | "angle" line,line2,value(radians) | "fixedPoint" p,x,y */
  constrain(c) { this.constraints.push(c); return this.constraints.length - 1; }

  /** Builds the free-parameter vector + the two maps needed to read/write it: pointParam[i] =
   * index into the param vector for point i's x (y is pointParam[i]+1), or -1 if point i is
   * fixed; circleParam[i] likewise for circle i's radius, or -1 if rFixed. */
  _layout() {
    const pointParam = [], circleParam = [];
    const x0 = [];
    this.points.forEach(p => {
      if (p.fixed) { pointParam.push(-1); return; }
      pointParam.push(x0.length); x0.push(p.x, p.y);
    });
    this.circles.forEach(c => {
      if (c.rFixed) { circleParam.push(-1); return; }
      circleParam.push(x0.length); x0.push(c.r);
    });
    return { pointParam, circleParam, x0 };
  }

  /** Materializes a trial parameter vector into plain {x,y} points / radii, without touching
   * this.points/this.circles (so residual evaluation during solving is side-effect-free). */
  _materialize(x, layout) {
    const pts = this.points.map((p, i) => {
      const pi = layout.pointParam[i];
      return pi < 0 ? [p.x, p.y] : [x[pi], x[pi + 1]];
    });
    const rads = this.circles.map((c, i) => { const ci = layout.circleParam[i]; return ci < 0 ? c.r : x[ci]; });
    return { pts, rads };
  }

  _residuals(pts, rads) {
    const F = [];
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
    const len = v => Math.hypot(v[0], v[1]);
    this.constraints.forEach(c => {
      if (c.type === "coincident") { const d = sub(pts[c.p1], pts[c.p2]); F.push(d[0], d[1]); }
      else if (c.type === "fixedPoint") { F.push(pts[c.p][0] - c.x, pts[c.p][1] - c.y); }
      else if (c.type === "horizontal") { F.push(pts[c.line.p2][1] - pts[c.line.p1][1]); }
      else if (c.type === "vertical") { F.push(pts[c.line.p2][0] - pts[c.line.p1][0]); }
      else if (c.type === "distance") { const d = sub(pts[c.p2], pts[c.p1]); F.push(len(d) - c.value); }
      else if (c.type === "radius") { F.push(rads[c.circle] - c.value); }
      else if (c.type === "pointOnLine") {
        const A = pts[c.line.p1], B = pts[c.line.p2], P = pts[c.p];
        const d = sub(B, A); F.push(d[0] * (P[1] - A[1]) - d[1] * (P[0] - A[0]));
      } else if (c.type === "parallel" || c.type === "perpendicular" || c.type === "angle") {
        const d1 = sub(pts[c.line.p2], pts[c.line.p1]), d2 = sub(pts[c.line2.p2], pts[c.line2.p1]);
        const cross = d1[0] * d2[1] - d1[1] * d2[0], dotp = d1[0] * d2[0] + d1[1] * d2[1];
        if (c.type === "parallel") F.push(cross);
        else if (c.type === "perpendicular") F.push(dotp);
        else F.push(Math.atan2(cross, dotp) - c.value);
      } else if (c.type === "equalLength") {
        F.push(len(sub(pts[c.line.p2], pts[c.line.p1])) - len(sub(pts[c.line2.p2], pts[c.line2.p1])));
      } else if (c.type === "concentric") { const d = sub(pts[c.c1], pts[c.c2]); F.push(d[0], d[1]); }
      else if (c.type === "tangentCC") {
        const d = sub(pts[c.c2], pts[c.c1]), dist = len(d), target = c.sameSide ? Math.abs(rads[c.circle1] - rads[c.circle2]) : rads[c.circle1] + rads[c.circle2];
        F.push(dist - target);
      } else if (c.type === "pointLineDistance") {
        const A = pts[c.line.p1], B = pts[c.line.p2], P = pts[c.p], d = sub(B, A), Ln = len(d);
        const signedDist = Ln > 1e-9 ? (d[0] * (P[1] - A[1]) - d[1] * (P[0] - A[0])) / Ln : 0;
        F.push(Math.abs(signedDist) - c.value);
      } else if (c.type === "tangentLC") {
        const A = pts[c.line.p1], B = pts[c.line.p2], C = pts[c.center], d = sub(B, A), Ln = len(d);
        const signedDist = Ln > 1e-9 ? (d[0] * (C[1] - A[1]) - d[1] * (C[0] - A[0])) / Ln : 0;
        F.push(Math.abs(signedDist) - rads[c.circle]);
      }
    });
    return F;
  }

  /** Re-solves the whole sketch from its CURRENT point/circle values (a warm start). This is
   * the one operation both "drag a node" and "edit a driving dimension" reduce to: nothing
   * about either is special-cased here -- whatever is fixed stays put, whatever constraint
   * values were just changed (e.g. a dimension's new length) are read fresh, and the solver
   * finds the nearest configuration (to where things already were) that satisfies everything.
   * That's also why a warm start matters: for an under-constrained sketch there can be many
   * valid configurations, and starting from the current one is what makes the solver settle on
   * the "least surprising" nearby one instead of jumping arbitrarily. */
  solve(opts) {
    const layout = this._layout();
    const residualFn = (x) => { const { pts, rads } = this._materialize(x, layout); return this._residuals(pts, rads); };
    const { x, cost } = solveLM(layout.x0, residualFn, opts);
    const { pts, rads } = this._materialize(x, layout);
    this.points.forEach((p, i) => { if (!p.fixed) { p.x = pts[i][0]; p.y = pts[i][1]; } });
    this.circles.forEach((c, i) => { if (!c.rFixed) c.r = rads[i]; });
    // 1e-6 (not something stricter like 1e-14): the numeric Jacobian is only finite-difference
    // accurate, so a feasible, fully-satisfied sketch can still settle with a tiny nonzero
    // residual from that noise. A genuinely infeasible/conflicting constraint set leaves a
    // residual on the order of the geometry itself (mm or mm^2), many orders above that noise
    // floor, so this threshold still separates the two cases cleanly.
    return { cost, converged: cost < 1e-6 };
  }

  /** Degrees-of-freedom analysis at the CURRENT (already-solved) configuration -- the "blue /
   * black / red" sketch-state coloring SolidWorks, AutoCAD and FreeCAD all show, and the same
   * idea as CADaddy's constraints::dof module: the remaining freedom is the number of free
   * parameters minus the RANK of the constraint Jacobian at this geometry, not a naive count of
   * "free params minus number of constraint equations" (that naive count is what this file used
   * to expose via countEq() in prototype.html -- it overcounts whenever two constraints are
   * redundant/implied, e.g. a perpendicular relation that's already forced by two others plus a
   * fixed angle, and so can under-report how much freedom is actually left, or mislabel a
   * perfectly fine redundant-but-consistent sketch as something worse).
   *
   * Rank is found via the eigenvalues of J^T J (symmetric, same rank as J, and a plain analogue
   * of running an SVD): an eigenvalue near zero means that direction in parameter space doesn't
   * move any residual, i.e. it's a genuine remaining degree of freedom. The matching eigenvectors
   * span that nullspace; how much of each one lands on a given point's own x/y (or a circle's own
   * radius) parameter says whether THAT object specifically still has freedom, even when the
   * sketch as a whole has some elsewhere -- e.g. three of a rectangle's four corners can be fully
   * pinned down while the fourth still slides along one edge.
   *
   * Returns:
   *   nParams, rank, dof (nParams - rank), status ("none"|"under"|"fully"|"over"|"conflict"),
   *   pointStatus[i]/circleStatus[i] ("fixed"|"fully"|"under") for each point/circle -- "fixed"
   *   for a point/radius the user pinned outright (not part of this analysis), "fully" when the
   *   nullspace has (numerically) no component on that parameter, "under" otherwise. */
  dof() {
    const layout = this._layout();
    const n = layout.x0.length;
    const base = { nParams: n, rank: n, dof: 0 };
    if (n === 0) {
      return Object.assign(base, {
        status: "none",
        pointStatus: this.points.map(() => "fixed"),
        circleStatus: this.circles.map(() => "fixed"),
      });
    }
    const residualFn = (x) => { const { pts, rads } = this._materialize(x, layout); return this._residuals(pts, rads); };
    const F0 = residualFn(layout.x0);
    const m = F0.length;
    const J = numericJacobian(residualFn, layout.x0, F0);
    const { JTJ } = normalEquations(J, F0);
    const { values, vectors } = jacobiEigenSymmetric(JTJ);
    const maxEig = values.reduce((mx, v) => Math.max(mx, v), 0);
    // relative tolerance, as in a rank-via-SVD: an eigenvalue of J^T J is a squared singular
    // value of J, so this is the usual "singular value below ~1e-4 of the largest" rank cutoff.
    const tol = Math.max(1e-10, maxEig * 1e-8);
    let rank = 0;
    const freedom = new Array(n).fill(0); // sum of squared nullspace components, per parameter
    values.forEach((lam, i) => {
      if (lam > tol) { rank++; return; }
      const vec = vectors[i];
      for (let k = 0; k < n; k++) freedom[k] += vec[k] * vec[k];
    });
    const dof = n - rank;
    const isFree = i => i >= 0 && freedom[i] > 1e-6;
    const pointStatus = this.points.map((p, i) => {
      if (p.fixed) return "fixed";
      const pi = layout.pointParam[i];
      return (isFree(pi) || isFree(pi + 1)) ? "under" : "fully";
    });
    const circleStatus = this.circles.map((c, i) => {
      if (c.rFixed) return "fixed";
      return isFree(layout.circleParam[i]) ? "under" : "fully";
    });
    let status;
    if (dof > 0) status = "under";
    else if (m > rank) status = "over";   // redundant equations, but (if solve() converged) consistent
    else status = "fully";
    return { nParams: n, rank, dof, status, pointStatus, circleStatus };
  }
}

if (typeof module !== "undefined" && module.exports) module.exports = { SketchSystem, solveLM, solveLinear, jacobiEigenSymmetric };
if (typeof window !== "undefined") window.Sketch2 = { SketchSystem, solveLM, solveLinear, jacobiEigenSymmetric };
