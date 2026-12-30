// node tests/lesson-test.js
// Checks that every demo starts from the case its text describes and ends where it says.
const assert = require("node:assert");
for (const f of ["engine/geometry", "engine/puzzle", "engine/define", "puzzles/cube3", "puzzles/cube3-check", "puzzles/cube3-solve", "puzzles/cube3-lesson"])
  require(`../js/${f}.js`);
const { Puzzle, cube3, cube3Lesson, cube3Demo, cube3Slots, solveCube3, format } = globalThis.RC;

const SOLVED = [..."URFDLB"].map((f) => f.repeat(9)).join("");
const stage = (id) => cube3Lesson.stages.find((s) => s.id === id);
const states = (demo) => {
  const { before, moves } = cube3Demo(demo);
  const p = new Puzzle(cube3);
  cube3.paint(p, SOLVED); // full colours, so the case can be checked
  before.forEach((m) => p.apply(m));
  const start = cube3.facelets(p);
  moves.forEach((m) => p.apply(m));
  return [start, cube3.facelets(p)];
};
const each = (id, checks) => {
  const { demos } = stage(id);
  assert.equal(demos.length, checks.length);
  demos.forEach((d, i) => { const [a, b] = states(d); checks[i](a, b); });
};
const own = (f, cells) => cells.every((i) => f[i] === f[Math.floor(i / 9) * 9 + 4]);
const SIDES = [9, 18, 36, 45];
const cross = (f) => own(f, [28, 30, 32, 34, ...SIDES.map((b) => b + 7)]);
const layer = (f) => cross(f) && own(f, [27, 29, 33, 35, ...SIDES.flatMap((b) => [b + 6, b + 8])]);
const two = (f) => layer(f) && own(f, SIDES.flatMap((b) => [b + 3, b + 5]));
const petals = (f) => [1, 3, 5, 7].filter((i) => f[i] === "U").length;
const yellowUp = (f) => [["B", 1], ["L", 3], ["R", 5], ["F", 7]].filter(([, i]) => f[i] === "D").map(([n]) => n).join("");
const matched = (f) => [["B", 46], ["L", 37], ["R", 10], ["F", 19]].filter(([, i]) => own(f, [i])).map(([n]) => n).join("");
const placed = (f) => cube3Slots.CORNERS.slice(0, 4).filter((c) => {
  const want = c.map((i) => f[Math.floor(i / 9) * 9 + 4]);
  return c.every((i) => want.includes(f[i]));
}).length;
const facesUp = (f) => [0, 2, 6, 8].filter((i) => f[i] === "D").length;

const tests = {
  "daisy: three petals become four"() {
    each("daisy", [
      (a, b) => { assert.equal(a[23], "U"); assert.deepEqual([petals(a), petals(b)], [3, 4]); },
      (a, b) => { assert.equal(a[28], "U"); assert.deepEqual([petals(a), petals(b)], [3, 4]); },
      (a, b) => { assert.equal(a[19], "U"); assert.deepEqual([petals(a), petals(b)], [3, 4]); },
    ]);
  },
  "cross: the green petal goes home"() {
    each("cross", [(a, b) => { assert.equal(petals(a), 4); assert.notEqual(a[19], "F"); assert(own(b, [28, 25])); }]);
  },
  "corners: white faces right, front, up, then the corner is in"() {
    each("corners", [9, 20, 8].map((cell) => (a, b) => {
      assert.equal(a[cell], "U"); assert(cross(a) && !layer(a)); assert(layer(b));
    }));
  },
  "middle: the edge is above its centre and goes to the matching side"() {
    each("middle", [
      (a, b) => { assert(layer(a) && !two(a)); assert.equal(a[19], a[22]); assert.equal(a[7], a[13]); assert(two(b)); },
      (a, b) => { assert(layer(a) && !two(a)); assert.equal(a[19], a[22]); assert.equal(a[7], a[40]); assert(two(b)); },
    ]);
  },
  "yellow cross: line, corner shape, only the centre"() {
    each("yellow-cross", [
      (a, b) => { assert(two(a) && two(b)); assert.deepEqual([yellowUp(a), yellowUp(b)], ["LR", "BLRF"]); },
      (a, b) => { assert(two(a) && two(b)); assert.deepEqual([yellowUp(a), yellowUp(b)], ["BL", "LR"]); },
      (a, b) => { assert(two(a) && two(b)); assert.equal(yellowUp(a), ""); assert.equal(yellowUp(b).length, 2); assert(!["LR", "BF"].includes(yellowUp(b))); },
    ]);
  },
  "yellow edges: back and right match, or two opposite"() {
    each("yellow-edges", [
      (a, b) => { assert(two(a) && two(b)); assert.deepEqual([matched(a), matched(b)], ["BR", "BLRF"]); },
      (a, b) => { assert(two(a) && two(b)); assert(["LR", "BF"].includes(matched(a))); assert.equal(yellowUp(b), "BLRF"); },
    ]);
  },
  "place corners: one or none in place"() {
    each("place-corners", [
      (a, b) => { assert(two(a) && two(b)); assert.deepEqual([placed(a), placed(b)], [1, 4]); assert.notEqual(facesUp(b), 4); },
      (a, b) => { assert(two(a) && two(b)); assert.deepEqual([placed(a), placed(b)], [0, 1]); },
    ]);
  },
  "twist corners: two to twist, then solved"() {
    each("twist-corners", [(a, b) => {
      assert(two(a)); assert.equal(placed(a), 4); assert.equal(facesUp(a), 2); assert.notEqual(a[8], "D");
      assert(own(b, [...b].map((_, i) => i)));
    }]);
  },
  "same stages as the solver, and every algorithm it uses is taught"() {
    const demoMoves = (id) => stage(id).demos.map((d) => cube3Demo(d).moves.map(format).join(" "));
    for (let i = 0; i < 300; i++) {
      const p = new Puzzle(cube3);
      cube3.scramble().forEach((m) => p.apply(m));
      const solution = solveCube3(cube3.facelets(p));
      assert.deepEqual(solution.map((s) => [s.id, s.title]), cube3Lesson.stages.map((s) => [s.id, s.title]));
      for (const s of solution) {
        if (!["corners", "middle", "yellow-cross", "yellow-edges", "place-corners"].includes(s.id)) continue;
        for (const step of s.steps) {
          const alg = step.moves.slice(step.setup).map(format).join(" ");
          const taught = demoMoves(s.id).some((t) => alg === t || t.startsWith(alg + " ") || (s.id === "yellow-edges" && alg.startsWith("R U R' U R U2 R'")));
          assert(!alg || taught || step.setup === 0 && step.moves.length === 1, `${s.id}: ${alg}`);
        }
      }
    }
  },
  "every row in the notation table can be played"() {
    for (const g of cube3Lesson.notation.groups)
      for (const [t] of g.rows) new Puzzle(cube3).parse(`${t} ${t}' ${t}2`);
  },
  "greyed pieces: only what was asked for is in colour"() {
    const { cube } = cube3Demo({ show: ["UFL", "Dr"], upright: true });
    assert.equal([...cube].filter((c) => c !== ".").length, 6 + 3 + 1);
    assert.equal(cube[32], "D");
    assert.equal(cube[16], ".");
  },
};

let failed = 0;
for (const [name, run] of Object.entries(tests)) {
  try { run(); console.log("ok    " + name); }
  catch (e) { failed++; console.log("FAIL  " + name + "\n" + e.stack.split("\n").slice(0, 4).join("\n")); }
}
process.exitCode = failed ? 1 : 0;
