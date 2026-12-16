"use strict";
/* Plain-node tests for sketch2/solver.js -- no browser, no deps. Run: node sketch2/test/solver_test.js
 *
 * These two scenarios are not arbitrary: they're the exact two complaints that motivated the
 * rewrite. Under the OLD engine, each needed its own hand-written special case
 * (rigidShapeHits/expandRigidLineHits for #1, a hard-coded "always move the line" branch in
 * applyTangent for #2) and still broke on the next combination nobody had special-cased yet.
 * Here, both come out of the SAME generic solver with no shape-specific code at all. */
const assert = require("assert");
const { SketchSystem, jacobiEigenSymmetric } = require("../solver.js");

function approx(a, b, eps, msg) { assert.ok(Math.abs(a - b) < (eps || 1e-4), `${msg || ""}: expected ${b}, got ${a}`); }

// ---------------------------------------------------------------------------------------------
// Scenario 1: a fully-dimensioned rectangle (one corner fixed, one edge Horizontal, two driving
// distances for width/height, three Perpendicular relations between consecutive edges). This is
// the generic replacement for the OLD engine's "rigidShapeHits" special case: editing the WIDTH
// dimension must resize keeping the fixed corner and orientation put, and must NOT disturb the
// height -- the exact v0.10.39/v0.10.40 bug saga, now just an emergent property of the
// constraint set, not a hand-written branch.
{
  const s = new SketchSystem();
  const p0 = s.addPoint(0, 0, true); // fixed corner -- the sketch's one anchor
  const p1 = s.addPoint(50, 0.3, false);
  const p2 = s.addPoint(50.2, 20.1, false);
  const p3 = s.addPoint(-0.4, 19.8, false);
  const L01 = s.addLine(p0, p1), L12 = s.addLine(p1, p2), L23 = s.addLine(p2, p3), L30 = s.addLine(p3, p0);
  s.constrain({ type: "horizontal", line: L01 });
  s.constrain({ type: "perpendicular", line: L01, line2: L12 });
  s.constrain({ type: "perpendicular", line: L12, line2: L23 });
  s.constrain({ type: "perpendicular", line: L23, line2: L30 });
  const widthC = s.constrain({ type: "distance", p1: p0, p2: p1, value: 50 });
  const heightC = s.constrain({ type: "distance", p1: p1, p2: p2, value: 20 });

  let r = s.solve();
  assert.ok(r.converged, "rectangle should fully converge from a rough initial guess");
  approx(s.points[p0].x, 0); approx(s.points[p0].y, 0);
  approx(s.points[p1].x, 50); approx(s.points[p1].y, 0);
  approx(s.points[p2].x, 50); approx(s.points[p2].y, 20);
  approx(s.points[p3].x, 0); approx(s.points[p3].y, 20);
  console.log("rectangle solved from rough guess:", s.points.map(p => [p.x.toFixed(2), p.y.toFixed(2)]));

  // now edit ONLY the width dimension (50 -> 80) and re-solve from the current (converged) state
  s.constraints[widthC].value = 80;
  r = s.solve();
  assert.ok(r.converged, "rectangle should still converge after editing width");
  approx(s.points[p0].x, 0, 1e-3, "fixed corner must not move"); approx(s.points[p0].y, 0, 1e-3, "fixed corner must not move");
  approx(s.points[p1].x, 80, 1e-3, "near corner should reach the new width");
  approx(s.points[p1].y, 0, 1e-3, "orientation (Horizontal) must hold");
  approx(s.points[p2].x, 80, 1e-3);
  approx(s.points[p2].y, 20, 1e-3, "HEIGHT must be untouched by editing width -- the exact v0.10.39/40 bug");
  approx(s.points[p3].x, 0, 1e-3); approx(s.points[p3].y, 20, 1e-3);
  console.log("rectangle after editing width 50->80mm:", s.points.map(p => [p.x.toFixed(2), p.y.toFixed(2)]));
  console.log("height dimension (must still read 20):", Math.hypot(s.points[p2].x - s.points[p1].x, s.points[p2].y - s.points[p1].y).toFixed(3));
  console.log("SCENARIO 1 (rectangle, driving dimensions) OK\n");
}

// ---------------------------------------------------------------------------------------------
// Scenario 2: a circle made tangent to TWO fixed walls (a corner), standing in for "round this
// box corner by making a circle tangent to both edges" -- the client's exact complaint #3
// ("hacer que el circulo sea tangente a las lineas fue muy dificil ... no hay relacion"), and
// the reason the old applyTangent() ALWAYS moved the LINE toward the circle (never the reverse)
// is the real bug it exposed in #2: there was no way to say "the wall is fixed, move the
// circle instead." Here that's just which points are marked fixed -- the solver does the rest.
{
  const s = new SketchSystem();
  // two walls meeting at a 90-degree corner at the origin, both entirely fixed
  const w0 = s.addPoint(0, 0, true), w1 = s.addPoint(100, 0, true);     // wall A: the x-axis
  const w2 = s.addPoint(0, 0, true), w3 = s.addPoint(0, 100, true);     // wall B: the y-axis
  const wallA = s.addLine(w0, w1), wallB = s.addLine(w2, w3);
  const center = s.addPoint(30, 25, false); // rough initial guess, deliberately off
  const circle = s.addCircle(center, 10, true); // fixed radius: 10mm fillet
  s.constrain({ type: "tangentLC", line: wallA, center, circle });
  s.constrain({ type: "tangentLC", line: wallB, center, circle });

  const r = s.solve();
  assert.ok(r.converged, "circle-to-two-walls tangency should converge");
  // the walls must not have moved AT ALL (they were fixed) -- the client's whole complaint
  approx(s.points[w0].x, 0); approx(s.points[w1].x, 100); approx(s.points[w2].y, 0); approx(s.points[w3].y, 100);
  // the circle must have moved to the corner's angle bisector, 10mm from each wall: (10, 10)
  approx(s.points[center].x, 10, 1e-3); approx(s.points[center].y, 10, 1e-3);
  console.log("circle center after tangent-to-two-fixed-walls solve:", [s.points[center].x.toFixed(3), s.points[center].y.toFixed(3)]);
  console.log("walls (must be UNCHANGED, unlike the old engine's applyTangent):", [w0, w1, w2, w3].map(i => [s.points[i].x, s.points[i].y]));
  console.log("SCENARIO 2 (circle tangent to two fixed walls, round a corner) OK\n");
}

// ---------------------------------------------------------------------------------------------
// jacobiEigenSymmetric sanity check: a textbook 2x2 symmetric matrix with known eigenvalues/
// vectors ([[2,1],[1,2]] -> eigenvalues 1 and 3, eigenvectors (1,-1)/sqrt2 and (1,1)/sqrt2).
// dof() below builds on this, so it needs to be right on its own first.
{
  const { values, vectors } = jacobiEigenSymmetric([[2, 1], [1, 2]]);
  const sorted = values.slice().sort((a, b) => a - b);
  approx(sorted[0], 1, 1e-9); approx(sorted[1], 3, 1e-9);
  values.forEach((lam, i) => {
    const v = vectors[i], len = Math.hypot(v[0], v[1]);
    approx(len, 1, 1e-9, "eigenvector must be unit length");
    // A v == lam v
    approx(2 * v[0] + v[1], lam * v[0], 1e-6, "Av=lam*v (row 0)");
    approx(v[0] + 2 * v[1], lam * v[1], 1e-6, "Av=lam*v (row 1)");
  });
  console.log("JACOBI EIGENSOLVER OK\n");
}

// ---------------------------------------------------------------------------------------------
// dof(): the true rank-of-Jacobian DOF analysis (replaces the old naive "params minus equation
// count" that prototype.html used to compute by hand -- see solver.js's dof() docstring for why
// that undercounts whenever constraints are redundant/implied).
{
  // (a) under-constrained: one fixed point, one free point tied to it by a single distance --
  // one genuine remaining freedom (it can still swing around the fixed point).
  {
    const s = new SketchSystem();
    const p0 = s.addPoint(0, 0, true);
    const p1 = s.addPoint(10, 0, false);
    s.constrain({ type: "distance", p1: p0, p2: p1, value: 10 });
    s.solve();
    const d = s.dof();
    assert.strictEqual(d.nParams, 2); assert.strictEqual(d.rank, 1); assert.strictEqual(d.dof, 1);
    assert.strictEqual(d.status, "under");
    assert.strictEqual(d.pointStatus[0], "fixed");
    assert.strictEqual(d.pointStatus[1], "under", "the free point can still swing around the pivot");
    console.log("DOF under-constrained (point free to swing) OK");
  }

  // (b) fully constrained: the same dimensioned rectangle from scenario 1 above, now checked
  // with dof() instead of eyeballing convergence -- 6 free params (3 corners x,y), 6 independent
  // equations (1 horizontal + 3 perpendicular + 2 distance), so rank should reach 6 and leave 0.
  let rectSys;
  {
    const s = new SketchSystem();
    const p0 = s.addPoint(0, 0, true);
    const p1 = s.addPoint(50, 0.3, false), p2 = s.addPoint(50.2, 20.1, false), p3 = s.addPoint(-0.4, 19.8, false);
    const L01 = s.addLine(p0, p1), L12 = s.addLine(p1, p2), L23 = s.addLine(p2, p3), L30 = s.addLine(p3, p0);
    s.constrain({ type: "horizontal", line: L01 });
    s.constrain({ type: "perpendicular", line: L01, line2: L12 });
    s.constrain({ type: "perpendicular", line: L12, line2: L23 });
    s.constrain({ type: "perpendicular", line: L23, line2: L30 });
    s.constrain({ type: "distance", p1: p0, p2: p1, value: 50 });
    s.constrain({ type: "distance", p1: p1, p2: p2, value: 20 });
    const r = s.solve();
    assert.ok(r.converged);
    const d = s.dof();
    assert.strictEqual(d.nParams, 6); assert.strictEqual(d.rank, 6); assert.strictEqual(d.dof, 0);
    assert.strictEqual(d.status, "fully");
    assert.deepStrictEqual(d.pointStatus, ["fixed", "fully", "fully", "fully"]);
    console.log("DOF fully-constrained (dimensioned rectangle) OK");
    rectSys = s;
  }

  // (c) over-constrained but consistent: add one MORE constraint to the already-fully-defined
  // rectangle that's already implied by the other six (the diagonal p0-p2, whose length the
  // rectangle's width/height already fix) -- same rank (6), one extra equation (7), so this must
  // read as "over" (redundant), not as a brand-new remaining freedom.
  {
    const s = rectSys;
    const diag = Math.hypot(s.points[2].x - s.points[0].x, s.points[2].y - s.points[0].y);
    s.constrain({ type: "distance", p1: 0, p2: 2, value: diag });
    const r = s.solve();
    assert.ok(r.converged, "a redundant-but-consistent constraint must still solve cleanly");
    const d = s.dof();
    assert.strictEqual(d.rank, 6); assert.strictEqual(d.dof, 0); assert.strictEqual(d.status, "over");
    console.log("DOF over-constrained-but-consistent (redundant diagonal) OK");
  }

  // (d) conflicting: same rectangle, but the extra diagonal constraint now demands a value the
  // other six constraints already rule out. The Jacobian's RANK looks identical to case (c) --
  // rank only sees the constraint's gradient (direction between the two points), not its target
  // value -- so dof() alone still reports "over", exactly as documented in its docstring; telling
  // "redundant" from "conflicting" is solve()'s job (its residual won't go to zero), which is why
  // the UI gates on lastSolve.converged first and only asks dof() to explain what's left _given_
  // a converged solve.
  {
    const s = new SketchSystem();
    const p0 = s.addPoint(0, 0, true);
    const p1 = s.addPoint(50, 0.3, false), p2 = s.addPoint(50.2, 20.1, false), p3 = s.addPoint(-0.4, 19.8, false);
    const L01 = s.addLine(p0, p1), L12 = s.addLine(p1, p2), L23 = s.addLine(p2, p3), L30 = s.addLine(p3, p0);
    s.constrain({ type: "horizontal", line: L01 });
    s.constrain({ type: "perpendicular", line: L01, line2: L12 });
    s.constrain({ type: "perpendicular", line: L12, line2: L23 });
    s.constrain({ type: "perpendicular", line: L23, line2: L30 });
    s.constrain({ type: "distance", p1: p0, p2: p1, value: 50 });
    s.constrain({ type: "distance", p1: p1, p2: p2, value: 20 });
    s.constrain({ type: "distance", p1: p0, p2: p2, value: 999 }); // impossible: contradicts width+height
    const r = s.solve();
    assert.ok(!r.converged, "a genuinely conflicting dimension must NOT converge");
    const d = s.dof();
    assert.strictEqual(d.status, "over", "dof() alone can't distinguish conflicting from redundant -- see docstring");
    console.log("DOF conflicting (contradictory diagonal) correctly fails to converge OK");
  }
}

console.log("ALL SOLVER TESTS PASSED");
